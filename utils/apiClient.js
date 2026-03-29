import * as SecureStore from 'expo-secure-store';

export const API_BASE_URL = 'https://crewcoin.herokuapp.com';

export function apiUrl(path) {
  if (!path) return API_BASE_URL;
  if (path.startsWith('http')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export async function getStoredToken() {
  try {
    return await SecureStore.getItemAsync('token');
  } catch (err) {
    console.log('Failed to read stored token:', err);
    return null;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    token,
    authScheme = 'jwt',
    headers = {},
    body,
  } = options;

  const resolvedHeaders = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...headers,
  };

  if (token) {
    resolvedHeaders.authorization = `${authScheme} ${token}`;
  } else if (!resolvedHeaders.authorization && authScheme === 'jwt') {
    resolvedHeaders.authorization = 'jwt';
  }

  const response = await fetch(apiUrl(path), {
    method,
    headers: resolvedHeaders,
    ...(body !== undefined
      ? { body: typeof body === 'string' ? body : JSON.stringify(body) }
      : {}),
  });

  return response;
}

export async function apiJson(path, options = {}) {
  const response = await apiRequest(path, options);
  const data = await response.json();
  return { response, data };
}

export async function apiJsonWithStoredToken(path, options = {}) {
  const token = await getStoredToken();
  return apiJson(path, {
    ...options,
    token,
    authScheme: 'bearer',
  });
}

export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err.message) return err.message;
  if (err.error) return err.error;
  return fallback;
}

export async function safeApi(path, options = {}) {
  try {
    const { response, data } = await apiJson(path, options);

    const ok = Boolean(response?.ok) && (data?.success !== false);
    if (ok) {
      return { ok: true, data, response, error: null };
    }

    const message =
      data?.message ||
      data?.error ||
      `Request failed (${response?.status || 'unknown'})`;

    return {
      ok: false,
      data,
      response,
      error: { message, status: response?.status },
    };
  } catch (err) {
    return {
      ok: false,
      data: null,
      response: null,
      error: { message: getErrorMessage(err), raw: err },
    };
  }
}
