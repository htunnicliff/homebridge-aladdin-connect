import { spawn } from "node:child_process";
import { resolve } from "node:path";
import ts from "typescript";

const root = resolve(import.meta.dirname, "..");
const compiler = ts.createWatchCompilerHost(
  resolve(root, "tsconfig.json"),
  { noEmitOnError: true, preserveWatchOutput: true },
  ts.sys,
);

// The initial compile runs synchronously. Start Node afterward so the first
// emit doesn't trigger a redundant restart.
const watcher = ts.createWatchProgram(compiler);
const homebridge = spawn(
  process.execPath,
  [
    "--watch",
    "--watch-preserve-output",
    "--inspect",
    "--trace-warnings",
    resolve(root, "node_modules/homebridge/bin/homebridge.js"),
    "--insecure",
    "--debug",
    "--user-storage-path",
    resolve(root, "config"),
  ],
  { cwd: root, stdio: "inherit" },
);
homebridge.once("exit", (code) => {
  watcher.close();
  process.exitCode = code ?? 0;
});

process.once("SIGINT", () => homebridge.kill());
process.once("SIGTERM", () => homebridge.kill());
