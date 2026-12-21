/**
 * Component detection module for playwright-explorer skill.
 *
 * Detects Node.js version, Playwright package, Chromium browser,
 * system dependencies, and stale browser binaries. Returns standardized
 * status objects for each component.
 *
 * @module detect-components
 * @see Issue #1628 — Story: Component Detection
 */

'use strict';

const fs = require('fs');
const { errorMessage } = require('./error-message.js');

const MIN_NODE_VERSION = 22;

/**
 * A component status object, as the detect* functions return it and
 * formatStatusSummary reads it. Each detect* function sets the subset its
 * return type names.
 * @typedef {Object} ComponentStatus
 * @property {string} component - Display name of the component
 * @property {boolean} [installed] - Whether the component is present
 * @property {boolean} [skipped] - The check does not apply on this platform
 * @property {boolean} [stale] - Whether the installed browser revision differs from the expected one
 * @property {string} [version] - Installed version, when known
 * @property {string[]} [missingDeps] - System packages still to install
 * @property {string} [error] - Why the component could not be judged, or what is wrong with it
 */

/**
 * Detect and validate Node.js version.
 * @param {string} versionString - Version string (e.g., 'v22.0.0' or '22.0.0')
 * @returns {{ component: string, installed: boolean, version?: string, error?: string }}
 */
function detectNodeVersion(versionString) {
  if (!versionString) {
    return {
      component: 'Node.js',
      installed: false,
      error: `Node.js version could not be determined. Version ${MIN_NODE_VERSION}+ required.`
    };
  }

  const cleaned = versionString.replace(/^v/, '');
  const major = parseInt(cleaned.split('.')[0], 10);

  if (isNaN(major)) {
    return {
      component: 'Node.js',
      installed: false,
      error: `Invalid Node.js version: "${versionString}". Version ${MIN_NODE_VERSION}+ required.`
    };
  }

  if (major < MIN_NODE_VERSION) {
    return {
      component: 'Node.js',
      installed: false,
      version: cleaned,
      error: `Node.js ${cleaned} is below minimum version ${MIN_NODE_VERSION}. Please download Node.js ${MIN_NODE_VERSION}+ from https://nodejs.org/`
    };
  }

  return {
    component: 'Node.js',
    installed: true,
    version: cleaned
  };
}

/**
 * Detect Playwright package installation.
 * @param {Function} resolveFn - A function that attempts to resolve the playwright module path (injectable for testing)
 * @returns {{ component: string, installed: boolean, error?: string }}
 */
function detectPlaywright(resolveFn) {
  try {
    resolveFn('playwright');
    return {
      component: 'Playwright',
      installed: true
    };
  } catch (err) {
    return {
      component: 'Playwright',
      installed: false,
      error: err && err.code === 'MODULE_NOT_FOUND'
        ? 'Playwright package not installed. Run: npm install -D @playwright/test'
        : `Playwright detection failed: ${errorMessage(err)}`
    };
  }
}

/**
 * The browser name a dry-run entry's header line names: `chromium` in
 * Playwright 1.65.1's `Chrome for Testing 159.0.8154.6 (playwright chromium v1255)`
 * and in the older `browser: chromium version 130.0.6723.31`.
 * @param {string} header
 * @returns {string|null}
 */
function dryRunBrowserName(header) {
  const tagged = header.match(/\(playwright\s+(\S+)\s+v\d+\)/i);
  if (tagged) {
    return tagged[1].toLowerCase();
  }
  const leading = header.replace(/^browser:\s*/i, '').split(/\s/)[0];
  return leading ? leading.toLowerCase() : null;
}

/**
 * Detect Chromium browser installation from dry-run output.
 *
 * The dry run lists every requested browser with its install location whether
 * or not it is installed, so `installed` is decided by that location existing
 * on disk (#508). Only the `chromium` entry counts: `chromium-headless-shell`
 * is a separate download.
 * @param {string} dryRunOutput - Output from `npx playwright install --dry-run`
 * @param {Object} [deps]
 * @param {Function} [deps.existsSync] - fs.existsSync (injectable for testing)
 * @returns {{ component: string, installed: boolean, version?: string }}
 */
function detectChromium(dryRunOutput, { existsSync = fs.existsSync } = {}) {
  if (!dryRunOutput) {
    return { component: 'Chromium', installed: false };
  }

  // Each entry is an unindented header line followed by indented detail lines.
  const lines = dryRunOutput.split('\n');
  const start = lines.findIndex(line => /^\S/.test(line) && dryRunBrowserName(line) === 'chromium');
  if (start === -1) {
    return { component: 'Chromium', installed: false };
  }
  const header = lines[start];
  let location = null;
  for (let i = start + 1; i < lines.length && !/^\S/.test(lines[i]); i++) {
    const match = lines[i].match(/^\s+Install location:\s*(.+?)\s*$/i);
    if (match) {
      location = match[1];
      break;
    }
  }

  if (!location || !existsSync(location)) {
    return { component: 'Chromium', installed: false };
  }

  // `159.0.8154.6 (playwright chromium v1255)` or `chromium [version] 130.0.6723.31`.
  const versionMatch = header.match(/(\d[\d.]*)\s+\(playwright\s/i)
    || header.match(/chromium\s+version\s+(\d[\d.]*)/i)
    || header.match(/chromium\s+(\d[\d.]*)/i);
  return {
    component: 'Chromium',
    installed: true,
    version: versionMatch ? versionMatch[1] : undefined
  };
}

/**
 * Detect system dependencies (Linux only).
 * @param {string} platform - OS platform (e.g., 'linux', 'win32', 'darwin')
 * @param {string|null|undefined} depsOutput - Output from `npx playwright install-deps --dry-run`.
 *   Null, undefined or empty output (the command failed or printed nothing) yields
 *   `installed: false` with an `error`, never a thrown TypeError.
 * @returns {{ component: string, installed?: boolean, skipped?: boolean, missingDeps?: string[], error?: string }}
 */
function detectSystemDeps(platform, depsOutput) {
  if (platform !== 'linux') {
    return {
      component: 'System Dependencies',
      skipped: true
    };
  }

  if (!depsOutput) {
    return {
      component: 'System Dependencies',
      installed: false,
      missingDeps: [],
      error: 'System dependency check produced no output. Run: npx playwright install-deps --dry-run'
    };
  }

  if (/all dependencies are satisfied/i.test(depsOutput)) {
    return {
      component: 'System Dependencies',
      installed: true
    };
  }

  const missingMatch = depsOutput.match(/missing:\s*(.+)/i);
  const missingDeps = missingMatch
    ? missingMatch[1].trim().split(/\s+/)
    : [];

  return {
    component: 'System Dependencies',
    installed: false,
    missingDeps
  };
}

/**
 * Extract a Playwright browser revision number from a revision string or an
 * ms-playwright install directory name (e.g. '1140' or 'chromium-1140').
 * @param {string|number|null|undefined} value
 * @returns {string|null} The revision digits, or null when value is not a revision
 */
function toRevision(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const match = String(value).trim().match(/^(?:chromium-)?(\d+)$/i);
  return match ? match[1] : null;
}

/**
 * Detect stale browser binaries (revision mismatch).
 *
 * Both arguments are Playwright browser REVISIONS — the same scheme — never the
 * Playwright package version (e.g. '1.48.0') or the Chromium version
 * (e.g. '130.0.6723.31'), which are different schemes and never equal.
 *
 * @param {string|number} expectedRevision - The Chromium revision the installed
 *   Playwright expects: the `revision` of the `chromium` entry in
 *   `playwright-core/browsers.json` (e.g. '1140' for Playwright 1.48.0), or the
 *   `chromium-<rev>` directory named by `npx playwright install --dry-run`.
 * @param {string|number|null} installedRevision - The installed Chromium revision:
 *   a revision ('1140') or its ms-playwright directory name ('chromium-1140');
 *   null when no Chromium is installed.
 * @returns {{ component: string, stale: boolean, error?: string }}
 */
function detectStaleBrowser(expectedRevision, installedRevision) {
  const expected = toRevision(expectedRevision);
  if (expected === null) {
    return {
      component: 'Browser Version',
      stale: true,
      error: `Expected browser revision "${expectedRevision}" is not a Playwright browser revision (e.g. "1140"). Pass the chromium revision from browsers.json, not the package version.`
    };
  }

  const installed = toRevision(installedRevision);
  if (installedRevision !== null && installedRevision !== undefined && installed === null) {
    return {
      component: 'Browser Version',
      stale: true,
      error: `Installed browser revision "${installedRevision}" is not a Playwright browser revision (e.g. "1140" or "chromium-1140").`
    };
  }

  return {
    component: 'Browser Version',
    stale: installed === null || installed !== expected
  };
}

/**
 * Format component status array into human-readable summary.
 * A component carrying an `error` is rendered with that error, so a misuse or
 * missing-output result is never shown as a plain mismatch or "not installed".
 * A non-empty `missingDeps` list is appended to a failing line, so the summary
 * names the packages to install (#428).
 * @param {ComponentStatus[]} components - The status objects to render, one
 *   line each. Required: a null or undefined argument throws a TypeError; an
 *   empty array yields an empty string.
 * @returns {string} Formatted status summary
 * @throws {TypeError} When `components` is null or undefined.
 */
function formatStatusSummary(components) {
  return components.map(c => {
    const missing = Array.isArray(c.missingDeps) && c.missingDeps.length > 0
      ? ` (missing: ${c.missingDeps.join(', ')})`
      : '';
    if (c.skipped) {
      return `  - ${c.component}: skipped (not applicable)`;
    }
    if (c.error) {
      return `  ✗ ${c.component}: ${c.error}${missing}`;
    }
    if (c.stale === false) {
      return `  ✓ ${c.component}`;
    }
    if (c.stale === true) {
      return `  ✗ ${c.component}: stale (version mismatch)`;
    }
    if (c.installed === true) {
      const ver = c.version ? ` ${c.version}` : '';
      return `  ✓ ${c.component}${ver}`;
    }
    return `  ✗ ${c.component}: not installed${missing}`;
  }).join('\n');
}

module.exports = {
  detectNodeVersion,
  detectPlaywright,
  detectChromium,
  detectSystemDeps,
  detectStaleBrowser,
  formatStatusSummary,
  MIN_NODE_VERSION
};
