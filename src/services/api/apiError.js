/**
 * Normalized API error for consistent error handling across services and UI.
 */
export class ApiError extends Error {
  constructor({ message, status = 0, code = 'UNKNOWN_ERROR', details = null, errors = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.errors = errors || (Array.isArray(details?.errors) ? details.errors : null);
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isNetworkError() {
    return this.code === 'NETWORK_ERROR' || this.code === 'TIMEOUT_ERROR';
  }
}

/**
 * Converts unknown thrown values into a safe, user-presentable message.
 */
export function getReadableErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  if (error instanceof ApiError) {
    if (Array.isArray(error.errors) && error.errors.length > 0) {
      const firstMsg = error.errors[0]?.message;
      if (firstMsg && (!error.message || error.message === 'Validation Failed')) {
        return firstMsg;
      }
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
