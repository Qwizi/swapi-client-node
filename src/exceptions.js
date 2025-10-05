/**
 * Base exception class for the SW API client.
 */
class SWException extends Error {
  /**
   * Creates a new SWException.
   * @param {string} message - The error message
   * @param {Error} [cause] - The original error that caused this exception
   */
  constructor(message, cause = null) {
    super(message);
    this.name = 'SWException';
    this.cause = cause;
    
    // Maintain proper stack trace for where our error was thrown (Node.js only)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, SWException);
    }
  }
}

module.exports = {
  SWException
};