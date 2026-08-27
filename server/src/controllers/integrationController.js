import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { sendSuccess } from "../utils/response.js";
import { issueOAuthState, verifyOAuthState } from "../services/tokenService.js";

const oauthCookie = "cc_github_oauth_state";

function oauthCookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    domain: env.COOKIE_DOMAIN,
    path: "/api/v1/integrations/github/callback",
    maxAge,
  };
}

export function createIntegrationController({ integrations, operations }) {
  return {
    overview: async (req, res) => sendSuccess(res, {
      data: await integrations.getOverview(req.user.id),
      message: "Integration status loaded.",
      requestId: req.id,
    }),

    githubStart: async (req, res) => {
      const state = issueOAuthState(req.user.id);
      const authorizationUrl = integrations.githubAuthorizationUrl(state);
      res.cookie(oauthCookie, state, oauthCookieOptions(10 * 60 * 1_000));
      return sendSuccess(res, {
        data: { authorizationUrl },
        message: "GitHub authorization is ready.",
        requestId: req.id,
      });
    },

    githubCallback: async (req, res) => {
      const state = String(req.query.state ?? "");
      const storedState = req.cookies[oauthCookie];
      if (!state || !storedState || state !== storedState) {
        throw new ApiError(401, "INVALID_OAUTH_STATE", "The GitHub connection state is invalid.");
      }
      verifyOAuthState(state, req.user.id);
      if (!req.query.code) throw new ApiError(400, "OAUTH_CODE_MISSING", "GitHub did not provide an authorization code.");
      await integrations.connectGitHub(req.user.id, String(req.query.code));
      res.clearCookie(oauthCookie, oauthCookieOptions(undefined));
      res.redirect(`${env.CLIENT_URL}/integrations?github=connected`);
    },

    githubSync: async (req, res) => {
      const outcome = await operations.run(req.user.id, "github_sync", {}, () => integrations.syncGitHub(req.user.id));
      return sendSuccess(res, {
        statusCode: 202,
        data: outcome.result ? { ...outcome.result, operation: outcome.operation } : { operation: outcome.operation },
        message: outcome.result ? "GitHub sync completed." : "GitHub sync queued.",
        requestId: req.id,
      });
    },

    githubDisconnect: async (req, res) => {
      await integrations.disconnectGitHub(req.user.id);
      return sendSuccess(res, { message: "GitHub connection and private snapshots removed.", requestId: req.id });
    },

    codeforcesConnect: async (req, res) => {
      const payload = { handle: req.validatedBody.handle };
      const outcome = await operations.run(req.user.id, "codeforces_connect", payload, () => integrations.connectCodeforces(req.user.id, payload.handle));
      return sendSuccess(res, {
        statusCode: 202,
        data: outcome.result ? { ...outcome.result, operation: outcome.operation } : { operation: outcome.operation },
        message: outcome.result ? "Codeforces profile connected and synced." : "Codeforces connection queued.",
        requestId: req.id,
      });
    },

    codeforcesSync: async (req, res) => {
      const outcome = await operations.run(req.user.id, "codeforces_sync", {}, () => integrations.syncCodeforces(req.user.id));
      return sendSuccess(res, {
        statusCode: 202,
        data: outcome.result ? { ...outcome.result, operation: outcome.operation } : { operation: outcome.operation },
        message: outcome.result ? "Codeforces sync completed." : "Codeforces sync queued.",
        requestId: req.id,
      });
    },

    leetcodeImport: async (req, res) => sendSuccess(res, {
      statusCode: 202,
      data: await integrations.importLeetCode(req.user.id, req.validatedBody),
      message: "Owner-supplied LeetCode data imported.",
      requestId: req.id,
    }),

    repositoryVisibility: async (req, res) => sendSuccess(res, {
      data: { repository: await integrations.setRepositoryVisibility(req.user.id, req.params.repositoryId, req.validatedBody.publicSelected) },
      message: "Repository visibility selection saved.",
      requestId: req.id,
    }),

    job: async (req, res) => sendSuccess(res, {
      data: { job: await integrations.getJob(req.user.id, req.params.jobId) },
      message: "Sync job loaded.",
      requestId: req.id,
    }),
  };
}
