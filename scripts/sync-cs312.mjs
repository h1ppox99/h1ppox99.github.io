#!/usr/bin/env node
// Builds the CS 312 section (content/cs312/) from the vault's campaign notes.
// The vault is only read, never written: notes are selected by cs312/config.json
// (assignment + state), not by `publish: true`, and every cleanup below happens on the copy.
//
//   npm run sync          # runs this after sync-vault.mjs
//   VAULT=/path/to/vault node scripts/sync-cs312.mjs
//
// content/cs312/ is generated: notes and index.md are rewritten on every run and
// plots no longer used are deleted. Edit cs312/intro.md and cs312/config.json instead.

import fs from "node:fs"
import path from "node:path"
import YAML from "yaml"
import sharp from "sharp"

const ROOT = path.resolve(import.meta.dirname, "..")
const VAULT =
  process.env.VAULT ?? path.join(process.env.HOME, "Documents/Obsidian/Obsidian Vault")
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "cs312/config.json"), "utf8"))
const INTRO = fs.readFileSync(path.join(ROOT, "cs312/intro.md"), "utf8").trim()
const OUT = path.join(ROOT, "content/cs312")
const PLOTS = path.join(OUT, "plots")
const SRC = path.join(VAULT, CFG.source)
const MAX_WIDTH = 1600 // px; plots are shown at most ~750px wide, so this covers 2x screens

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

// ── Read every campaign note ────────────────────────────────────────────────

function splitFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return [{}, text]
  return [YAML.parse(m[1]) ?? {}, text.slice(m[0].length)]
}

const campaigns = fs
  .readdirSync(SRC)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const name = f.slice(0, -3)
    const [fm, body] = splitFrontmatter(fs.readFileSync(path.join(SRC, f), "utf8"))
    return { name, slug: slugify(name), fm, body }
  })
  .filter((c) => c.fm.course === "CS 312" && c.fm.campaign)

// `include` / `exclude` (note names) override the assignment + state rule for single notes.
const isSelected = (c) =>
  !(CFG.exclude ?? []).includes(c.name) &&
  ((CFG.include ?? []).includes(c.name) ||
    (CFG.assignments.includes(Number(c.fm.assignment)) && CFG.states.includes(c.fm.state)))
const selected = campaigns.filter(isSelected)
for (const n of [...(CFG.include ?? []), ...(CFG.exclude ?? [])])
  if (!campaigns.some((c) => c.name === n)) console.warn(`! cs312: no campaign note named "${n}" (config include/exclude)`)
const bySlugName = new Map(selected.map((c) => [c.name, c]))

// Attachments are looked up by file name anywhere in the vault, like Obsidian does.
const attachments = new Map()
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue
    const full = path.join(dir, e.name)
    if (e.isDirectory()) walk(full)
    else if (!e.name.endsWith(".md") && !attachments.has(e.name)) attachments.set(e.name, full)
  }
})(VAULT)

// ── Transform one note's body ───────────────────────────────────────────────

const plotsWanted = new Map() // output file name -> vault path
const missing = []

function plotName(ref) {
  const base = path.basename(ref)
  const ext = path.extname(base).toLowerCase()
  const stem = slugify(base.slice(0, -ext.length))
  return [".png", ".jpg", ".jpeg", ".gif"].includes(ext) ? `${stem}.webp` : `${stem}${ext}`
}

function embedPlot(ref, note) {
  const src = attachments.get(path.basename(ref))
  if (!src) {
    missing.push(`${note} -> ${ref}`)
    return ""
  }
  const out = plotName(ref)
  plotsWanted.set(out, src)
  return `![[cs312/plots/${out}]]`
}

// Inside tables Obsidian writes the alias pipe as "\|"; the optional (\\?) catches it.
const WIKILINK = /(!?)\[\[([^\]|#\\]+)(#[^\]|\\]*)?(?:(\\?)\|([^\]]*))?\]\]/g

function rewriteLinks(line, note) {
  return line.replace(WIKILINK, (_, bang, target, heading = "", esc = "", label) => {
    target = target.trim()
    if (bang) {
      if (target.endsWith(".md") || !path.extname(target)) return "" // embedded notes: dropped
      return embedPlot(target, note) // image size hints (|700) are dropped: CSS sizes plots
    }
    const linked = bySlugName.get(target)
    const text = label ?? target
    if (!linked) return text // not on the site: keep the words, drop the link
    return `[[cs312/${linked.slug}${heading}${esc}|${text}]]`
  })
}

const isHeading = (l) => /^#{1,6} /.test(l)
const headingLevel = (l) => l.match(/^(#+)/)[1].length
const isBlank = (l) => /^\s*$/.test(l)
const isBareLabel = (l) => /^\s*\*\*[^*]+\*\*\s*:?\s*$/.test(l) // "**Expected result:**"
const isEmptyQuote = (l) => /^\s*>\s*$/.test(l)

function nextContent(lines, i) {
  let j = i + 1
  while (j < lines.length && isBlank(lines[j])) j++
  return j
}

function transform(c) {
  const takeaways = []
  let lines = c.body.split(/\r?\n/)
  let inFence = false
  const out = []

  for (let line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence
    if (inFence) {
      out.push(line)
      continue
    }
    line = line.replace(/(^|\s)#(?:TODO|claude-draft)[\w-]*/g, "$1") // private reminders and draft markers
    line = line.replace(/^(#{1,6}) +#{1,6} +/, "$1 ") // "#### ### Jitter"
    if (isHeading(line) && headingLevel(line) < 6) line = "#" + line // the page title is the h1
    line = rewriteLinks(line, c.name)

    const t = line.match(/^\s*- \[2\]\s*(.*?)\s*$/)
    if (t) {
      takeaways.push(t[1])
      out.push("", "> [!takeaway]", `> ${t[1]}`, "")
      continue
    }
    out.push(line)
  }
  lines = out

  // Remove what the template leaves behind when a section was never filled in.
  let changed = true
  while (changed) {
    changed = false
    const keep = []
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]
      const j = nextContent(lines, i)
      const next = lines[j]
      // empty heading: nothing before the next heading of the same or a higher level
      if (isHeading(l) && (next === undefined || (isHeading(next) && headingLevel(next) <= headingLevel(l)))) {
        changed = true
        continue
      }
      // "Related experiments:" / "**Reasoning:**" with nothing under it
      const emptyAfter = next === undefined || isHeading(next) || isBareLabel(next) || /^\s*Related experiments:/.test(next)
      const related = /^\s*Related experiments:\s*$/.test(l)
      if ((isBareLabel(l) && emptyAfter) || (related && (emptyAfter || /^\s*>/.test(next)))) {
        changed = true
        continue
      }
      // callout with a title and nothing else: "> [!abstract] Experiment design" + "> "
      if (/^\s*> \[![^\]]+\]/.test(l)) {
        let k = i + 1
        while (k < lines.length && isEmptyQuote(lines[k])) k++
        if (k >= lines.length || !/^\s*>/.test(lines[k])) {
          i = k - 1
          changed = true
          continue
        }
      }
      keep.push(l)
    }
    lines = keep
  }

  lines = foldPredictions(lines)
  const body = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n"
  return { body, takeaways }
}

// Predictions were written before the runs and are often wrong: on the site they sit in a
// folded "prediction" callout so a reader skimming the page sees the results first.
// Two vault formats: a "Predictions" heading (its whole section), and a bold label
// ("**Expected result:**" / "**Reasoning:**" in assignment 1, "**Predictions**:" later),
// up to the next other label or heading.
const PREDICTION_TITLE = "> [!prediction]- Prediction (written before the runs)"
const isPredictionHeading = (l) => /^#{1,6} +Predictions?\s*$/i.test(l)
const isPredictionLabel = (l) => /^\s*\*\*(Expected results?|Reasoning|Predictions?)\s*:?\*\*/i.test(l)

function quote(block) {
  while (block.length && isBlank(block.at(-1))) block.pop()
  return [PREDICTION_TITLE, ...block.map((l) => (isBlank(l) ? ">" : `> ${l}`)), ""]
}

function foldPredictions(lines) {
  const out = []
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (isPredictionHeading(l)) {
      const level = headingLevel(l)
      const block = []
      let j = i + 1
      while (j < lines.length && !(isHeading(lines[j]) && headingLevel(lines[j]) <= level)) block.push(lines[j++])
      while (block.length && isBlank(block[0])) block.shift()
      if (block.length) out.push(...quote(block))
      i = j - 1
      continue
    }
    if (isPredictionLabel(l)) {
      const block = [l]
      let j = i + 1
      // stop at a heading, a callout, or a bold label that is not a prediction label
      while (
        j < lines.length &&
        !isHeading(lines[j]) &&
        !/^\s*> \[!/.test(lines[j]) &&
        !(isBareLabelStart(lines[j]) && !isPredictionLabel(lines[j]))
      )
        block.push(lines[j++])
      // a bare "**Predictions**:" line repeats the callout title
      if (/^\s*\*\*Predictions?\s*:?\*\*\s*:?\s*$/i.test(block[0])) block.shift()
      while (block.length && isBlank(block[0])) block.shift()
      out.push(...quote(block))
      i = j - 1
      continue
    }
    out.push(l)
  }
  return out
}
const isBareLabelStart = (l) => /^\s*\*\*[^*]+\*\*\s*:/.test(l) || /^\s*\*\*[^*]+:\*\*/.test(l)

// The lines (bullets) of the note's [!question] callout, as plain text.
function questionsOf(body) {
  const m = body.match(/> \[!question\][^\n]*\n((?:>.*\n?)+)/)
  if (!m) return []
  return m[1]
    .split("\n")
    .map((l) => l.replace(/^>\s?/, "").replace(/^\s*[-*]\s+/, "").trim())
    .filter(Boolean)
}

// A card shows one question, one takeaway and one plot. By default: the first question
// bullet, the first takeaway and the first plot. `cards` in config.json overrides any of
// them per campaign: a number picks the n-th one (1-based), a string is used as is.
function pick(list, choice) {
  if (typeof choice === "string") return choice
  if (typeof choice === "number") {
    if (!list[choice - 1]) console.warn(`! cs312: card pick ${choice} out of range (${list.length} available)`)
    return list[choice - 1] ?? list[0] ?? ""
  }
  return list[0] ?? ""
}

function firstPlot(body) {
  const m = body.match(/!\[\[([^\]|#]+\.(?:png|jpe?g|gif|webp))(?=[\]|#\\])/i)
  return m?.[1]
}

// ── Write the notes ─────────────────────────────────────────────────────────

fs.mkdirSync(PLOTS, { recursive: true })
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".md")) fs.rmSync(path.join(OUT, f))

// Older notes (assignment 1) have no "- [2]" lines: their conclusions sit in a
// "> [!done] Conclusion" callout. Use the bullets of the last one as takeaways.
function conclusionsOf(body) {
  const blocks = body.split(/\n(?=> \[!done\])/).slice(1)
  if (!blocks.length) return []
  const last = blocks.at(-1).split("\n")
  const out = []
  for (const l of last.slice(1)) {
    if (!l.startsWith(">")) break
    const m = l.match(/^>\s*[-*]\s+(.*\S)/)
    if (m) out.push(m[1])
  }
  return out
}

const cards = []
for (const c of selected) {
  const t = transform(c)
  const body = t.body
  const takeaways = t.takeaways.length ? t.takeaways : conclusionsOf(body)
  const card = CFG.cards?.[c.name] ?? {}
  const question = pick(questionsOf(c.body), card.question)
  const takeaway = pick(takeaways, card.takeaway)
  const fm = {
    title: c.name,
    publish: true,
    date: c.fm.started instanceof Date ? c.fm.started.toISOString().slice(0, 10) : c.fm.started,
    description: question.replace(/\$/g, ""),
    assignment: c.fm.assignment,
    state: c.fm.state,
  }
  fs.writeFileSync(path.join(OUT, `${c.slug}.md`), `---\n${YAML.stringify(fm)}---\n\n${body}`)

  const heroRef = card.plot ?? CFG.hero?.[c.name] ?? firstPlot(c.body)
  const hero = heroRef ? embedPlot(heroRef, c.name) : ""
  cards.push({ c, question, takeaway, hero })
}

// ── The hub page ────────────────────────────────────────────────────────────

const lines = []
const total = campaigns.length
const countOf = (num) => campaigns.filter((c) => Number(c.fm.assignment) === Number(num)).length
const hasCards = (num) => cards.some((x) => Number(x.c.fm.assignment) === Number(num))
const sectionTitle = (num, title) => `${num} · ${title}`
// Same rule as the heading ids Quartz generates (github-slugger), so the topic list can link to them.
const anchor = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-")

// Each assignment has its own color (cs312-a1 … cs312-a7 in quartz/styles/cs312.scss).
const topics = [
  '<ul class="cs312-topics">',
  ...Object.entries(CFG.assignmentTitles).map(([num, title]) => {
    const text = hasCards(num) ? `<a href="#${anchor(sectionTitle(num, title))}">${title}</a>` : title
    return `<li class="cs312-a${num}"><span class="cs312-num">${num}</span>${text}</li>`
  }),
  "</ul>",
].join("\n")
lines.push(
  "---",
  YAML.stringify({
    title: "Deep Learning Alchemy",
    publish: true,
    kind: "notes",
    subtitle: "CS 312 · experiment notes",
    description: "Lab notebooks from Stanford's CS 312: one question per campaign, the sweeps that answer it, and what I took away.",
    cssclasses: ["cs312-hub"],
  }).trim(),
  "---",
  "",
  INTRO.replace("{{topics}}", topics),
  "",
  `<p class="cs312-stats"><span><b>${CFG.runs.toLocaleString("en-US")}</b> runs</span><span><b>${total}</b> campaigns</span><span><b>${selected.length}</b> published so far</span></p>`,
  "",
)

for (const [num, title] of Object.entries(CFG.assignmentTitles)) {
  const here = cards.filter((x) => Number(x.c.fm.assignment) === Number(num))
  const count = countOf(num)
  if (!here.length) continue
  lines.push(`## ${sectionTitle(num, title)}`, "")
  if (CFG.sectionIntros?.[num]) lines.push(`<p class="cs312-section-intro">${CFG.sectionIntros[num]}</p>`, "")
  lines.push(`<div class="cs312-grid cs312-a${num}">`, "")
  for (const { c, question, takeaway, hero } of here.sort((a, b) => String(a.c.fm.started).localeCompare(String(b.c.fm.started)))) {
    lines.push(`> [!campaign] [[cs312/${c.slug}|${c.name}]]`)
    if (hero) lines.push(`> ${hero}`, ">")
    if (question) lines.push(`> *${question}*`, ">")
    if (takeaway) lines.push(`> **Takeaway.** ${takeaway}`)
    lines.push("")
  }
  lines.push("</div>", "")
  if (count > here.length) lines.push(`<p class="cs312-more">${count - here.length} more campaign(s) from this assignment still remain to be published.</p>`, "")
}

const upcoming = Object.entries(CFG.assignmentTitles).filter(([num]) => !hasCards(num))
if (upcoming.length) {
  lines.push("## Coming next", "", '<ul class="cs312-upcoming">')
  for (const [num, title] of upcoming) {
    lines.push(`<li class="cs312-a${num}"><span><span class="cs312-num">${num}</span> ${title}</span><span>${countOf(num)} campaigns</span></li>`)
  }
  lines.push("</ul>", "")
}

fs.writeFileSync(path.join(OUT, "index.md"), lines.join("\n"))

// ── Plots: convert PNG/JPEG to WebP, copy the rest, delete unused ones ──────

// Plots saved with an opaque white background (older report figures, screenshots) would
// sit as white boxes on the paper color: near-white pixels become transparent, with a soft
// ramp so anti-aliased edges stay smooth. Only when the corners are opaque white, so the
// clean transparent plots are left alone.
const WHITE_FULL = 250 // min channel at or above this → fully transparent
const WHITE_RAMP = 228 // between this and WHITE_FULL → partly transparent
const whitened = []
const GIF_WIDTH = 640
async function toWebp(src, dest) {
  if (src.toLowerCase().endsWith(".gif")) {
    // GIF renders are 2–10 MB each: animated WebP at display size is ~10× smaller
    await sharp(src, { animated: true }).resize({ width: GIF_WIDTH, withoutEnlargement: true }).webp({ quality: 70, effort: 5 }).toFile(dest)
    return
  }
  const resized = await sharp(src).resize({ width: MAX_WIDTH, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { data, info } = resized
  const { width: W, height: H } = info
  const at = (x, y) => (y * W + x) * 4
  const isWhite = (i) => data[i + 3] > 250 && Math.min(data[i], data[i + 1], data[i + 2]) > 240
  const corners = [at(1, 1), at(W - 2, 1), at(1, H - 2), at(W - 2, H - 2)]
  if (corners.filter(isWhite).length >= 3) {
    for (let i = 0; i < data.length; i += 4) {
      const m = Math.min(data[i], data[i + 1], data[i + 2])
      if (m >= WHITE_FULL) data[i + 3] = 0
      else if (m > WHITE_RAMP) data[i + 3] = Math.round((data[i + 3] * (WHITE_FULL - m)) / (WHITE_FULL - WHITE_RAMP))
    }
    whitened.push(path.basename(dest))
  }
  await sharp(data, { raw: info }).webp({ quality: 82, alphaQuality: 90 }).toFile(dest)
}

let converted = 0
for (const [out, src] of plotsWanted) {
  const dest = path.join(PLOTS, out)
  if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs) continue
  if (out.endsWith(".webp")) {
    await toWebp(src, dest)
  } else {
    fs.copyFileSync(src, dest)
  }
  converted++
}
for (const f of fs.readdirSync(PLOTS)) if (!plotsWanted.has(f)) fs.rmSync(path.join(PLOTS, f))

console.log(
  `✓ cs312: ${selected.length} of ${total} campaign(s), ${plotsWanted.size} plot(s) (${converted} converted)`,
)
if (whitened.length) console.log(`  white background made transparent: ${whitened.join(", ")}`)
for (const m of missing) console.warn(`! cs312: missing plot ${m}`)
