const rawApiBaseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'http://localhost:3000/api/v1';

export const env = {
  apiBaseUrl: rawApiBaseUrl.replace(/\/+$/, ''),
  appName:
    (import.meta.env.VITE_APP_NAME as string | undefined) ??
    'AppTaxi',
} as const;
