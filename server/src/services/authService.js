import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import { RefreshSession } from "../models/RefreshSession.js";
import { User } from "../models/User.js";
import { UserProfile } from "../models/UserProfile.js";
import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";
import {
  hashTokenIdentifier,
  issueAccessToken,
  issueRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "./tokenService.js";

let dummyPasswordHashPromise;

function publicUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    roles: user.roles,
    status: user.status,
    createdAt: user.createdAt,
  };
}

async function compareLoginPassword(user, candidatePassword) {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = bcrypt.hash(
      `invalid-${randomUUID()}`,
      env.BCRYPT_ROUNDS,
    );
  }

  const passwordHash = user?.passwordHash ?? (await dummyPasswordHashPromise);
  const matches = await bcrypt.compare(candidatePassword, passwordHash);
  return Boolean(user && matches);
}

async function createSession(user, familyId) {
  const refresh = issueRefreshToken(user, familyId);
  const tokenHash = hashTokenIdentifier(refresh.tokenId);

  await RefreshSession.create({
    user: user._id,
    familyId: refresh.familyId,
    tokenHash,
    expiresAt: refresh.expiresAt,
  });

  return {
    accessToken: issueAccessToken(user),
    refreshToken: refresh.token,
    refreshTokenHash: tokenHash,
  };
}

async function revokeSessionFamily(session) {
  await RefreshSession.updateMany(
    {
      user: session.user,
      familyId: session.familyId,
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } },
  );
}

export const authService = {
  async register({ email, password }) {
    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
    let user;

    try {
      user = await User.create({ email, passwordHash });
    } catch (error) {
      if (error?.code === 11_000) {
        throw new ApiError(
          409,
          "EMAIL_ALREADY_REGISTERED",
          "An account already exists for this email address.",
        );
      }

      throw error;
    }

    const tokens = await createSession(user);
    return { user: publicUser(user), tokens };
  },

  async login({ email, password }) {
    const user = await User.findOne({ email }).select("+passwordHash +tokenVersion");
    const validPassword = await compareLoginPassword(user, password);

    if (!validPassword || user.status !== "active") {
      throw new ApiError(
        401,
        "INVALID_CREDENTIALS",
        "The email address or password is incorrect.",
      );
    }

    const tokens = await createSession(user);
    return { user: publicUser(user), tokens };
  },

  async refresh(rawRefreshToken) {
    if (!rawRefreshToken) {
      throw new ApiError(401, "REFRESH_REQUIRED", "A refresh session is required.");
    }

    const payload = verifyRefreshToken(rawRefreshToken);
    const tokenHash = hashTokenIdentifier(payload.jti);
    const session = await RefreshSession.findOne({ tokenHash });

    if (!session) {
      throw new ApiError(
        401,
        "INVALID_SESSION",
        "Your session is invalid or has expired.",
      );
    }

    if (session.revokedAt || session.expiresAt <= new Date()) {
      await revokeSessionFamily(session);
      throw new ApiError(
        401,
        "REUSED_SESSION",
        "This session has already been used. Sign in again.",
      );
    }

    if (session.user.toString() !== payload.sub) {
      await revokeSessionFamily(session);
      throw new ApiError(401, "INVALID_SESSION", "The session owner is invalid.");
    }

    const user = await User.findById(payload.sub).select("+tokenVersion");

    if (
      !user ||
      user.status !== "active" ||
      user.tokenVersion !== payload.ver
    ) {
      await revokeSessionFamily(session);
      throw new ApiError(
        401,
        "INVALID_SESSION",
        "Your session is invalid or has expired.",
      );
    }

    const refresh = issueRefreshToken(user, session.familyId);
    const replacementHash = hashTokenIdentifier(refresh.tokenId);
    const rotated = await RefreshSession.findOneAndUpdate(
      { _id: session._id, revokedAt: null },
      {
        $set: {
          revokedAt: new Date(),
          replacedByTokenHash: replacementHash,
        },
      },
    );

    if (!rotated) {
      await revokeSessionFamily(session);
      throw new ApiError(
        401,
        "REUSED_SESSION",
        "This session has already been used. Sign in again.",
      );
    }

    await RefreshSession.create({
      user: user._id,
      familyId: session.familyId,
      tokenHash: replacementHash,
      expiresAt: refresh.expiresAt,
    });

    return {
      user: publicUser(user),
      tokens: {
        accessToken: issueAccessToken(user),
        refreshToken: refresh.token,
      },
    };
  },

  async logout(rawRefreshToken) {
    if (!rawRefreshToken) {
      return;
    }

    try {
      const payload = verifyRefreshToken(rawRefreshToken);
      const tokenHash = hashTokenIdentifier(payload.jti);
      await RefreshSession.updateOne(
        { tokenHash, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
    } catch {
      // Logout is idempotent and always clears local cookies.
    }
  },

  async authenticate(rawAccessToken) {
    if (!rawAccessToken) {
      throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Sign in to continue.");
    }

    const payload = verifyAccessToken(rawAccessToken);
    const user = await User.findById(payload.sub).select("+tokenVersion");

    if (
      !user ||
      user.status !== "active" ||
      user.tokenVersion !== payload.ver
    ) {
      throw new ApiError(
        401,
        "INVALID_SESSION",
        "Your session is invalid or has expired.",
      );
    }

    return publicUser(user);
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    const user = await User.findById(userId).select("+passwordHash +tokenVersion");

    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new ApiError(
        401,
        "INVALID_CURRENT_PASSWORD",
        "The current password is incorrect.",
      );
    }

    user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
    user.passwordChangedAt = new Date();
    user.tokenVersion += 1;
    await user.save();
    await RefreshSession.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    const tokens = await createSession(user);
    return { user: publicUser(user), tokens };
  },

  async deleteAccount(userId) {
    await UserProfile.deleteOne({ user: userId });
    await RefreshSession.deleteMany({ user: userId });
    await User.deleteOne({ _id: userId });
  },
};
