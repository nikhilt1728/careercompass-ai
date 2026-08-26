import { authCookieNames } from "../services/cookieService.js";

export function createAuthenticate({ auth }) {
  return async function authenticate(req, res, next) {
    try {
      req.user = await auth.authenticate(req.cookies[authCookieNames.access]);
      next();
    } catch (error) {
      next(error);
    }
  };
}
