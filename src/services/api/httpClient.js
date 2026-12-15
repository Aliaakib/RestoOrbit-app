import { HTTP_CONFIG } from '@/config/constants';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { ApiError } from './apiError';

let tokenProvider = async () => null;
let unauthorizedHandler = null;

const inFlightGetRequests = new Map();
const RETRYABLE_STATUS_CODES = new Set([408, 502, 503, 504, 522, 524]);
const MAX_GET_RETRIES = 2;

/**
 * Registers dynamic token lookup and 401 session-expiry callbacks
 * without introducing circular imports between AuthContext and httpClient.
 */
export function configureHttpClient({ getAccessToken, onUnauthorized }) {
  if (typeof getAccessToken === 'function') {
    tokenProvider = getAccessToken;
  }
  if (typeof onUnauthorized === 'function') {
    unauthorizedHandler = onUnauthorized;
  }
}

async function parseResponseBody(response) {
  const contentType = response.headers.get('content-type') || '';

  if (response.status === 204) {
    return null;
  }

  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  const text = await response.text();
  return text || null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizePath(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (env.apiUrl.endsWith('/api/v1') && cleanPath.startsWith('/api/v1/')) {
    return cleanPath.slice('/api/v1'.length);
  }
  return cleanPath;
}

/**
 * Single fetch execution with timeout, Bearer auth injection,
 * normalized ApiError responses, and 401 session expiry notification.
 */
async function executeFetch(path, options = {}) {
  if (!env.apiUrl) {
    throw new ApiError({
      message: 'API base URL is not configured.',
      code: 'CONFIG_ERROR',
    });
  }

  const {
    method = 'GET',
    body,
    headers = {},
    timeoutMs = env.apiTimeoutMs,
    requiresAuth = true,
    signal: externalSignal,
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new ApiError({ message: 'Request cancelled.', code: 'ABORT_ERROR' });
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const requestHeaders = {
      Accept: HTTP_CONFIG.JSON_CONTENT_TYPE,
      ...headers,
    };

    if (body !== undefined && !(body instanceof FormData)) {
      requestHeaders['Content-Type'] = HTTP_CONFIG.JSON_CONTENT_TYPE;
    }

    if (requiresAuth) {
      const token = await tokenProvider();
      if (token) {
        requestHeaders.Authorization = `Bearer ${token}`;
      }
    }

    const url = `${env.apiUrl}${normalizePath(path)}`;
    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal: controller.signal,
    });

    const data = await parseResponseBody(response);

    if (!response.ok) {
      if (response.status === 401 && requiresAuth && unauthorizedHandler) {
        unauthorizedHandler();
      }

      const serverMessage =
        (data && typeof data === 'object' && (data.message || data.error)) ||
        `Request failed with status ${response.status}.`;

      throw new ApiError({
        message: serverMessage,
        status: response.status,
        code: `HTTP_${response.status}`,
        details: data,
        errors: data && typeof data === 'object' ? data.errors : null,
      });
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error?.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw new ApiError({ message: 'Request cancelled.', code: 'ABORT_ERROR' });
      }
      throw new ApiError({
        message: 'Request timed out. Please check your connection and try again.',
        code: 'TIMEOUT_ERROR',
      });
    }

    logger.warn('Network request failed', {
      path,
      url: `${env.apiUrl}${normalizePath(path)}`,
      method,
      reason: error?.message,
    });
    throw new ApiError({
      message: env.isDev
        ? `Unable to reach server at ${env.apiUrl}. Ensure backend is running and on the same Wi-Fi network.`
        : 'Unable to reach the server. Please check your internet connection.',
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Hardened fetch wrapper with GET deduplication and idempotent GET retries
 * (matching resto-orbit-frontend/src/utils/axios.js).
 */
async function request(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const isIdempotentGet = method === 'GET' || method === 'HEAD';

  const runWithRetry = async () => {
    let attempt = 0;
    while (true) {
      try {
        return await executeFetch(path, { ...options, method });
      } catch (error) {
        const canRetry =
          isIdempotentGet &&
          !options.signal?.aborted &&
          attempt < MAX_GET_RETRIES &&
          (error?.code === 'NETWORK_ERROR' ||
            error?.code === 'TIMEOUT_ERROR' ||
            RETRYABLE_STATUS_CODES.has(error?.status));

        if (!canRetry) {
          throw error;
        }

        attempt += 1;
        const delayMs = 800 * attempt + Math.floor(Math.random() * 250);
        await sleep(delayMs);
      }
    }
  };

  if (method === 'GET' && !options.disableDedupe && !options.signal) {
    const tokenHint = options.requiresAuth === false ? 'pub' : 'auth';
    const key = `${env.apiUrl}${normalizePath(path)}|${tokenHint}`;
    if (inFlightGetRequests.has(key)) {
      return inFlightGetRequests.get(key);
    }
    const promise = runWithRetry().finally(() => {
      inFlightGetRequests.delete(key);
    });
    inFlightGetRequests.set(key, promise);
    return promise;
  }

  return runWithRetry();
}

export const httpClient = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
