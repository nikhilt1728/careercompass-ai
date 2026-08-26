import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "../config/env.js";

const localRoot = path.resolve(process.cwd(), env.LOCAL_STORAGE_PATH);

function localPath(key) {
  const resolved = path.resolve(localRoot, key);
  if (!resolved.startsWith(`${localRoot}${path.sep}`)) throw new Error("Invalid storage key.");
  return resolved;
}

function s3Client() {
  const credentials = env.S3_ACCESS_KEY_ID
    ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
    : undefined;
  return new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials,
  });
}

async function bodyToBuffer(body) {
  if (!body) return Buffer.alloc(0);
  return Buffer.from(await body.transformToByteArray());
}

export const privateStorage = {
  async put(key, buffer, contentType) {
    if (env.STORAGE_DRIVER === "s3") {
      await s3Client().send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: buffer, ContentType: contentType }));
      return;
    }
    const target = localPath(key);
    await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    await writeFile(target, buffer, { mode: 0o600 });
  },

  async get(key) {
    if (env.STORAGE_DRIVER === "s3") {
      const result = await s3Client().send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      return bodyToBuffer(result.Body);
    }
    return readFile(localPath(key));
  },

  async delete(key) {
    if (env.STORAGE_DRIVER === "s3") {
      await s3Client().send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      return;
    }
    try {
      await unlink(localPath(key));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  },
};
