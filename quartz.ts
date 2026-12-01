import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { registerCondition } from "./quartz/plugins/loader/conditions"
import { RecentNotes } from "@quartz-community/recent-notes"
import type { QuartzComponent } from "@quartz-community/types"

// Homepage-only sidebar lists ("Selected Writing", "Recent Notes"). Posts show the
// page title (a link home) and their table of contents on the left instead.
registerCondition("is-index", (props) => props.fileData.slug === "index")

const config = await loadQuartzConfig()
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
  props.fileData.slug === "index" ? selectedWritingList(props) : null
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

const base = await loadQuartzLayout()
const left = [...(base.defaults.left ?? [])]
// index 0 is the title/search row
left.splice(1, 0, selectedWriting)
const right = [...(base.defaults.right ?? []), Sidenotes]

export const layout = await loadQuartzLayout({ defaults: { left, right } })
