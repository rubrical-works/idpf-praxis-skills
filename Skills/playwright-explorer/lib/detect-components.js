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

const MIN_NODE_VERSION = 18;

/**
 * Detect and validate Node.js version.
 * @param {string} versionString - Version string (e.g., 'v18.0.0' or '18.0.0')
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
      error: err.code === 'MODULE_NOT_FOUND'
        ? 'Playwright package not installed. Run: npm install -D @playwright/test'
        : `Playwright detection failed: ${err.message}`
    };
  }
}

/**
 * Detect Chromium browser installation from dry-run output.
 * @param {string} dryRunOutput - Output from `npx playwright install --dry-run`
 * @returns {{ component: string, installed: boolean, version?: string }}
 */
function detectChromium(dryRunOutput) {
  if (!dryRunOutput) {
    return { component: 'Chromium', installed: false };
  }

  const chromiumLine = dryRunOutput
    .split('\n')
    .find(line => /chromium/i.test(line));

  if (!chromiumLine) {
    return { component: 'Chromium', installed: false };
  }

  if (/not installed/i.test(chromiumLine)) {
    return { component: 'Chromium', installed: false };
  }

  const versionMatch = chromiumLine.match(/chromium\s+([\d.]+)/i);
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
 * @param {Array} components - Array of component status objects
 * @returns {string} Formatted status summary
 */
function formatStatusSummary(components) {
  return components.map(c => {
    if (c.skipped) {
      return `  - ${c.component}: skipped (not applicable)`;
    }
    if (c.error) {
      return `  ✗ ${c.component}: ${c.error}`;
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
    return `  ✗ ${c.component}: not installed`;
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
