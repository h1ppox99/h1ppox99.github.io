#!/usr/bin/env node
// Copies notes marked `publish: true` (and the attachments they embed) from the
// Obsidian vault into content/. Nothing else from the vault ever enters this repo.
//
//   npm run sync               # uses the default vault path below
//   VAULT=/path/to/vault npm run sync
//
// content/index.md is the homepage and belongs to this repo; the script never touches it.
// Files the script copied before but that are no longer published get removed.

import fs from "node:fs"
import path from "node:path"

const VAULT =
  process.env.VAULT ?? path.join(process.env.HOME, "Documents/Obsidian/Obsidian Vault")
const CONTENT = path.resolve(import.meta.dirname, "../content")
const MANIFEST = path.join(CONTENT, ".synced.json")
const SKIP_DIRS = new Set([".obsidian", ".trash", ".git", "node_modules"])
const PROTECTED = new Set(["index.md"])

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

function isPublished(text) {
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  return !!fm && /^publish:\s*["']?true["']?\s*$/m.test(fm[1])
}

function embeddedFiles(text) {
  const names = new Set()
  for (const m of text.matchAll(/!\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g)) names.add(m[1].trim())
  for (const m of text.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    if (!/^[a-z]+:/i.test(m[1])) names.add(decodeURIComponent(m[1]))
  }
  return names
}

const allFiles = walk(VAULT)
const byName = new Map()
for (const f of allFiles) {
  const base = path.basename(f)
  if (!byName.has(base)) byName.set(base, [])
  byName.get(base).push(f)
}

const toCopy = new Map() // vault path -> path relative to content/
const missing = []

for (const file of allFiles.filter((f) => f.endsWith(".md"))) {
  const text = fs.readFileSync(file, "utf8")
  if (!isPublished(text)) continue
  const rel = path.relative(VAULT, file)
  if (PROTECTED.has(rel)) {
    console.warn(`! skipped ${rel}: content/${rel} is owned by the site repo`)
    continue
  }
  toCopy.set(file, rel)

  for (const ref of embeddedFiles(text)) {
    if (ref.endsWith(".md") || !path.extname(ref)) continue // embedded notes must be published themselves
    const direct = path.join(VAULT, ref)
    const match = fs.existsSync(direct) ? direct : byName.get(path.basename(ref))?.[0]
    if (match) toCopy.set(match, path.relative(VAULT, match))
    else missing.push(`${rel} -> ${ref}`)
  }
}

const previous = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : []
const next = [...toCopy.values()].sort()

for (const rel of previous) {
  if (next.includes(rel)) continue
  const target = path.join(CONTENT, rel)
  if (fs.existsSync(target)) fs.rmSync(target)
  console.log(`- removed ${rel}`)
}

let notes = 0
for (const [src, rel] of toCopy) {
  const dest = path.join(CONTENT, rel)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  if (rel.endsWith(".md")) {
    // The Obsidian table-of-contents plugin block would render as an empty code block;
    // the site draws its own table of contents.
    const text = fs.readFileSync(src, "utf8").replace(/^```table-of-contents[ \t]*\r?\n```[ \t]*\r?\n?/gm, "")
    fs.writeFileSync(dest, text)
    notes++
  } else fs.copyFileSync(src, dest)
}

// Clean up folders left empty by removals.
function pruneEmpty(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) pruneEmpty(path.join(dir, e.name))
  }
  if (dir !== CONTENT && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir)
}
pruneEmpty(CONTENT)

fs.writeFileSync(MANIFEST, JSON.stringify(next, null, 2) + "\n")
console.log(`✓ synced ${notes} note(s) and ${next.length - notes} attachment(s) from the vault`)
for (const m of missing) console.warn(`! missing attachment: ${m}`)
