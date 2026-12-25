let memoryToken: string | null = null;
let memoryAdminToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function setAdminToken(token: string | null) {
  memoryAdminToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function getAdminToken(): string | null {
  return memoryAdminToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  mode: 'user' | 'admin' | 'public' = 'user'
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'AsthaCredit');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = mode === 'admin' ? memoryAdminToken : mode === 'user' ? memoryToken : null;
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const msg =
      data && typeof data.error === 'string'
        ? data.error
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}
