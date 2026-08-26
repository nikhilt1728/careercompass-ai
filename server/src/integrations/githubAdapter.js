import { env } from "../config/env.js";
import { classifyProviderResponse, ProviderError } from "./providerError.js";

async function providerFetch(url, options = {}) {
  try {
    return await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(env.PROVIDER_TIMEOUT_MS),
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new ProviderError("PROVIDER_TIMEOUT", "GitHub did not respond in time.", { retryable: true });
    }
    throw new ProviderError("PROVIDER_UNAVAILABLE", "GitHub could not be reached.", { retryable: true });
  }
}

function headers(token) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

async function jsonResponse(response) {
  if (!response.ok) {
    throw classifyProviderResponse("GitHub", response);
  }
  try {
    return await response.json();
  } catch {
    throw new ProviderError("PROVIDER_MALFORMED_RESPONSE", "GitHub returned malformed data.");
  }
}

export const githubAdapter = {
  isConfigured() {
    return Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
  },

  authorizationUrl(state) {
    const url = new URL("https://github.com/login/oauth/authorize");
    url.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
    url.searchParams.set("redirect_uri", env.GITHUB_CALLBACK_URL);
    url.searchParams.set("scope", "read:user");
    url.searchParams.set("state", state);
    return url.toString();
  },

  async exchangeCode(code) {
    const response = await providerFetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: env.GITHUB_CALLBACK_URL,
      }),
    });
    const data = await jsonResponse(response);
    if (!data.access_token || data.error) {
      throw new ProviderError("PROVIDER_AUTH_FAILED", "GitHub did not authorize this connection.", {
        statusCode: 400,
      });
    }
    return data.access_token;
  },

  async fetchIdentity(token) {
    const response = await providerFetch(`${env.GITHUB_API_URL}/user`, { headers: headers(token) });
    const user = await jsonResponse(response);
    if (!user.id || !user.login) {
      throw new ProviderError("PROVIDER_MALFORMED_RESPONSE", "GitHub returned an incomplete identity.");
    }
    return {
      externalId: String(user.id),
      handle: user.login,
      profileUrl: user.html_url ?? "",
      avatarUrl: user.avatar_url ?? "",
      displayName: user.name ?? user.login,
    };
  },

  async fetchRepositories(token) {
    const url = new URL(`${env.GITHUB_API_URL}/user/repos`);
    url.searchParams.set("affiliation", "owner");
    url.searchParams.set("per_page", "100");
    url.searchParams.set("sort", "updated");
    const repositories = await jsonResponse(await providerFetch(url, { headers: headers(token) }));
    if (!Array.isArray(repositories)) {
      throw new ProviderError("PROVIDER_MALFORMED_RESPONSE", "GitHub returned malformed repositories.");
    }

    return Promise.all(
      repositories.slice(0, 100).map(async (repository) => {
        let languages;
        try {
          languages = await jsonResponse(
            await providerFetch(repository.languages_url, { headers: headers(token) }),
          );
        } catch {
          languages = {};
        }
        return {
          repositoryId: String(repository.id),
          name: repository.name,
          fullName: repository.full_name,
          url: repository.html_url,
          description: repository.description ?? "",
          topics: Array.isArray(repository.topics) ? repository.topics : [],
          languages,
          stars: repository.stargazers_count ?? 0,
          forks: repository.forks_count ?? 0,
          archived: Boolean(repository.archived),
          fork: Boolean(repository.fork),
          defaultBranch: repository.default_branch ?? "",
          pushedAt: repository.pushed_at ?? null,
          providerUpdatedAt: repository.updated_at ?? null,
        };
      }),
    );
  },
};
