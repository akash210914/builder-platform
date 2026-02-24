import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

let axiosInstance: AxiosInstance | null = null;
let refreshPromise: Promise<string> | null = null;

// Lazy import to avoid circular deps — authStore is set after creation
let getAccessToken: () => string | null = () => null;
let getRefreshToken: () => string | null = () => null;
let setAccessToken: (token: string) => void = () => {};
let logout: () => void = () => {};

export function configureApiClient(fns: {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  setAccessToken: (token: string) => void;
  logout: () => void;
}): void {
  getAccessToken = fns.getAccessToken;
  getRefreshToken = fns.getRefreshToken;
  setAccessToken = fns.setAccessToken;
  logout = fns.logout;
}

function createInstance(): AxiosInstance {
  const instance = axios.create({ baseURL: '/api', timeout: 30000 });

  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  instance.interceptors.response.use(
    res => res,
    async error => {
      const original = error.config;
      if (error.response?.status === 401 && !original._retry) {
        original._retry = true;
        try {
          if (!refreshPromise) {
            const rToken = getRefreshToken();
            if (!rToken) throw new Error('No refresh token');
            refreshPromise = axios
              .post('/api/auth/refresh', { refreshToken: rToken })
              .then(r => r.data.accessToken)
              .finally(() => { refreshPromise = null; });
          }
          const newToken = await refreshPromise;
          setAccessToken(newToken);
          original.headers.Authorization = `Bearer ${newToken}`;
          return instance(original);
        } catch {
          logout();
          return Promise.reject(error);
        }
      }
      return Promise.reject(error);
    }
  );

  return instance;
}

export function getApiClient(): AxiosInstance {
  if (!axiosInstance) axiosInstance = createInstance();
  return axiosInstance;
}

export const api = new Proxy({} as AxiosInstance, {
  get(_target, prop) {
    return (getApiClient() as never)[prop];
  },
});
