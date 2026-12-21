/**
 * Browser connection module for playwright-explorer skill.
 *
 * Provides URL-based and CDP-based connection modes, auto-detection
 * of running dev servers, and structured error reporting with
 * actionable suggestions.
 *
 * @module browser-connection
 * @see Issue #1631 — Story: Browser Connection
 */

'use strict';

const { errorMessage } = require('./error-message');
const { redactUrl, redactUrlsIn } = require('./redact-url');

const COMMON_PORTS = [3000, 5173, 8080, 4200, 8000, 4000, 3001];

/**
 * Normalize a URL by adding http:// if no scheme (http, https, ws, wss, ...) is present.
 * @param {string} url - URL to normalize
 * @returns {string} Normalized URL with protocol
 */
function normalizeURL(url) {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) {
    return url;
  }
  return `http://${url}`;
}

/**
 * A normalized URL as a failure result reports it: redacted when it carries
 * userinfo, query values or a fragment (#521), and otherwise as given, so a
 * plain 'http://localhost:9999' is not rewritten with a trailing '/'.
 * @param {string} url - A normalized URL
 * @returns {string}
 */
function reportedURL(url) {
  const redacted = redactUrl(url);
  try {
    return redacted === new URL(url).href ? url : redacted;
  } catch (_) {
    return redacted;
  }
}

/**
 * Connect to a web app by launching Chromium and navigating to a URL.
 * @param {string} url - Target URL
 * @param {Object} options
 * @param {Function} options.launchFn - Playwright chromium.launch() (injectable)
 * @returns {Promise<{ success: boolean, browser?, page?, url?: string, error?: string, suggestions?: string[] }>}
 */
async function connectToURL(url, options) {
  const { launchFn } = options;
  const normalizedURL = normalizeURL(url);

  let browser = null;

  try {
    browser = await launchFn();
    const contexts = browser.contexts();
    const context = contexts.length > 0 ? contexts[0] : await browser.newContext();
    const pages = context.pages();
    const page = pages.length > 0 ? pages[0] : await context.newPage();

    await page.goto(normalizedURL);

    return {
      success: true,
      browser,
      page,
      url: normalizedURL
    };
  } catch (err) {
    // The browser is launched before newContext, newPage and goto: close it so
    // a failed attempt leaks no process. A close failure is swallowed so it
    // cannot mask the original error (#527).
    if (browser) {
      try {
        await browser.close();
      } catch (_closeErr) {
        // ignored: the original error is the one reported
      }
    }

    const message = errorMessage(err);
    const suggestions = [];

    if (/CONNECTION_REFUSED|ECONNREFUSED/i.test(message)) {
      suggestions.push('Check that the dev server is running');
      suggestions.push('Verify the URL and port are correct');
    }

    if (/[Tt]imeout/i.test(message)) {
      suggestions.push('The server may still be starting up');
      suggestions.push('Check that the dev server is running on the specified port');
    }

    if (suggestions.length === 0) {
      suggestions.push('Check that the URL is correct and the server is accessible');
    }

    // Suggestions are classified on the raw message above; the reported URL
    // and error are redacted, as a failed goto's are (#509, #521), so URL
    // credentials and query values do not reach the conversation.
    return {
      success: false,
      url: reportedURL(normalizedURL),
      error: redactUrlsIn(message, url, normalizedURL),
      suggestions
    };
  }
}

/**
 * Connect to an Electron app via Chrome DevTools Protocol.
 * @param {string} endpoint - CDP endpoint (e.g., 'http://localhost:9222')
 * @param {Object} options
 * @param {Function} options.connectFn - Playwright chromium.connectOverCDP() (injectable)
 * @returns {Promise<{ success: boolean, browser?, page?, error?: string, suggestions?: string[] }>}
 */
async function connectToCDP(endpoint, options) {
  const { connectFn } = options;
  const normalizedEndpoint = normalizeURL(endpoint);

  let browser = null;

  try {
    browser = await connectFn(normalizedEndpoint);
    const contexts = browser.contexts();
    const context = contexts.length > 0 ? contexts[0] : await browser.newContext();
    const pages = context.pages();
    const page = pages.length > 0 ? pages[0] : await context.newPage();

    if (!page) {
      throw new Error('No page available on the connected browser');
    }

    return {
      success: true,
      browser,
      page
    };
  } catch (err) {
    // Close the connected browser so a failed attempt leaks no handle; a close
    // failure cannot mask the original error (#552, as #527).
    if (browser) {
      try {
        await browser.close();
      } catch (_closeErr) {
        // ignored: the original error is the one reported
      }
    }

    const message = errorMessage(err);
    const suggestions = [];

    if (/ECONNREFUSED/i.test(message)) {
      suggestions.push('Electron may not have remote debugging enabled');
      suggestions.push('Start Electron with --remote-debugging-port=9222');
      suggestions.push('Verify the debug port is correct');
    }

    if (/EADDRINUSE/i.test(message)) {
      suggestions.push('Port is already in use by a different session');
      suggestions.push('Try a different port or close the existing session');
    }

    if (suggestions.length === 0) {
      suggestions.push('Check that the Electron app is running with remote debugging enabled');
    }

    // The error echoes the endpoint, which can carry credentials or a token:
    // redacted as connectToURL's is (#521), after classification.
    return {
      success: false,
      error: redactUrlsIn(message, endpoint, normalizedEndpoint),
      suggestions
    };
  }
}

/**
 * Auto-detect running dev servers by probing common ports.
 * @param {Object} options
 * @param {Function} options.probeFn - Function to probe a URL (injectable)
 * @returns {Promise<{ found: boolean, url?: string }>}
 */
async function autoDetectServer(options) {
  const { probeFn } = options;

  for (const port of COMMON_PORTS) {
    const url = `http://localhost:${port}`;
    let responding = false;
    try {
      responding = await probeFn(url);
    } catch (_) {
      // a rejecting probe means this port is not responding; keep scanning (#552)
    }
    if (responding) {
      return { found: true, url };
    }
  }

  return { found: false };
}

module.exports = {
  connectToURL,
  connectToCDP,
  autoDetectServer,
  normalizeURL,
  COMMON_PORTS
};
