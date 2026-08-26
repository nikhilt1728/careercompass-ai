import { env } from "../config/env.js";

export const authCookieNames = Object.freeze({
  access: "cc_access",
  refresh: "cc_refresh",
});

function options(path, maxAge) {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    domain: env.COOKIE_DOMAIN,
    path,
    maxAge,
  };
}

export function setAuthenticationCookies(res, tokens) {
  res.cookie(
    authCookieNames.access,
    tokens.accessToken,
    options("/", env.ACCESS_TOKEN_TTL_MINUTES * 60 * 1_000),
  );
  res.cookie(
    authCookieNames.refresh,
    tokens.refreshToken,
    options("/api/v1/auth", env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1_000),
  );
}

export function clearAuthenticationCookies(res) {
  res.clearCookie(authCookieNames.access, options("/", undefined));
  res.clearCookie(
    authCookieNames.refresh,
    options("/api/v1/auth", undefined),
  );
}
