import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { registerCondition } from "./quartz/plugins/loader/conditions"
import type { QuartzComponent, QuartzComponentProps } from "@quartz-community/types"
import { h } from "preact"
import { resolveRelative } from "./quartz/util/path"
import { toText } from "hast-util-to-text"

// Standalone mode (scripts/build-standalone.mjs): one post built on its own, with the
// site's look, for hosting before the whole site is public. The post is the page's
// index, so it must still get the post layout, and the title links to GitHub.
const STANDALONE = process.env.STANDALONE_BASEURL
const isHome = (slug: unknown) => !STANDALONE && slug === "index"

// Homepage-only sidebar lists ("Selected Writing", "Recent Notes"). Posts show the
// page title (a link home) and their table of contents on the left instead.
registerCondition("is-index", (props) => isHome(props.fileData.slug))
registerCondition("is-post", (props) => !isHome(props.fileData.slug))

const config = await loadQuartzConfig(STANDALONE ? { baseUrl: STANDALONE } : undefined)
export default config

// Left sidebar on the homepage, modeled on jzhao.xyz: title + search, then two lists.
//   Writing: project posts (`kind: post` in the frontmatter), newest first.
//   Notes:   learning resources shared as-is (`kind: notes`), A to Z, each with its
//            `subtitle` (e.g. "CME 302 · condensed review") under the title.
// A page without `kind` (CS 312 notebooks, tag pages…) is in neither list. Same markup as
// the RecentNotes plugin, so the .recent-notes styles in custom.scss apply to both.
type ListFile = QuartzComponentProps["allFiles"][number]
const fileDate = (f: ListFile) => {
  const fm = f.frontmatter as Record<string, unknown> | undefined
  // an unreadable date (e.g. 2026-19-06, day and month swapped) sorts last instead of
  // scrambling the list: NaN breaks every comparison in sort()
  for (const d of [fm?.date, fm?.created, (f as any).dates?.created]) {
    const t = d ? new Date(d as string).getTime() : NaN
    if (!Number.isNaN(t)) return t
  }
  return 0
}
function sidebarList(
  title: string,
  kind: string,
  sort: (a: ListFile, b: ListFile) => number,
  withSubtitle: boolean,
): QuartzComponent {
  const List: QuartzComponent = (props) => {
    if (!isHome(props.fileData.slug)) return null
    const files = props.allFiles.filter((f) => f.frontmatter?.kind === kind).sort(sort)
    if (files.length === 0) return null
    return h("div", { class: "recent-notes sidebar-list" }, [
      h("h3", null, title),
      h(
        "ul",
        { class: "recent-ul" },
        files.map((f) => {
          const subtitle = withSubtitle ? (f.frontmatter as any)?.subtitle : undefined
          return h("li", { class: "recent-li" },
            h("div", { class: "section" },
              h("div", { class: "desc" }, [
                h("h3", null,
                  h("a", { href: resolveRelative(props.fileData.slug!, f.slug!), class: "internal" },
                    f.frontmatter?.title ?? f.slug)),
                subtitle ? h("p", { class: "list-subtitle" }, subtitle) : null,
              ])))
        }),
      ),
    ])
  }
  return List
}
const writingList = sidebarList("Writing", "post", (a, b) => fileDate(b) - fileDate(a), false)
const notesList = sidebarList(
  "Notes",
  "notes",
  (a, b) => String(a.frontmatter?.title ?? "").localeCompare(String(b.frontmatter?.title ?? "")),
  true,
)

// Sidenotes, as on LessWrong: on wide screens each footnote is repeated in the right
// margin, next to the line that cites it. The footnotes at the bottom stay.
// Styles are in quartz/styles/custom.scss (.sidenote).
const Sidenotes: QuartzComponent = () => null
Sidenotes.afterDOMLoaded = `
function placeSidenotes() {
  document.querySelectorAll(".sidenote").forEach((n) => n.remove())
  const article = document.querySelector(".center article")
  const center = article && article.closest(".center")
  if (!center || !window.matchMedia("(min-width: 1200px)").matches) return
  const base = center.getBoundingClientRect().top
  let lastBottom = -Infinity
  article.querySelectorAll("a[data-footnote-ref]").forEach((ref) => {
    const li = document.getElementById(decodeURIComponent(ref.getAttribute("href").slice(1)))
    if (!li) return
    const note = document.createElement("aside")
    note.className = "sidenote"
    note.innerHTML = '<span class="sidenote-num">' + ref.textContent.trim() + "</span>" + li.innerHTML
    note.querySelectorAll("a[data-footnote-backref]").forEach((a) => a.remove())
    center.appendChild(note)
    // Only keep notes the margin styles actually place (e.g. not with a stale cached stylesheet);
    // otherwise they would just repeat the footnotes below the article.
    if (getComputedStyle(note).position !== "absolute") {
      document.querySelectorAll(".sidenote").forEach((n) => n.remove())
      lastBottom = Infinity
      return
    }
    if (lastBottom === Infinity) return
    const top = Math.max(ref.getBoundingClientRect().top - base, lastBottom + 14)
    note.style.top = top + "px"
    lastBottom = top + note.offsetHeight
  })
}
document.addEventListener("nav", () => {
  let frame = 0
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(placeSidenotes) }
  schedule()
  // images and fonts load after the first pass and shift the text down
  const article = document.querySelector(".center article")
  const observer = new ResizeObserver(schedule)
  if (article) observer.observe(article)
  window.addEventListener("resize", schedule)
  window.addCleanup?.(() => { observer.disconnect(); window.removeEventListener("resize", schedule) })
})
`

// Table of contents as on LessWrong: at rest, only a hairline in the left sidebar, with a
// tick per heading (placed where the heading sits in the post) and a darker bar for the
// part of the post on screen. Hovering the sidebar fades the section titles in next to
// their ticks; the section being read is dark. Built from the TOC plugin's links, which
// stay hidden (and come back if this script doesn't run). Phones keep no TOC.
// Styles are in quartz/styles/custom.scss (.toc-rail).
const TocRail: QuartzComponent = () => null
TocRail.afterDOMLoaded = `
document.addEventListener("nav", () => {
  document.querySelectorAll(".toc-rail").forEach((n) => n.remove())
  document.body.classList.remove("has-toc-rail")
  const sidebar = document.querySelector(".sidebar.left")
  const article = document.querySelector(".center article")
  const links = [...document.querySelectorAll(".toc-content a[data-for]")]
  const items = links
    .map((a) => ({ a, h: document.getElementById(a.dataset.for), sub: !a.closest("li")?.classList.contains("depth-0") }))
    .filter((x) => x.h)
  if (!sidebar || !article || items.length < 2) return
  // each subheading remembers its section, so long notes can fold the other sections away
  let section = -1
  items.forEach((x, i) => { if (!x.sub) section = i; x.section = x.sub ? section : i })

  const rail = document.createElement("nav")
  rail.className = "toc-rail"
  rail.setAttribute("aria-label", "Table of contents")
  rail.innerHTML = '<div class="toc-rail-line"></div><div class="toc-rail-window"></div>'
  for (const x of items) {
    x.tick = document.createElement("span")
    x.tick.className = "toc-rail-tick" + (x.sub ? " sub" : "")
    x.label = document.createElement("a")
    x.label.className = "toc-rail-label" + (x.sub ? " sub" : "")
    x.label.href = "#" + x.h.id
    x.label.textContent = x.a.textContent.trim()
    rail.append(x.tick, x.label)
  }
  sidebar.appendChild(rail)
  document.body.classList.add("has-toc-rail")
  const win = rail.querySelector(".toc-rail-window")

  const layout = () => {
    if (getComputedStyle(rail).display === "none") return
    const H = rail.clientHeight
    const top = article.getBoundingClientRect().top + window.scrollY
    const len = Math.max(article.offsetHeight - window.innerHeight * 0.5, 1)
    const frac = (y) => Math.min(Math.max((y - top) / len, 0), 1)
    for (const x of items) {
      x.y = frac(x.h.getBoundingClientRect().top + window.scrollY) * H
      x.tick.style.top = x.y + "px"
    }
    // When every label fits, show them all. Otherwise (long notes) keep the section titles and
    // only the subheadings of the section being read; the other sections unfold as you reach them.
    const fits = (list) => list.reduce((h, x) => h + x.label.offsetHeight + 4, 0) <= H
    items.forEach((x) => x.label.classList.remove("folded"))
    let shown = items
    if (!fits(items)) {
      const cur = currentItem()
      const open = cur ? cur.section : -1
      shown = items.filter((x) => !x.sub || x.section === open)
      if (!fits(shown)) shown = items.filter((x) => !x.sub)
      openSection = open
    } else openSection = null
    for (const x of items) if (!shown.includes(x)) x.label.classList.add("folded")
    // labels sit at their tick, pushed down when they would overlap, then back up from the bottom
    let next = 0
    for (const x of shown) {
      x.ly = Math.max(x.y - 8, next)
      next = x.ly + x.label.offsetHeight + 4
    }
    let limit = H
    for (const x of [...shown].reverse()) {
      x.ly = Math.max(Math.min(x.ly, limit - x.label.offsetHeight), 0)
      limit = x.ly - 4
      x.label.style.top = x.ly + "px"
    }
    update()
  }
  let openSection = null
  const currentItem = () => {
    const line = window.innerHeight / 3
    let current = items[0]
    for (const x of items) if (x.h.getBoundingClientRect().top <= line) current = x
    return current
  }
  const update = () => {
    const H = rail.clientHeight
    const top = article.getBoundingClientRect().top + window.scrollY
    const len = Math.max(article.offsetHeight - window.innerHeight * 0.5, 1)
    const a = Math.min(Math.max((window.scrollY - top) / len, 0), 1)
    const b = Math.min(Math.max((window.scrollY + window.innerHeight - top) / len, 0), 1)
    win.style.top = a * H + "px"
    win.style.height = Math.max((b - a) * H, 6) + "px"
    const current = currentItem()
    // folded layout: unfold the new section once the reader moves into it
    if (openSection !== null && current.section !== openSection) return layout()
    for (const x of items) {
      x.label.classList.toggle("current", x === current)
      x.tick.classList.toggle("current", x === current)
    }
  }
  let frame = 0
  const schedule = (fn) => () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fn) }
  const onScroll = schedule(update)
  const onResize = schedule(layout)
  layout()
  document.fonts?.ready.then(onResize)
  const observer = new ResizeObserver(onResize)
  observer.observe(article)
  observer.observe(rail)
  document.addEventListener("scroll", onScroll, { capture: true, passive: true })
  window.addEventListener("resize", onResize)
  window.addCleanup?.(() => {
    observer.disconnect()
    document.removeEventListener("scroll", onScroll, { capture: true })
    window.removeEventListener("resize", onResize)
  })
})
`

// Numbered citations: plain "[5]" or "[2, 6]" in the text become links to the matching
// item of the post's "References" list (an <ol> right after that heading), with the
// reference shown on hover. Citations that are already links (e.g. to arXiv) are left alone.
const CitationLinks: QuartzComponent = () => null
CitationLinks.afterDOMLoaded = `
function linkCitations() {
  const article = document.querySelector(".center article")
  if (!article) return
  const head = [...article.querySelectorAll("h1, h2, h3")].find((h) =>
    /^(references|bibliography)$/i.test(h.textContent.trim()))
  let list = head && head.nextElementSibling
  while (list && list.tagName !== "OL" && !/^H[1-6]$/.test(list.tagName)) list = list.nextElementSibling
  if (!list || list.tagName !== "OL") return
  const items = [...list.children]
  items.forEach((li, i) => { li.id = "ref-" + (i + 1) })
  const SKIP = "a, code, pre, mjx-container, .katex, .sidenote-num, h1, h2, h3, h4"
  const roots = [article, ...document.querySelectorAll(".sidenote")]
  const re = /\\[(\\d+(?:\\s*,\\s*\\d+)*)\\]/g
  const has = /\\[\\d+(?:\\s*,\\s*\\d+)*\\]/
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (list.contains(n) || n.parentElement.closest(SKIP) || !has.test(n.data))
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    })
    const nodes = []
    while (walker.nextNode()) nodes.push(walker.currentNode)
    for (const node of nodes) {
      const frag = document.createDocumentFragment()
      let last = 0
      node.data.replace(re, (m, nums, at) => {
        const ns = nums.split(/\\s*,\\s*/).map(Number)
        if (ns.some((n) => n < 1 || n > items.length)) return m
        frag.append(node.data.slice(last, at), "[")
        ns.forEach((n, k) => {
          if (k) frag.append(", ")
          const a = document.createElement("a")
          a.href = "#ref-" + n
          a.className = "cite"
          a.textContent = String(n)
          a.title = items[n - 1].textContent.replace(/\\s*↩\\d*/g, "").trim()
          frag.append(a)
        })
        frag.append("]")
        last = at + m.length
        return m
      })
      if (last === 0) continue
      frag.append(node.data.slice(last))
      node.replaceWith(frag)
    }
  }
  // Back-links, as for footnotes: one ↩ per citing place (↩², ↩³… after the first). Sidenotes
  // are copies of footnotes, so only citations outside them are counted.
  list.querySelectorAll(".cite-back").forEach((b) => b.remove())
  const cites = [...article.querySelectorAll("a.cite")].filter((a) => !a.closest(".sidenote"))
  items.forEach((li, i) => {
    const n = i + 1
    const mine = cites.filter((a) => a.getAttribute("href") === "#ref-" + n)
    mine.forEach((a, k) => {
      a.id = "cite-" + n + "-" + (k + 1)
      const b = document.createElement("a")
      b.href = "#" + a.id
      b.className = "data-footnote-backref internal cite-back"
      b.setAttribute("aria-label", "Back to citation " + (k + 1))
      b.textContent = "↩"
      if (k) { const s = document.createElement("sup"); s.textContent = String(k + 1); b.append(s) }
      li.append(" ", b)
    })
  })
}
document.addEventListener("nav", () => {
  linkCitations()
  // sidenotes are rebuilt on resize: link the fresh copies too
  const onResize = () => setTimeout(linkCitations, 50)
  window.addEventListener("resize", onResize)
  window.addCleanup(() => window.removeEventListener("resize", onResize))
  // Handle citation and back-link clicks here instead of in the SPA router: its smooth scroll
  // across the whole page is slow and easily interrupted, and its pushState never updates
  // :target. Jump instantly and flash the destination so it is clear where you landed.
  const flash = (el) => {
    document.querySelectorAll(".cite-target").forEach((x) => x.classList.remove("cite-target"))
    el.classList.add("cite-target")
    setTimeout(() => el.classList.remove("cite-target"), 2500)
  }
  const onCite = (e) => {
    const a = e.target.closest && e.target.closest("a.cite, a.cite-back")
    if (!a || e.metaKey || e.ctrlKey) return
    const href = a.getAttribute("href")
    let dest = document.getElementById(href.slice(1))
    if (!dest) return
    // a citation inside a footnote is hidden when footnotes show as sidenotes: use the copy
    if (dest.offsetParent === null) {
      const ref = dest.getAttribute("href")
      dest = [...document.querySelectorAll(".sidenote a.cite")].find(
        (x) => x.getAttribute("href") === ref && x.offsetParent !== null) || dest
    }
    e.preventDefault()
    e.stopPropagation()
    dest.scrollIntoView({ behavior: "instant", block: "center" })
    history.pushState({}, "", href)
    flash(dest)
  }
  document.addEventListener("click", onCite, true)
  window.addCleanup(() => document.removeEventListener("click", onCite, true))
})
`

// Reading time counts the body only: the References section and the footnotes are left
// out. The content-meta plugin times fileData.text (the whole page), so its component is
// swapped, in every layout slot, for a wrapper that hands it the body text instead.
function bodyText(tree: any): string {
  const parts: string[] = []
  let skipLevel = 0
  const walk = (node: any) => {
    if (node.type === "text") parts.push(node.value)
    if (!node.children) return
    for (const child of node.children) {
      if (child.type === "element") {
        if (child.properties?.dataFootnotes !== undefined || child.properties?.className?.includes?.("footnotes")) continue
        const level = /^h([1-6])$/.exec(child.tagName)?.[1]
        if (level) {
          const text = toText(child).trim()
          if (/^(references|bibliography)$/i.test(text)) { skipLevel = Number(level); continue }
          if (skipLevel && Number(level) <= skipLevel) skipLevel = 0
        }
        if (skipLevel) continue
      }
      walk(child)
    }
  }
  walk(tree)
  return parts.join(" ")
}
const base = await loadQuartzLayout()
const left = [...(base.defaults.left ?? [])]
// index 0 is the title/search row
left.splice(1, 0, writingList, notesList)
// In standalone mode there is no homepage: the site title points to the GitHub profile.
const ProfileLink: QuartzComponent = () => null
ProfileLink.afterDOMLoaded = `
document.addEventListener("nav", () => {
  document.querySelectorAll(".page-title a").forEach((a) => a.setAttribute("href", "https://github.com/h1ppox99"))
})
`
const right = [...(base.defaults.right ?? []), Sidenotes, CitationLinks, TocRail, ...(STANDALONE ? [ProfileLink] : [])]

export const layout = await loadQuartzLayout({ defaults: { left, right } })

const wrappedMeta = new Map<QuartzComponent, QuartzComponent>()
function withBodyText(inner: QuartzComponent): QuartzComponent {
  if (!wrappedMeta.has(inner)) {
    const outer: QuartzComponent = (props) =>
      inner({ ...props, fileData: { ...props.fileData, text: props.tree ? bodyText(props.tree) : props.fileData.text } })
    outer.css = inner.css
    outer.beforeDOMLoaded = inner.beforeDOMLoaded
    outer.afterDOMLoaded = inner.afterDOMLoaded
    wrappedMeta.set(inner, outer)
  }
  return wrappedMeta.get(inner)!
}
for (const slots of [layout.defaults, ...Object.values(layout.byPageType ?? {})] as any[]) {
  for (const key of Object.keys(slots ?? {})) {
    const list = slots[key]
    if (!Array.isArray(list)) continue
    list.forEach((c: QuartzComponent, i: number) => {
      if ((c as any)?.name === "ContentMetadata") list[i] = withBodyText(c)
    })
  }
}
