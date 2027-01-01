export const THEME_STORAGE_KEY = "gs-theme";

export const AUTH_THEME_PATHS = ["/login", "/register"] as const;

export function isAuthThemePath(pathname: string) {
  return AUTH_THEME_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}
