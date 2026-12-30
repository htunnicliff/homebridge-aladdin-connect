import { spawn, spawnSync } from "node:child_process";
import { watch } from "node:fs";

function startHomebridge() {
  return spawn(
    process.execPath,
    [
      "--inspect",
      "--trace-warnings",
      "./node_modules/.bin/homebridge",
      "-I",
      "-D",
      "--user-storage-path",
      "./config",
    ],
    { stdio: "inherit" },
  );
}

// npm run watch builds and links the plugin before starting this script.
let homebridge = startHomebridge();
let timer;
const watcher = watch("src", { recursive: true }, (_, file) => {
  if (file && !file.endsWith(".ts")) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    const build = spawnSync(
      process.execPath,
      ["node_modules/typescript/bin/tsc", "--noEmitOnError"],
      {
        stdio: "inherit",
      },
    );
    if (build.status !== 0) return;
    if (homebridge.exitCode !== null || homebridge.signalCode !== null) {
      restart();
    } else if (!homebridge.killed) {
      homebridge.once("exit", restart);
      homebridge.kill();
    }
  }, 150);
});

function restart() {
  homebridge = startHomebridge();
}

function stop() {
  watcher.close();
  clearTimeout(timer);
  homebridge.off("exit", restart);
  homebridge.kill();
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
