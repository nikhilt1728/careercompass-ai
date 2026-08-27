import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const ignored = new Set([".git", "node_modules", "dist", ".data", "coverage"]);
const allowedExtensions = new Set([".js", ".jsx", ".json", ".md", ".yml", ".yaml", ".example", ""]);
const detectors = [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/, /\bAIza[0-9A-Za-z_-]{35}\b/, /\bgh[opusr]_[A-Za-z0-9]{30,}\b/, /AKIA[0-9A-Z]{16}/];

async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name) || entry.name === ".env") continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(target));
    else if (allowedExtensions.has(path.extname(entry.name)) || entry.name.endsWith(".env.example")) files.push(target);
  }
  return files;
}

const findings = [];
for (const file of await walk(root)) {
  const content = await readFile(file, "utf8");
  if (detectors.some((detector) => detector.test(content))) findings.push(path.relative(root, file));
}
if (findings.length) {
  console.error(`Potential committed secret detected in: ${findings.join(", ")}`);
  process.exit(1);
}
console.info("No high-confidence committed secret patterns detected.");
