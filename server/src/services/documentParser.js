import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { ApiError } from "../utils/ApiError.js";

function startsWith(buffer, signature) {
  return buffer.subarray(0, signature.length).equals(Buffer.from(signature));
}

export function detectDocumentType(file, kind) {
  const pdf = startsWith(file.buffer, "%PDF-");
  const docx = file.buffer[0] === 0x50 && file.buffer[1] === 0x4b;
  const png = file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const jpeg = file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  if (kind === "resume") {
    if (pdf) return "application/pdf";
    if (docx) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  } else {
    if (pdf) return "application/pdf";
    if (png) return "image/png";
    if (jpeg) return "image/jpeg";
  }
  throw new ApiError(415, "UNSUPPORTED_DOCUMENT", kind === "resume"
    ? "Resume must be a genuine PDF or DOCX file."
    : "Certificate must be a genuine PDF, PNG, or JPEG file.");
}

function normalizeText(text) {
  return String(text ?? "")
    .split("\u0000")
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim()
    .slice(0, 200_000);
}

export async function extractDocumentText(file, mimeType) {
  if (mimeType === "application/pdf") {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      return { text: normalizeText(result.text), method: "pdf_parse", warnings: [] };
    } catch {
      throw new ApiError(422, "DOCUMENT_PARSE_FAILED", "The PDF could not be read. It may be damaged or encrypted.");
    } finally {
      await parser.destroy();
    }
  }
  if (mimeType.includes("wordprocessingml")) {
    try {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      return {
        text: normalizeText(result.value),
        method: "docx_mammoth",
        warnings: result.messages.map((message) => message.message).slice(0, 10),
      };
    } catch {
      throw new ApiError(422, "DOCUMENT_PARSE_FAILED", "The DOCX file could not be read.");
    }
  }
  return { text: "", method: "pdf_parse", warnings: ["Image certificates are not OCR-processed."] };
}
