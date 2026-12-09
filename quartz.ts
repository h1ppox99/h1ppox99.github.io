import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { registerCondition } from "./quartz/plugins/loader/conditions"
import { RecentNotes } from "@quartz-community/recent-notes"
import type { QuartzComponent } from "@quartz-community/types"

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

// Left sidebar, modeled on jzhao.xyz: title + search, then "Selected Writing"
// (notes with `featured: true`), then "Recent Notes" (configured in quartz.config.yaml).
// A second list with a filter function can't be expressed in YAML, so it's added here.
const isNote = (slug: string) =>
  slug !== "index" && !slug.startsWith("tags/") && !slug.endsWith("/index")

const selectedWritingList = RecentNotes({
  title: "Selected Writing",
  limit: 4,
  showTags: false,
  filter: (f) => isNote(f.slug ?? "") && f.frontmatter?.featured === true,
})
const selectedWriting: QuartzComponent = (props) =>
  isHome(props.fileData.slug) ? selectedWritingList(props) : null
selectedWriting.css = selectedWritingList.css
selectedWriting.beforeDOMLoaded = selectedWritingList.beforeDOMLoaded
selectedWriting.afterDOMLoaded = selectedWritingList.afterDOMLoaded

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
    // labels sit at their tick, pushed down when they would overlap, then back up from the bottom
    let next = 0
    for (const x of items) {
      x.ly = Math.max(x.y - 8, next)
      next = x.ly + x.label.offsetHeight + 4
    }
    let limit = H
    for (const x of [...items].reverse()) {
      x.ly = Math.max(Math.min(x.ly, limit - x.label.offsetHeight), 0)
      limit = x.ly - 4
      x.label.style.top = x.ly + "px"
    }
    update()
  }
  const update = () => {
    const H = rail.clientHeight
    const top = article.getBoundingClientRect().top + window.scrollY
    const len = Math.max(article.offsetHeight - window.innerHeight * 0.5, 1)
    const a = Math.min(Math.max((window.scrollY - top) / len, 0), 1)
    const b = Math.min(Math.max((window.scrollY + window.innerHeight - top) / len, 0), 1)
    win.style.top = a * H + "px"
    win.style.height = Math.max((b - a) * H, 6) + "px"
    const line = window.innerHeight / 3
    let current = items[0]
    for (const x of items) if (x.h.getBoundingClientRect().top <= line) current = x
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

const base = await loadQuartzLayout()
const left = [...(base.defaults.left ?? [])]
// index 0 is the title/search row
left.splice(1, 0, selectedWriting)
// In standalone mode there is no homepage: the site title points to the GitHub profile.
const ProfileLink: QuartzComponent = () => null
ProfileLink.afterDOMLoaded = `
document.addEventListener("nav", () => {
  document.querySelectorAll(".page-title a").forEach((a) => a.setAttribute("href", "https://github.com/h1ppox99"))
})
`
const right = [...(base.defaults.right ?? []), Sidenotes, TocRail, ...(STANDALONE ? [ProfileLink] : [])]

export const layout = await loadQuartzLayout({ defaults: { left, right } })
