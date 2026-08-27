import {
  authCookieNames,
  clearAuthenticationCookies,
  setAuthenticationCookies,
} from "../services/cookieService.js";
import { sendSuccess } from "../utils/response.js";

export function createAuthController({ auth }) {
  return {
    register: async (req, res) => {
      const result = await auth.register(req.validatedBody);
      setAuthenticationCookies(res, result.tokens);
      return sendSuccess(res, {
        statusCode: 201,
        data: { user: result.user },
        message: "Your account has been created.",
        requestId: req.id,
      });
    },

    login: async (req, res) => {
      const result = await auth.login(req.validatedBody);
      setAuthenticationCookies(res, result.tokens);
      return sendSuccess(res, {
        data: { user: result.user },
        message: "You are signed in.",
        requestId: req.id,
      });
    },

    refresh: async (req, res) => {
      try {
        const result = await auth.refresh(req.cookies[authCookieNames.refresh]);
        setAuthenticationCookies(res, result.tokens);
        return sendSuccess(res, {
          data: { user: result.user },
          message: "Your session has been refreshed.",
          requestId: req.id,
        });
      } catch (error) {
        clearAuthenticationCookies(res);
        throw error;
      }
    },

    logout: async (req, res) => {
      await auth.logout(req.cookies[authCookieNames.refresh]);
      clearAuthenticationCookies(res);
      return sendSuccess(res, {
        data: null,
        message: "You are signed out.",
        requestId: req.id,
      });
    },

    session: async (req, res) =>
      sendSuccess(res, {
        data: { user: req.user },
        message: "Your session is active.",
        requestId: req.id,
      }),

    changePassword: async (req, res) => {
      const result = await auth.changePassword(req.user.id, req.validatedBody);
      setAuthenticationCookies(res, result.tokens);
      return sendSuccess(res, {
        data: { user: result.user },
        message: "Your password has been changed and other sessions were revoked.",
        requestId: req.id,
      });
    },

    deleteAccount: async (req, res) => {
      await auth.deleteAccount(req.user.id);
      clearAuthenticationCookies(res);
      return sendSuccess(res, {
        data: null,
        message: "Your account, private files, owned data, and active sessions have been deleted.",
        requestId: req.id,
      });
    },

    exportAccount: async (req, res) => sendSuccess(res, {
      data: { export: await auth.exportAccount(req.user.id) },
      message: "Your private account export is ready.",
      requestId: req.id,
    }),
  };
}
