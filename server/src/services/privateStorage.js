import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { once } from "node:events";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import mongoose from "mongoose";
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

function gridFsBucket() {
  if (!mongoose.connection.db) throw new Error("MongoDB storage requires an active database connection.");
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: env.GRIDFS_BUCKET_NAME });
}

async function putGridFs(key, buffer, contentType) {
  const upload = gridFsBucket().openUploadStream(key, { metadata: { contentType } });
  const completed = once(upload, "finish");
  upload.end(buffer);
  await completed;
}

async function getGridFs(key) {
  const chunks = [];
  const download = gridFsBucket().openDownloadStreamByName(key, { revision: -1 });
  download.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
  await once(download, "end");
  return Buffer.concat(chunks);
}

async function deleteGridFs(key) {
  const bucket = gridFsBucket();
  const files = await bucket.find({ filename: key }).toArray();
  await Promise.all(files.map((file) => bucket.delete(file._id)));
}

export const privateStorage = {
  async put(key, buffer, contentType) {
    if (env.STORAGE_DRIVER === "s3") {
      await s3Client().send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: buffer, ContentType: contentType }));
      return;
    }
    if (env.STORAGE_DRIVER === "mongodb") {
      await putGridFs(key, buffer, contentType);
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
    if (env.STORAGE_DRIVER === "mongodb") return getGridFs(key);
    return readFile(localPath(key));
  },

  async delete(key) {
    if (env.STORAGE_DRIVER === "s3") {
      await s3Client().send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      return;
    }
    if (env.STORAGE_DRIVER === "mongodb") {
      await deleteGridFs(key);
      return;
    }
    try {
      await unlink(localPath(key));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  },
};
