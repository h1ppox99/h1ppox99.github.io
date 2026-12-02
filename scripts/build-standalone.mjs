#!/usr/bin/env node
// Builds ONE published note as a standalone page with the site's look, for hosting
// it somewhere (e.g. a folder of a GitHub Pages repo) before the whole site is public.
//
//   npm run standalone -- "<note path in the vault>" <output dir> <public base URL>
//
// Example:
//   npm run standalone -- "Efforts/Projects/Black-box two-stage optimization/Blog post.md" \
//     ../Projects-reports/black-box-two-stage-optimization \
//     h1ppox99.github.io/Projects-reports/black-box-two-stage-optimization
//
// The note becomes the page's index (its `permalink` is dropped), its embedded images are
// copied along, and quartz.ts switches to standalone mode (no homepage lists, the site
// title links to the GitHub profile). Nothing in content/ or the vault is modified.

import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { execFileSync } from "node:child_process"

const [note, outDir, baseUrl] = process.argv.slice(2)
if (!note || !outDir || !baseUrl) {
  console.error('usage: npm run standalone -- "<note in vault>" <output dir> <base URL without https://>')
  process.exit(1)
}

const VAULT =
  process.env.VAULT ?? path.join(process.env.HOME, "Documents/Obsidian/Obsidian Vault")
const src = path.join(VAULT, note)
const text = fs.readFileSync(src, "utf8")

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "quartz-standalone-"))
const content = path.join(tmp, "content")
fs.mkdirSync(content)

// the note, as the index page
const body = text.replace(/^(---\r?\n[\s\S]*?)^permalink:.*\r?\n/m, "$1")
fs.writeFileSync(path.join(content, "index.md"), body)

// the images it embeds, at the same vault-relative paths
for (const m of text.matchAll(/!\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g)) {
  const ref = m[1].trim()
  if (ref.endsWith(".md")) continue
  const from = path.join(VAULT, ref)
  if (!fs.existsSync(from)) {
    console.warn(`! missing embed: ${ref}`)
    continue
  }
  const to = path.join(content, ref)
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.copyFileSync(from, to)
}

const out = path.resolve(outDir)
fs.rmSync(out, { recursive: true, force: true })
execFileSync("npx", ["quartz", "build", "-d", content, "-o", out], {
  stdio: "inherit",
  env: { ...process.env, STANDALONE_BASEURL: baseUrl },
})
fs.rmSync(tmp, { recursive: true, force: true })
// A CNAME only means something at the root of a Pages site; in a subfolder it's noise.
fs.rmSync(path.join(out, "CNAME"), { force: true })
console.log(`\nStandalone page written to ${out}`)
