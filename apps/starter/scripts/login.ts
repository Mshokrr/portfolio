// Saves the setup key for the Nohead CLI (`nohead login`), read from
// .env.setup, so the CLI works without exporting anything:
//
//   npm run login
//
// `npm run nohead` and `npm run seed` read .env.setup on their own; this is
// for running the CLI some other way (npx nohead …).
import { spawnSync } from "node:child_process"
import { join } from "node:path"

const key = process.env.NOHEAD_API_KEY
if (!key) {
  console.error("No NOHEAD_API_KEY: put the setup key in apps/starter/.env.setup (see .env.setup.example).")
  process.exit(1)
}
const cli = join(import.meta.dirname, "..", "node_modules", "nohead", "nohead.js")
// A key piped in is checked and saved as it is.
const { status } = spawnSync(process.execPath, [cli, "login", ...process.argv.slice(2)], {
  input: `${key}\n`,
  stdio: ["pipe", "inherit", "inherit"],
})
process.exit(status ?? 1)
