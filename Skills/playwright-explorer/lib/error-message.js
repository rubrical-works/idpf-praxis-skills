/**
 * Error message helper for playwright-explorer skill.
 *
 * A catch block can receive any value: a rejected promise may carry
 * undefined or a string rather than an Error. errorMessage() reports such a
 * value without reading .message off it (#520). This leaf module
 * requires nothing, so dom-reader.js, nl-interaction.js and the other lib
 * files all import it rather than keeping a copy (#525).
 *
 * @module error-message
 * @see Issue #520
 */

'use strict';

/**
 * The message for a caught value.
 * @param {*} err - The caught value (an Error, a string, undefined, ...)
 * @returns {string} The Error's message, or the value as a string;
 *   'unknown error' when that is empty
 */
function errorMessage(err) {
  let message;
  if (err instanceof Error) {
    message = err.message;
  } else if (err !== null && typeof err === 'object' && typeof err.message === 'string') {
    // A plain { message } rejection (#553).
    message = err.message;
  } else {
    try {
      message = String(err);
    } catch (_) {
      // A prototype-less object or a throwing toString (#553).
      message = '';
    }
  }
  return message || 'unknown error';
}

module.exports = { errorMessage };
