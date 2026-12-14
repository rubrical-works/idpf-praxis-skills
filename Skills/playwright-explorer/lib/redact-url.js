/**
 * URL redaction helper for playwright-explorer skill.
 *
 * A URL the skill was given can carry credentials (userinfo) or tokens (query
 * values, a fragment). Every report that echoes such a URL, or an error
 * message that embeds it, goes through this module so neither reaches the
 * conversation (#509). nl-interaction.js (a failed or successful goto) and
 * browser-connection.js (a failed connectToURL, #521) share it.
 *
 * @module redact-url
 * @see Issue #509, Issue #521
 */

'use strict';

// An absolute URL token in free text. It stops only at what a normalized URL
// always percent-encodes (whitespace, '"', '<', '>'), so a call log's closing
// '"' stays outside it and no part of a query value is left behind (#517).
const URL_TOKEN = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"<>]+/gi;

/**
 * A URL as it may appear in a report: userinfo removed, every query value and
 * the fragment replaced with '***', so a credential or token in the URL does
 * not reach the conversation (#509). Query names stay, so the report still
 * shows which parameters were sent. A relative URL keeps its path as given.
 * @param {*} value - The URL passed to page.goto
 * @returns {string}
 */
function redactUrl(value) {
  const raw = String(value ?? '');
  const RELATIVE_BASE = 'http://relative.invalid';
  let url;
  let relative = false;
  try {
    url = new URL(raw);
  } catch (_) {
    try {
      url = new URL(raw, RELATIVE_BASE);
      relative = true;
    } catch (_err) {
      return '[unparseable URL]';
    }
  }
  url.username = '';
  url.password = '';
  // Each parameter keeps its name and loses its value; a parameter with no
  // '=' is a bare value (a callback token), so it is replaced whole.
  const query = url.search.slice(1);
  url.search = query === ''
    ? ''
    : query.split('&').map(part => (part.includes('=') ? `${part.split('=')[0]}=***` : '***')).join('&');
  if (url.hash) url.hash = '***';
  if (!relative) {
    // A scheme-less 'user:pass@host/path' parses as scheme 'user:' with an
    // opaque path that username/password do not cover: drop everything up to
    // the '@' before the first '/', '?' or '#'.
    if (url.host === '' && /^[^/?#]*@/.test(url.href)) return url.href.replace(/^[^/?#]*@/, '');
    return url.href;
  }
  // The parser reads '//', '/\\', '\\\\' and their whitespace-led forms as an
  // authority: whenever it found a host other than the placeholder base, the
  // URL names one, so report the parsed form (credentials already removed)
  // without the placeholder scheme.
  if (url.host !== new URL(RELATIVE_BASE).host) return url.href.slice('http:'.length);
  // A scheme-less 'user:pass@host/path' whose username holds a character no
  // URL scheme can ('_', '@') never parsed as absolute: drop its userinfo up
  // to the last '@' before the first '/', '?' or '#' (#516). A path that
  // starts with '/' or '\\' has no authority here and keeps any '@'. The
  // '@' marks userinfo only when a password precedes it (a ':') or a path
  // follows the host (a '/'): a bare file name such as 'icon@2x.png' keeps it.
  let path = raw.split(/[?#]/)[0];
  const userinfo = /^[^/?#]*@/.exec(path);
  if (!/^[/\\]/.test(path) && userinfo
    && (userinfo[0].includes(':') || path.slice(userinfo[0].length).includes('/'))) {
    path = path.slice(userinfo[0].length);
  }
  return path + url.search + url.hash;
}

/**
 * A message with every URL in it redacted: each known URL replaced verbatim
 * by its redacted form (longest first, so a URL that contains another is
 * replaced whole), then every remaining absolute URL token. The verbatim pass
 * covers a known URL the token pass cannot find (a scheme-less one); the token
 * pass covers the URL a library reports after normalizing it (#517).
 * @param {string} message - The text to redact
 * @param {...*} knownUrls - URLs the text may echo; non-strings and empty
 *   strings are ignored
 * @returns {string}
 */
function redactUrlsIn(message, ...knownUrls) {
  let text = String(message ?? '');
  const known = [...new Set(knownUrls.filter(u => typeof u === 'string' && u !== ''))]
    .sort((a, b) => b.length - a.length);
  for (const url of known) text = text.split(url).join(redactUrl(url));
  return text.replace(URL_TOKEN, token => redactUrl(token));
}

module.exports = { redactUrl, redactUrlsIn };
