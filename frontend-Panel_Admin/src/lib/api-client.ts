import { env } from '../config/env';
import type { AuthSessionResponse, AuthTokens } from '../types/auth.types';

const TOKENS_STORAGE_KEY = 'taxiapp_auth_tokens';

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: string[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: string[],
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function getStoredTokens(): AuthTokens | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TOKENS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthTokens>;
    if (
      typeof parsed.accessToken === 'string' &&
      typeof parsed.refreshToken === 'string'
    ) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        expiresIn: typeof parsed.expiresIn === 'number' ? parsed.expiresIn : 3600,
        tokenType: typeof parsed.tokenType === 'string' ? parsed.tokenType : 'bearer',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: AuthTokens): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOKENS_STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    // Ignora restricciones de almacenamiento local
  }
}

export function clearStoredTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOKENS_STORAGE_KEY);
  } catch {
    // Ignora restricciones de almacenamiento local
  }
}

/**
 * Elimina propiedades undefined o vacías para cumplir con ValidationPipe (forbidNonWhitelisted).
 */
export function cleanPayload<T extends Record<string, unknown>>(
  payload: T,
): Partial<T> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    cleaned[key] = typeof value === 'string' ? value.trim() : value;
  }
  return cleaned as Partial<T>;
}

type UnauthorizedListener = () => void;
type SessionRefreshedListener = (session: AuthSessionResponse) => void;

let unauthorizedListener: UnauthorizedListener | null = null;
let sessionRefreshedListener: SessionRefreshedListener | null = null;
let activeRefreshPromise: Promise<AuthSessionResponse | null> | null = null;

export function registerAuthListeners(listeners: {
  onUnauthorized?: UnauthorizedListener;
  onSessionRefreshed?: SessionRefreshedListener;
}): () => void {
  unauthorizedListener = listeners.onUnauthorized ?? null;
  sessionRefreshedListener = listeners.onSessionRefreshed ?? null;
  return () => {
    unauthorizedListener = null;
    sessionRefreshedListener = null;
  };
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let code = 'HTTP_ERROR';
  let message = `Error HTTP ${response.status}`;
  let details: string[] | undefined;

  try {
    const data = (await response.json()) as {
      code?: string;
      error?: string;
      message?: string | string[];
      statusCode?: number;
    };

    if (typeof data.code === 'string') {
      code = data.code;
    } else if (typeof data.error === 'string') {
      code = data.error;
    }

    if (Array.isArray(data.message) && data.message.length > 0) {
      details = data.message;
      message = data.message.join('. ');
    } else if (typeof data.message === 'string' && data.message.trim()) {
      message = data.message;
    }
  } catch {
    if (response.statusText) {
      message = response.statusText;
    }
  }

  return new ApiError(response.status, code, message, details);
}

async function executeRefreshToken(): Promise<AuthSessionResponse | null> {
  const currentTokens = getStoredTokens();
  if (!currentTokens?.refreshToken) {
    return null;
  }

  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await fetch(`${env.apiBaseUrl}/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentTokens.refreshToken }),
      });

      if (!response.ok) {
        clearStoredTokens();
        unauthorizedListener?.();
        return null;
      }

      const session = (await response.json()) as AuthSessionResponse;
      setStoredTokens(session.tokens);
      sessionRefreshedListener?.(session);
      return session;
    } catch {
      clearStoredTokens();
      unauthorizedListener?.();
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  skipAuthRefresh?: boolean;
  signal?: AbortSignal;
}

/**
 * Cliente HTTP centralizado con inyección Bearer JWT y auto-refresh ante 401.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuth = false,
    skipAuthRefresh = false,
    signal,
  } = options;

  const url = `${env.apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const buildHeaders = (accessToken?: string): HeadersInit => {
    const nextHeaders: Record<string, string> = { ...headers };
    if (!isFormData && body !== undefined && !nextHeaders['Content-Type']) {
      nextHeaders['Content-Type'] = 'application/json';
    }
    if (!skipAuth && accessToken) {
      nextHeaders.Authorization = `Bearer ${accessToken}`;
    }
    return nextHeaders;
  };

  const runFetch = async (accessToken?: string): Promise<Response> => {
    try {
      return await fetch(url, {
        method,
        headers: buildHeaders(accessToken),
        body:
          body === undefined
            ? undefined
            : isFormData
              ? (body as FormData)
              : JSON.stringify(body),
        signal,
      });
    } catch {
      throw new ApiError(
        0,
        'NETWORK_ERROR',
        'No se pudo conectar con el servidor. Verifica que el backend esté activo en localhost:3000.',
      );
    }
  };

  const tokens = skipAuth ? null : getStoredTokens();
  let response = await runFetch(tokens?.accessToken);

  if (
    response.status === 401 &&
    !skipAuth &&
    !skipAuthRefresh &&
    tokens?.refreshToken
  ) {
    const refreshed = await executeRefreshToken();
    if (refreshed?.tokens.accessToken) {
      response = await runFetch(refreshed.tokens.accessToken);
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
