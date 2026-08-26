import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const issuer = "careercompass-api";
const audience = "careercompass-client";

function verify(token, secret, expectedType) {
  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      audience,
      issuer,
    });

    if (typeof payload === "string" || payload.typ !== expectedType) {
      throw new Error("Unexpected token type");
    }

    return payload;
  } catch {
    throw new ApiError(
      401,
      "INVALID_SESSION",
      "Your session is invalid or has expired.",
    );
  }
}

export function issueAccessToken(user) {
  return jwt.sign(
    {
      typ: "access",
      roles: user.roles,
      ver: user.tokenVersion,
    },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: "HS256",
      audience,
      expiresIn: env.ACCESS_TOKEN_TTL_MINUTES * 60,
      issuer,
      jwtid: randomUUID(),
      subject: user._id.toString(),
    },
  );
}

export function issueRefreshToken(user, familyId = randomUUID()) {
  const tokenId = randomUUID();
  const expiresInSeconds = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;
  const token = jwt.sign(
    {
      typ: "refresh",
      familyId,
      ver: user.tokenVersion,
    },
    env.JWT_REFRESH_SECRET,
    {
      algorithm: "HS256",
      audience,
      expiresIn: expiresInSeconds,
      issuer,
      jwtid: tokenId,
      subject: user._id.toString(),
    },
  );

  return {
    token,
    tokenId,
    familyId,
    expiresAt: new Date(Date.now() + expiresInSeconds * 1_000),
  };
}

export function verifyAccessToken(token) {
  return verify(token, env.JWT_ACCESS_SECRET, "access");
}

export function verifyRefreshToken(token) {
  return verify(token, env.JWT_REFRESH_SECRET, "refresh");
}

export function hashTokenIdentifier(tokenId) {
  return createHash("sha256").update(tokenId).digest("hex");
}

export function issueOAuthState(userId) {
  return jwt.sign({ typ: "github_oauth" }, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    audience,
    expiresIn: 10 * 60,
    issuer,
    jwtid: randomUUID(),
    subject: userId.toString(),
  });
}

export function verifyOAuthState(token, userId) {
  const payload = verify(token, env.JWT_ACCESS_SECRET, "github_oauth");
  if (payload.sub !== userId.toString()) {
    throw new ApiError(401, "INVALID_OAUTH_STATE", "The GitHub connection state is invalid.");
  }
  return payload;
}
