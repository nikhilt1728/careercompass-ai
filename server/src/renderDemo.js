import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const programs = [
  { name: "api", path: fileURLToPath(new URL("./server.js", import.meta.url)) },
  { name: "worker", path: fileURLToPath(new URL("../../worker/src/worker.js", import.meta.url)) },
];

const children = programs.map(({ name, path }) => {
  const child = spawn(process.execPath, [path], {
    env: process.env,
    stdio: "inherit",
  });
  child.serviceName = name;
  return child;
});

let shuttingDown = false;

function waitForExit(child) {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise((resolve) => child.once("exit", resolve));
}

async function shutdown(signal, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`CareerCompass combined demo service received ${signal}.`);
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
  }
  const forceTimer = setTimeout(() => {
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    }
  }, 25_000);
  forceTimer.unref();
  await Promise.all(children.map(waitForExit));
  clearTimeout(forceTimer);
  process.exit(exitCode);
}

for (const child of children) {
  child.on("error", (error) => {
    console.error(`CareerCompass ${child.serviceName} process failed to start.`, error.message);
    shutdown("CHILD_START_FAILURE", 1);
  });
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    console.error(`CareerCompass ${child.serviceName} process exited unexpectedly.`, { code, signal });
    shutdown("CHILD_EXIT", code || 1);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
