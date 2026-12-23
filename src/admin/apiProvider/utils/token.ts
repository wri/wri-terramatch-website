import { browserCookies } from "@/utils/browserCookies";

const TOKEN_STORAGE_KEY = "access_token";
const COOKIE_STORAGE_KEY = "accessToken";
const MiddlewareCacheKey = "middlewareCache";

export const getAccessToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);

export const setAccessToken = (token: string) => {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  browserCookies.set(COOKIE_STORAGE_KEY, token, {
    maxAge: 60 * 60 * 12, // 12 hours
    secure: !import.meta.env.DEV,
    path: "/"
  });
};

export const removeAccessToken = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  browserCookies.remove(COOKIE_STORAGE_KEY, {
    path: "/auth/login"
  });
  browserCookies.remove(MiddlewareCacheKey, {
    path: "/auth/login"
  });
};
