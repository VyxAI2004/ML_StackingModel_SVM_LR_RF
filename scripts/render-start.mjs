import { spawn } from "node:child_process"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const nextBin = require.resolve("next/dist/bin/next")
const port = process.env.PORT || "3000"
const host = "0.0.0.0"

const child = spawn(process.execPath, [nextBin, "start", "-H", host, "-p", port], {
  stdio: "inherit",
  env: process.env,
})

const shutdown = (signal) => {
  if (!child.killed) {
    child.kill(signal)
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"))
process.on("SIGINT", () => shutdown("SIGINT"))

child.on("exit", (code, signal) => {
  process.exit(code ?? (signal ? 1 : 0))
})
