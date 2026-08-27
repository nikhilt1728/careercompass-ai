import "dotenv/config";
import { z } from "zod";

const developmentAccessSecret = "development-only-access-secret-change-me";
const developmentRefreshSecret = "development-only-refresh-secret-change-me";
const developmentIntegrationKey = "development-only-integration-key-change-me";

const booleanFromEnvironment = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  return value.toLowerCase() === "true";
}, z.boolean());

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().max(65_535).default(4000),
    CLIENT_URL: z.string().url().default("http://localhost:5173"),
    SERVE_CLIENT: booleanFromEnvironment.default(false),
    CLIENT_DIST_PATH: z.string().min(1).default("client/dist"),
    MONGODB_URI: z
      .string()
      .min(1)
      .default("mongodb://127.0.0.1:27017/careercompass"),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace"])
      .default("info"),
    JWT_ACCESS_SECRET: z.string().min(32).default(developmentAccessSecret),
    JWT_REFRESH_SECRET: z.string().min(32).default(developmentRefreshSecret),
    ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(60).default(15),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
    BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12),
    COOKIE_SECURE: booleanFromEnvironment.default(false),
    COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
    COOKIE_DOMAIN: z.string().trim().optional().transform((value) => value || undefined),
    TRUST_PROXY: booleanFromEnvironment.default(false),
    GITHUB_CLIENT_ID: z.string().trim().optional().transform((value) => value || undefined),
    GITHUB_CLIENT_SECRET: z.string().trim().optional().transform((value) => value || undefined),
    GITHUB_CALLBACK_URL: z
      .string()
      .url()
      .default("http://localhost:4000/api/v1/integrations/github/callback"),
    GITHUB_API_URL: z.string().url().default("https://api.github.com"),
    CODEFORCES_API_URL: z.string().url().default("https://codeforces.com/api"),
    PROVIDER_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(30_000).default(10_000),
    INTEGRATION_ENCRYPTION_KEY: z.string().min(32).default(developmentIntegrationKey),
    STORAGE_DRIVER: z.enum(["local", "mongodb", "s3"]).default("local"),
    LOCAL_STORAGE_PATH: z.string().min(1).default(".data/private-uploads"),
    GRIDFS_BUCKET_NAME: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_.-]+$/).default("privateUploads"),
    MAX_UPLOAD_BYTES: z.coerce.number().int().min(100_000).max(20_000_000).default(5_000_000),
    S3_BUCKET: z.string().trim().optional().transform((value) => value || undefined),
    S3_REGION: z.string().trim().default("us-east-1"),
    S3_ENDPOINT: z.string().url().optional().or(z.literal("")).transform((value) => value || undefined),
    S3_ACCESS_KEY_ID: z.string().trim().optional().transform((value) => value || undefined),
    S3_SECRET_ACCESS_KEY: z.string().trim().optional().transform((value) => value || undefined),
    S3_FORCE_PATH_STYLE: booleanFromEnvironment.default(false),
    GEMINI_API_KEY: z.string().trim().optional().transform((value) => value || undefined),
    GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.7-flash"),
    GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(120_000).default(30_000),
    GEMINI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(500).max(16_000).default(4_000),
    QUEUE_DRIVER: z.enum(["inline", "redis"]).default("inline"),
    REDIS_URL: z.string().url().default("redis://127.0.0.1:6379"),
    JOB_QUEUE_NAME: z.string().trim().min(1).max(100).default("careercompass-operations"),
    WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(20).default(4),
    ERROR_MONITORING_DSN: z.string().url().optional().or(z.literal("")).transform((value) => value || undefined),
  })
  .superRefine((configuration, context) => {
    if (
      configuration.NODE_ENV === "production" &&
      configuration.JWT_ACCESS_SECRET === developmentAccessSecret
    ) {
      context.addIssue({
        code: "custom",
        path: ["JWT_ACCESS_SECRET"],
        message: "Production requires a unique access-token secret.",
      });
    }

    if (
      configuration.NODE_ENV === "production" &&
      configuration.JWT_REFRESH_SECRET === developmentRefreshSecret
    ) {
      context.addIssue({
        code: "custom",
        path: ["JWT_REFRESH_SECRET"],
        message: "Production requires a unique refresh-token secret.",
      });
    }

    if (configuration.NODE_ENV === "production" && !configuration.COOKIE_SECURE) {
      context.addIssue({
        code: "custom",
        path: ["COOKIE_SECURE"],
        message: "Production authentication cookies must be secure.",
      });
    }

    if (configuration.COOKIE_SAME_SITE === "none" && !configuration.COOKIE_SECURE) {
      context.addIssue({
        code: "custom",
        path: ["COOKIE_SAME_SITE"],
        message: "SameSite=None cookies must also be secure.",
      });
    }

    if (
      configuration.NODE_ENV === "production" &&
      configuration.INTEGRATION_ENCRYPTION_KEY === developmentIntegrationKey
    ) {
      context.addIssue({
        code: "custom",
        path: ["INTEGRATION_ENCRYPTION_KEY"],
        message: "Production requires a unique integration encryption key.",
      });
    }

    if (Boolean(configuration.GITHUB_CLIENT_ID) !== Boolean(configuration.GITHUB_CLIENT_SECRET)) {
      context.addIssue({
        code: "custom",
        path: ["GITHUB_CLIENT_ID"],
        message: "GitHub client ID and secret must be configured together.",
      });
    }

    if (configuration.STORAGE_DRIVER === "s3" && !configuration.S3_BUCKET) {
      context.addIssue({
        code: "custom",
        path: ["S3_BUCKET"],
        message: "S3 storage requires a bucket.",
      });
    }

    if (Boolean(configuration.S3_ACCESS_KEY_ID) !== Boolean(configuration.S3_SECRET_ACCESS_KEY)) {
      context.addIssue({
        code: "custom",
        path: ["S3_ACCESS_KEY_ID"],
        message: "S3 access key ID and secret must be configured together.",
      });
    }

    if (configuration.NODE_ENV === "production" && configuration.QUEUE_DRIVER !== "redis") {
      context.addIssue({
        code: "custom",
        path: ["QUEUE_DRIVER"],
        message: "Production requires the Redis-backed worker queue.",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const fields = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
  throw new Error(`Invalid server environment configuration: ${fields}`);
}

export const env = Object.freeze(parsed.data);
