/**
 * Error recovery module for playwright-explorer skill.
 *
 * Handles target app crashes, action timeouts, orphaned process
 * cleanup, connection loss recovery, and ensures all error states
 * clean up temp files and browser processes.
 *
 * @module error-recovery
 * @see Issue #1635 — Story: Error Recovery
 */

'use strict';

const path = require('path');
const { errorMessage } = require('./error-message');
const { redactUrlsIn } = require('./redact-url');

const NAVIGATION_TIMEOUT = 30000;
const ELEMENT_TIMEOUT = 10000;
const FILE_PREFIX = '.tmp-pw-';

const NAVIGATION_ACTIONS = ['goto', 'goBack'];

/**
 * Handle a page crash or close event.
 * @param {Object} [event={}] - Crash event details; a missing or null event reports the generic disconnect (#579)
 * @param {string} event.reason - 'close' or 'error'
 * @param {string} [event.error] - Error message if reason is 'error'
 * @returns {{ crashed: boolean, message: string, requiresCleanup: boolean }}
 */
function handlePageCrash(event = {}) {
  const { reason, error } = event || {};

  if (reason === 'close') {
    return {
      crashed: true,
      message: 'Target app disconnected. Session ended.',
      requiresCleanup: true
    };
  }

  if (reason === 'error') {
    return {
      crashed: true,
      // A crash error can embed the target URL; credentials and query values
      // are redacted as the other modules' error text is (#579).
      message: `Target app crashed: ${redactUrlsIn(error || 'unknown error')}. Session ended.`,
      requiresCleanup: true
    };
  }

  return {
    crashed: true,
    message: 'Target app disconnected unexpectedly. Session ended.',
    requiresCleanup: true
  };
}

/**
 * Wrap an async action with a timeout.
 * @param {Function} actionFn - Async function to execute
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} actionName - Human-readable action description for error messages
 * @returns {Promise<*>} Result of the action
 * @throws {Error} If action exceeds timeout
 */
function withTimeout(actionFn, timeoutMs, actionName) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Action "${actionName}" timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    let pending;
    try {
      pending = Promise.resolve(actionFn());
    } catch (err) {
      // A synchronous throw must not leave the timer running (#553).
      clearTimeout(timer);
      reject(err);
      return;
    }
    pending
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Get the appropriate timeout for an action type.
 * @param {string} action - Action type (goto, goBack, click, fill, etc.)
 * @returns {number} Timeout in milliseconds
 */
function getActionTimeout(action) {
  if (NAVIGATION_ACTIONS.includes(action)) {
    return NAVIGATION_TIMEOUT;
  }
  return ELEMENT_TIMEOUT;
}

/**
 * Remove the FILE_PREFIX temp files in a directory. Each unlink is caught on
 * its own so one failure leaves the others removed, every failure is recorded,
 * and ENOENT (a missing directory or an already removed file) is success.
 * Shared by forceCleanup and cleanupOnError (#551). Never throws.
 * @param {Object} fs - File system module (injectable)
 * @param {string} dir - Directory for temp files
 * @returns {{ removed: number, errors: string[] }}
 */
function removeTempFiles(fs, dir) {
  const errors = [];
  let removed = 0;
  let files;
  try {
    files = fs.readdirSync(dir);
  } catch (err) {
    if (!(err && err.code === 'ENOENT')) {
      errors.push(errorMessage(err));
    }
    return { removed, errors };
  }
  for (const file of files) {
    if (!file.startsWith(FILE_PREFIX)) {
      continue;
    }
    try {
      fs.unlinkSync(path.join(dir, file));
      removed++;
    } catch (err) {
      if (!(err && err.code === 'ENOENT')) {
        errors.push(errorMessage(err));
      }
    }
  }
  return { removed, errors };
}

/**
 * Force cleanup of a session: kill process, close browser, remove temp files.
 * @param {Object|null} session - Session object
 * @param {Object} options
 * @param {Function} options.killFn - Function to kill process (injectable)
 * @param {Object} options.fs - File system module (injectable)
 * @param {string} options.dir - Directory for temp files
 * @returns {Promise<{ processKilled: boolean, filesRemoved: number, error?: string }>}
 */
async function forceCleanup(session, options) {
  const { killFn, fs, dir } = options;
  let processKilled = false;
  let filesRemoved = 0;
  let error = null;

  // Kill browser process
  if (session && session.pid) {
    try {
      killFn(session.pid);
      processKilled = true;
    } catch (err) {
      error = errorMessage(err);
    }
  }

  // Try to close browser gracefully
  if (session && session.browser) {
    try {
      await session.browser.close();
    } catch (_) {
      // Browser may already be dead
    }
  }

  // Remove temp files; failures are not reported here
  filesRemoved = removeTempFiles(fs, dir).removed;

  return { processKilled, filesRemoved, ...(error ? { error } : {}) };
}

/**
 * Handle connection loss detected by health check.
 * @param {Object} healthStatus - Result from healthCheck()
 * @param {boolean} healthStatus.alive - Whether browser is alive
 * @param {number} [healthStatus.pid] - Process ID
 * @returns {{ disconnected: boolean, canReconnect: boolean, message: string, suggestions: string[] }}
 */
function handleConnectionLoss(healthStatus) {
  if (healthStatus.alive) {
    return {
      disconnected: false,
      canReconnect: false,
      message: 'Browser connection is active.',
      suggestions: []
    };
  }

  return {
    disconnected: true,
    canReconnect: true,
    message: `Browser connection lost (PID: ${healthStatus.pid || 'unknown'}).`,
    suggestions: [
      'Reconnect to the same URL with a new session',
      'Check if the target app is still running',
      'Start a new exploration session'
    ]
  };
}

/**
 * Clean up resources after an error occurs.
 * Closing the browser and removing the temp files are separate steps: a
 * close that throws (the browser is already dead after a crash) does not skip
 * the removal, and a failure in either is reported (#526). Never throws.
 * @param {*} originalError - The error that triggered cleanup; reported back
 *   as originalError (its message) when given
 * @param {Object|null} session - Session object
 * @param {Object} options
 * @param {Object} options.fs - File system module (injectable)
 * @param {string} options.dir - Directory for temp files
 * @returns {Promise<{ cleanedUp: boolean, cleanupError?: string, originalError?: string }>}
 *   cleanupError joins the close and removal messages with '; '
 */
async function cleanupOnError(originalError, session, options) {
  const { fs, dir } = options;
  const errors = [];

  try {
    if (session && session.browser) {
      await session.browser.close();
    }
  } catch (closeErr) {
    errors.push(errorMessage(closeErr));
  }

  errors.push(...removeTempFiles(fs, dir).errors);

  const result = errors.length === 0
    ? { cleanedUp: true }
    : { cleanedUp: false, cleanupError: errors.join('; ') };
  if (originalError !== undefined && originalError !== null) {
    result.originalError = errorMessage(originalError);
  }
  return result;
}

module.exports = {
  handlePageCrash,
  withTimeout,
  getActionTimeout,
  forceCleanup,
  handleConnectionLoss,
  cleanupOnError,
  removeTempFiles,
  NAVIGATION_TIMEOUT,
  ELEMENT_TIMEOUT,
  FILE_PREFIX
};
