// Copies the plugin files listed in package.json into the local Rune Desktop
// plugins folder so changes can be tested without manually copying files.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const toml = readFileSync(join(root, "plugin.toml"), "utf8")
const id = toml.match(/^id\s*=\s*"([^"]+)"/m)?.[1]
if (!id) throw new Error("Could not find plugin id in plugin.toml")

function defaultPluginsDir() {
  if (process.env.RUNE_PLUGIN_DIR) return process.env.RUNE_PLUGIN_DIR
  if (process.platform === "win32") {
    return join(process.env.APPDATA || join(homedir(), "AppData", "Roaming"), "rune-opencode.stable", "plugins")
  }
  if (process.platform === "darwin") {
    return join(homedir(), "Library", "Application Support", "rune-opencode.stable", "plugins")
  }
  return join(process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"), "rune-opencode.stable", "plugins")
}

const target = join(defaultPluginsDir(), id)
mkdirSync(target, { recursive: true })

for (const entry of pkg.files || []) {
  const source = join(root, entry)
  if (!existsSync(source)) throw new Error(`Missing packaged file: ${entry}`)
  const destination = join(target, entry)
  if (existsSync(source) && !source.endsWith(".js") && !source.endsWith(".toml") && !source.endsWith(".json")) {
    rmSync(destination, { recursive: true, force: true })
    cpSync(source, destination, { recursive: true })
  } else {
    mkdirSync(dirname(destination), { recursive: true })
    copyFileSync(source, destination)
  }
}

console.log(`Synced ${id} v${pkg.version} to ${target}`)
