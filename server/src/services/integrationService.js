import { codeforcesAdapter } from "../integrations/codeforcesAdapter.js";
import { githubAdapter } from "../integrations/githubAdapter.js";
import { leetcodeManualAdapter } from "../integrations/leetcodeManualAdapter.js";
import { ProviderError } from "../integrations/providerError.js";
import { CodingProfileSnapshot } from "../models/CodingProfileSnapshot.js";
import { LinkedAccount } from "../models/LinkedAccount.js";
import { RepositorySnapshot } from "../models/RepositorySnapshot.js";
import { SyncJob } from "../models/SyncJob.js";
import { ApiError } from "../utils/ApiError.js";
import { decryptProviderToken, encryptProviderToken } from "./tokenEncryption.js";

const activeStates = ["queued", "running"];

function publicAccount(account) {
  if (!account) return null;
  const object = account.toJSON ? account.toJSON() : account;
  delete object.encryptedAccessToken;
  delete object.tokenIv;
  delete object.tokenTag;
  return object;
}

async function beginJob(userId, provider, operation) {
  const existing = await SyncJob.findOne({ user: userId, provider, state: { $in: activeStates } });
  if (existing) {
    throw new ApiError(409, "SYNC_ALREADY_RUNNING", `A ${provider} sync is already running.`, {
      jobId: existing._id,
    });
  }
  return SyncJob.create({
    user: userId,
    provider,
    operation,
    state: "running",
    attempts: 1,
    startedAt: new Date(),
    message: `${provider} ${operation} started.`,
  });
}

async function failJob(job, account, error) {
  const code = error.code ?? "PROVIDER_UNAVAILABLE";
  job.state = code === "PROVIDER_UNAVAILABLE" ? "unavailable" : "failed";
  job.errorCode = code;
  job.message = error.message;
  job.completedAt = new Date();
  await job.save();
  if (account) {
    account.syncStatus = job.state;
    account.lastErrorCode = code;
    account.lastErrorMessage = error.message;
    await account.save();
  }
  throw new ApiError(error.statusCode ?? 502, code, error.message, { jobId: job._id });
}

async function completeJob(job, account, message) {
  job.state = "complete";
  job.message = message;
  job.completedAt = new Date();
  account.syncStatus = "complete";
  account.lastSyncedAt = new Date();
  account.lastErrorCode = "";
  account.lastErrorMessage = "";
  await Promise.all([job.save(), account.save()]);
}

async function storeGitHubRepositories(userId, account, repositories) {
  const seen = [];
  for (const repository of repositories) {
    seen.push(repository.repositoryId);
    await RepositorySnapshot.findOneAndUpdate(
      { user: userId, repositoryId: repository.repositoryId },
      { ...repository, user: userId, linkedAccount: account._id, capturedAt: new Date() },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }
  await RepositorySnapshot.deleteMany({ user: userId, repositoryId: { $nin: seen } });
}

async function syncGitHubAccount(userId, account, token, job) {
  try {
    const identity = await githubAdapter.fetchIdentity(token);
    if (account.externalId && identity.externalId !== account.externalId) {
      throw new ProviderError("PROVIDER_IDENTITY_CHANGED", "GitHub returned a different account identity.", {
        statusCode: 409,
      });
    }
    const repositories = await githubAdapter.fetchRepositories(token);
    Object.assign(account, identity);
    await storeGitHubRepositories(userId, account, repositories);
    await completeJob(job, account, `Synced ${repositories.length} GitHub repositories.`);
    return { job, account: publicAccount(account), repositoryCount: repositories.length };
  } catch (error) {
    return failJob(job, account, error);
  }
}

export const integrationService = {
  githubConfigured() {
    return githubAdapter.isConfigured();
  },

  githubAuthorizationUrl(state) {
    if (!githubAdapter.isConfigured()) {
      throw new ApiError(503, "PROVIDER_NOT_CONFIGURED", "GitHub OAuth is not configured on this server.");
    }
    return githubAdapter.authorizationUrl(state);
  },

  async connectGitHub(userId, code) {
    if (!githubAdapter.isConfigured()) {
      throw new ApiError(503, "PROVIDER_NOT_CONFIGURED", "GitHub OAuth is not configured on this server.");
    }
    const job = await beginJob(userId, "github", "connect");
    let account;
    try {
      const token = await githubAdapter.exchangeCode(code);
      const identity = await githubAdapter.fetchIdentity(token);
      account = await LinkedAccount.findOneAndUpdate(
        { user: userId, provider: "github" },
        {
          user: userId,
          provider: "github",
          source: "oauth",
          syncStatus: "running",
          ...identity,
          ...encryptProviderToken(token),
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      ).select("+encryptedAccessToken +tokenIv +tokenTag");
      return syncGitHubAccount(userId, account, token, job);
    } catch (error) {
      return failJob(job, account, error);
    }
  },

  async syncGitHub(userId) {
    const account = await LinkedAccount.findOne({ user: userId, provider: "github" }).select(
      "+encryptedAccessToken +tokenIv +tokenTag",
    );
    if (!account) throw new ApiError(404, "INTEGRATION_NOT_FOUND", "Connect GitHub before syncing.");
    const job = await beginJob(userId, "github", "sync");
    return syncGitHubAccount(userId, account, decryptProviderToken(account), job);
  },

  async disconnectGitHub(userId) {
    const account = await LinkedAccount.findOneAndDelete({ user: userId, provider: "github" });
    if (account) await RepositorySnapshot.deleteMany({ user: userId, linkedAccount: account._id });
  },

  async connectCodeforces(userId, handle) {
    const account = await LinkedAccount.findOneAndUpdate(
      { user: userId, provider: "codeforces" },
      {
        user: userId,
        provider: "codeforces",
        handle,
        externalId: handle.toLowerCase(),
        profileUrl: `https://codeforces.com/profile/${encodeURIComponent(handle)}`,
        source: "public_api",
        syncStatus: "queued",
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    return this.syncCodeforces(userId, account);
  },

  async syncCodeforces(userId, suppliedAccount) {
    const account = suppliedAccount ?? (await LinkedAccount.findOne({ user: userId, provider: "codeforces" }));
    if (!account) throw new ApiError(404, "INTEGRATION_NOT_FOUND", "Add a Codeforces handle before syncing.");
    const job = await beginJob(userId, "codeforces", suppliedAccount ? "connect" : "sync");
    try {
      const result = await codeforcesAdapter.fetchProfile(account.handle);
      Object.assign(account, result.identity);
      await CodingProfileSnapshot.findOneAndUpdate(
        { user: userId, provider: "codeforces" },
        { ...result.snapshot, user: userId, linkedAccount: account._id, capturedAt: new Date() },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
      await completeJob(job, account, `Synced ${result.snapshot.solvedTotal} unique Codeforces solutions.`);
      return { job, account: publicAccount(account) };
    } catch (error) {
      return failJob(job, account, error);
    }
  },

  async importLeetCode(userId, input) {
    const job = await beginJob(userId, "leetcode", "import");
    let account;
    try {
      const snapshot = leetcodeManualAdapter.parse(input);
      account = await LinkedAccount.findOneAndUpdate(
        { user: userId, provider: "leetcode" },
        {
          user: userId,
          provider: "leetcode",
          handle: input.handle,
          externalId: input.handle.toLowerCase(),
          profileUrl: `https://leetcode.com/u/${encodeURIComponent(input.handle)}/`,
          source: "manual",
          syncStatus: "running",
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
      await CodingProfileSnapshot.findOneAndUpdate(
        { user: userId, provider: "leetcode" },
        { ...snapshot, user: userId, linkedAccount: account._id, capturedAt: new Date() },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
      await completeJob(job, account, `Imported ${snapshot.solvedTotal} LeetCode solutions.`);
      return { job, account: publicAccount(account) };
    } catch (error) {
      return failJob(job, account, error);
    }
  },

  async getOverview(userId) {
    const [accounts, repositories, codingProfiles, jobs] = await Promise.all([
      LinkedAccount.find({ user: userId }).sort({ provider: 1 }),
      RepositorySnapshot.find({ user: userId }).sort({ pushedAt: -1 }),
      CodingProfileSnapshot.find({ user: userId }).sort({ provider: 1 }),
      SyncJob.find({ user: userId }).sort({ createdAt: -1 }).limit(10),
    ]);
    return {
      providers: {
        github: { configured: githubAdapter.isConfigured(), connected: accounts.some((a) => a.provider === "github") },
        codeforces: { configured: true, connected: accounts.some((a) => a.provider === "codeforces") },
        leetcode: {
          configured: false,
          connected: accounts.some((a) => a.provider === "leetcode"),
          mode: "manual_import_only",
        },
      },
      accounts: accounts.map(publicAccount),
      repositories,
      codingProfiles,
      jobs,
    };
  },

  async setRepositoryVisibility(userId, repositoryId, publicSelected) {
    const repository = await RepositorySnapshot.findOneAndUpdate(
      { _id: repositoryId, user: userId },
      { publicSelected },
      { returnDocument: "after" },
    );
    if (!repository) throw new ApiError(404, "REPOSITORY_NOT_FOUND", "Repository snapshot was not found.");
    return repository;
  },

  async getJob(userId, jobId) {
    const job = await SyncJob.findOne({ _id: jobId, user: userId });
    if (!job) throw new ApiError(404, "SYNC_JOB_NOT_FOUND", "Sync job was not found.");
    return job;
  },
};
