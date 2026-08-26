import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { Certificate } from "../models/Certificate.js";
import { Resume } from "../models/Resume.js";
import { ApiError } from "../utils/ApiError.js";
import { detectDocumentType, extractDocumentText } from "./documentParser.js";
import { privateStorage } from "./privateStorage.js";

function requireFile(file) {
  if (!file?.buffer?.length) throw new ApiError(400, "FILE_REQUIRED", "Choose a file to upload.");
}

function safeName(name) {
  return path.basename(String(name)).replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 255) || "document";
}

function hash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function keyFor(userId, kind, mimeType) {
  const extension = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "image/png": "png",
    "image/jpeg": "jpg",
  }[mimeType];
  return `${userId}/${kind}/${randomUUID()}.${extension}`;
}

async function owned(model, userId, documentId, includeStorage = false) {
  let query = model.findOne({ _id: documentId, user: userId });
  if (includeStorage) query = query.select("+storageKey");
  const document = await query;
  if (!document) throw new ApiError(404, "DOCUMENT_NOT_FOUND", "Document was not found.");
  return document;
}

export const documentService = {
  async uploadResume(userId, file) {
    requireFile(file);
    const mimeType = detectDocumentType(file, "resume");
    const extraction = await extractDocumentText(file, mimeType);
    const storageKey = keyFor(userId, "resumes", mimeType);
    await privateStorage.put(storageKey, file.buffer, mimeType);
    try {
      const latest = await Resume.findOne({ user: userId }).sort({ version: -1 }).select("version");
      return await Resume.create({
        user: userId,
        originalName: safeName(file.originalname),
        storageKey,
        mimeType,
        size: file.size,
        sha256: hash(file.buffer),
        version: (latest?.version ?? 0) + 1,
        status: extraction.text.length >= 30 ? "review_required" : "insufficient_text",
        extractedText: extraction.text,
        extraction,
      });
    } catch (error) {
      await privateStorage.delete(storageKey);
      throw error;
    }
  },

  listResumes(userId) {
    return Resume.find({ user: userId }).sort({ version: -1 });
  },

  getResume(userId, resumeId) {
    return owned(Resume, userId, resumeId);
  },

  async reviewResume(userId, resumeId, changes) {
    const resume = await owned(Resume, userId, resumeId);
    resume.extractedText = changes.extractedText;
    resume.ownerNotes = changes.ownerNotes;
    resume.status = changes.extractedText.trim().length >= 30 ? "review_required" : "insufficient_text";
    resume.confirmedAt = null;
    await resume.save();
    return resume;
  },

  async confirmResume(userId, resumeId) {
    const resume = await owned(Resume, userId, resumeId);
    if (resume.extractedText.trim().length < 30) {
      throw new ApiError(409, "INSUFFICIENT_DOCUMENT_TEXT", "Review and add enough resume text before confirming.");
    }
    resume.status = "confirmed";
    resume.confirmedAt = new Date();
    await resume.save();
    return resume;
  },

  async uploadCertificate(userId, file, metadata) {
    requireFile(file);
    const mimeType = detectDocumentType(file, "certificate");
    const extraction = await extractDocumentText(file, mimeType);
    const storageKey = keyFor(userId, "certificates", mimeType);
    await privateStorage.put(storageKey, file.buffer, mimeType);
    try {
      return await Certificate.create({
        user: userId,
        ...metadata,
        issueDate: metadata.issueDate || null,
        expiryDate: metadata.expiryDate || null,
        originalName: safeName(file.originalname),
        storageKey,
        mimeType,
        size: file.size,
        sha256: hash(file.buffer),
        extractedText: extraction.text.slice(0, 100_000),
      });
    } catch (error) {
      await privateStorage.delete(storageKey);
      throw error;
    }
  },

  listCertificates(userId) {
    return Certificate.find({ user: userId }).sort({ createdAt: -1 });
  },

  async updateCertificate(userId, certificateId, changes) {
    const certificate = await owned(Certificate, userId, certificateId);
    Object.assign(certificate, changes, {
      issueDate: changes.issueDate || null,
      expiryDate: changes.expiryDate || null,
    });
    if (changes.confirmed === true) {
      certificate.status = "confirmed";
      certificate.confirmedAt = new Date();
    }
    await certificate.save();
    return certificate;
  },

  async download(userId, kind, documentId) {
    const model = kind === "resume" ? Resume : Certificate;
    const document = await owned(model, userId, documentId, true);
    return { document, buffer: await privateStorage.get(document.storageKey) };
  },

  async remove(userId, kind, documentId) {
    const model = kind === "resume" ? Resume : Certificate;
    const document = await owned(model, userId, documentId, true);
    await privateStorage.delete(document.storageKey);
    await document.deleteOne();
  },
};
