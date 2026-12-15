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
  const message = err instanceof Error ? err.message : String(err);
  return message || 'unknown error';
}

module.exports = { errorMessage };
