# My site: how it works

Built with Quartz v5 and themed with the same AnuPpuccin files and Style Settings as the Obsidian vault.

## Publish a note
1. In Obsidian, add `publish: true` to the note's properties.
2. Run `npm run preview` here. It copies the published notes plus the images they embed, then serves the site at http://localhost:8080.
3. Once you're happy: `git add -A && git commit -m "update notes" && git push`. GitHub Actions rebuilds the site.

Add `featured: true` as well to list a note under "Selected Writing" in the sidebar. Every other published note shows under "Recent Notes". The "Selected Writing" list is set up in `quartz.ts`; everything else is in `quartz.config.yaml`.

Unpublishing: remove `publish: true` (or set it to false) and run `npm run sync` again. The note gets deleted from `content/`.
Only published notes ever enter this repo. The homepage is `content/index.md` and lives here, not in the vault.

## Theme
The look is inspired by jzhao.xyz: cream paper, navy ink, rust accent, deep navy in dark mode.
- Colors: the `theme` section of `quartz.config.yaml`.
- Fonts: Computer Modern everywhere (CMU Serif, self-hosted in `quartz/static/fonts`, OFL), same as the vault.
  The social-preview image plugin (`og-image`) is off because it can't use local fonts.
- `quartz/styles/custom.scss`: fonts, callouts and the details ported from jzhao.xyz.
- The vault gets the same look from `.obsidian/snippets/garden.css` (also checkbox icons and rainbow folders).
  Keep the two in sync: change colors, fonts or callouts in both places.
- `obsidian-theme/` holds the earlier AnuPpuccin setup. The `@quartz-themes/core` plugin is disabled; enable it again to go back.

## First deploy (one time)
1. Create an empty GitHub repo named `h1ppox99.github.io`.
2. `git remote add origin https://github.com/h1ppox99/h1ppox99.github.io.git && git push -u origin main`
3. Repo Settings → Pages → Source: **GitHub Actions**.
