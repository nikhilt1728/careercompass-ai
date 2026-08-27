import { rm } from "node:fs/promises";
import mongoose from "mongoose";
import JSZip from "jszip";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Certificate } from "../models/Certificate.js";
import { RefreshSession } from "../models/RefreshSession.js";
import { Resume } from "../models/Resume.js";
import { User } from "../models/User.js";

const app = createApp();
const testStoragePath = "/tmp/careercompass-test-private-uploads";

async function docxBuffer(text) {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?>
    <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
    </Types>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
    </Relationships>`);
  zip.file("word/document.xml", `<?xml version="1.0" encoding="UTF-8"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body>
    </w:document>`);
  return zip.generateAsync({ type: "nodebuffer" });
}

beforeAll(async () => {
  await connectDatabase();
  if (mongoose.connection.name !== "careercompass_test") throw new Error("Document tests refuse a non-test database.");
  await Promise.all([User.syncIndexes(), RefreshSession.syncIndexes(), Resume.syncIndexes(), Certificate.syncIndexes()]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    RefreshSession.deleteMany({}),
    Resume.deleteMany({}),
    Certificate.deleteMany({}),
    mongoose.connection.db.collection("testPrivateUploads.files").deleteMany({}),
    mongoose.connection.db.collection("testPrivateUploads.chunks").deleteMany({}),
  ]);
  await rm(testStoragePath, { recursive: true, force: true });
});

afterAll(async () => {
  if (mongoose.connection.name === "careercompass_test") await mongoose.connection.dropDatabase();
  await disconnectDatabase();
  await rm(testStoragePath, { recursive: true, force: true });
});

async function registeredAgent(email = "documents@example.com") {
  const agent = request.agent(app);
  await agent.post("/api/v1/auth/register").send({ email, password: "SecurePass123" });
  return agent;
}

describe("private document API", () => {
  it("extracts DOCX resume text and requires an explicit owner confirmation", async () => {
    const agent = await registeredAgent();
    const file = await docxBuffer("Nikhil builds secure Node.js APIs and tested React applications.");
    const upload = await agent
      .post("/api/v1/documents/resumes")
      .attach("file", file, {
        filename: "resume.docx",
        contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      })
      .expect(201);

    expect(upload.body.data.resume).toMatchObject({
      version: 1,
      status: "review_required",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(upload.body.data.resume.extractedText).toContain("secure Node.js APIs");
    expect(upload.body.data.resume.storageKey).toBeUndefined();

    const resumeId = upload.body.data.resume._id;
    const confirmed = await agent.post(`/api/v1/documents/resumes/${resumeId}/confirm`).expect(200);
    expect(confirmed.body.data.resume.status).toBe("confirmed");

    const download = await agent.get(`/api/v1/documents/resumes/${resumeId}/download`).expect(200);
    expect(download.headers["content-disposition"]).toContain("resume.docx");
    expect(download.headers["cache-control"]).toBe("private, no-store");
  });

  it("does not trust a filename or declared MIME type", async () => {
    const agent = await registeredAgent();
    const response = await agent
      .post("/api/v1/documents/resumes")
      .attach("file", Buffer.from("This is not a PDF"), { filename: "resume.pdf", contentType: "application/pdf" })
      .expect(415);
    expect(response.body.error).toBe("UNSUPPORTED_DOCUMENT");
    expect(await Resume.countDocuments()).toBe(0);
  });

  it("deletes MongoDB GridFS bytes with the owned document", async () => {
    const agent = await registeredAgent();
    const file = await docxBuffer("A private resume whose GridFS bytes must be deleted with its record.");
    const upload = await agent
      .post("/api/v1/documents/resumes")
      .attach("file", file, {
        filename: "delete-me.docx",
        contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      })
      .expect(201);

    expect(await mongoose.connection.db.collection("testPrivateUploads.files").countDocuments()).toBe(1);
    await agent.delete(`/api/v1/documents/resumes/${upload.body.data.resume._id}`).expect(200);
    expect(await mongoose.connection.db.collection("testPrivateUploads.files").countDocuments()).toBe(0);
    expect(await mongoose.connection.db.collection("testPrivateUploads.chunks").countDocuments()).toBe(0);
  });

  it("keeps downloads owner-only", async () => {
    const owner = await registeredAgent("document-owner@example.com");
    const other = await registeredAgent("document-other@example.com");
    const file = await docxBuffer("A sufficiently detailed owner resume for authorization testing.");
    const upload = await owner
      .post("/api/v1/documents/resumes")
      .attach("file", file, { filename: "private.docx", contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })
      .expect(201);
    await other.get(`/api/v1/documents/resumes/${upload.body.data.resume._id}/download`).expect(404);
  });

  it("stores certificate metadata as owner-supplied and private by default", async () => {
    const agent = await registeredAgent();
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("test-image-content"),
    ]);
    const upload = await agent
      .post("/api/v1/documents/certificates")
      .field("title", "Cloud Fundamentals")
      .field("issuer", "Example Institute")
      .field("issueDate", "2026-01-15")
      .field("expiryDate", "")
      .field("credentialUrl", "https://example.com/credential/123")
      .attach("file", png, { filename: "certificate.png", contentType: "image/png" })
      .expect(201);

    expect(upload.body.data.certificate).toMatchObject({
      title: "Cloud Fundamentals",
      publicSelected: false,
      status: "review_required",
      verification: { state: "owner_supplied" },
    });
    expect(upload.body.data.certificate.storageKey).toBeUndefined();
  });
});
