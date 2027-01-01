# portfolio

A fast, static [Astro](https://astro.build) site for Kausthubh N: a home page that lists the projects, one page per project, and a stack + AI workflow page.

Live at <https://kausthubh.dev>.

## Routes

| Route | What it is |
| --- | --- |
| `/` | identity, the project list, links to the workflow page and email |
| `/projects/<slug>/` | one page per file in `src/content/projects/`: its own story when `src/pages/projects/<slug>.astro` exists, else the shared template |
| `/workflow/` | tools I use every day and build products with, with a last-updated date |
| `/hud/` | my video on why I redesigned HUD's run page, with a scroll version under it. `/hud/run/` is the working redesign |
| `/404` | not-found page |
| `/sitemap.xml`, `/robots.txt` | generated at build time |

## Commands

```sh
bun run setup    # deps, this checkout's own port, the skills link, then the doctor
bun run dev      # local dev server on that port
bun run check    # astro check (types, templates, content schema)
bun run build    # check, then build to dist/
bun run shots    # build, then screenshot every route at 1280 and 390, light and dark
```

`bun run shots` fails on console errors, 404s, sideways scrolling and story blocks that never appear. `-- --scroll` also saves what a visitor sees on the way down. See `.agents/skills/verify-portfolio/SKILL.md`.

```sh
bun run peeks    # re-render the product clips in public/peeks/ (needs ffmpeg on PATH)
bun run peeks -- kriyan --stills   # a contact sheet of one clip, every 400 ms, without encoding
bun run og       # re-render public/og.png, the link preview image
```

## Where things live

```
src/
  content/projects/<slug>.yaml   one project: copy, links, features, stack
  content/projects/<slug>/       its logo and screenshots (optimised at build time)
  content.config.ts              the project schema; a bad field fails the build
  lib/projects.ts                loads projects in order, resolves logos and peeks
  data/site.ts                   site URL, description, email, workflow date
  stories/                       how to write a project story (README.md), and each story's images and components
  components/story/              what stories share: screenshots, held steps, scroll behaviour
  layouts/StoryLayout.astro      the frame around a project story
  layouts/BaseLayout.astro       <head>, theme boot, share tags, page transitions
  components/IntroSequence.astro first-visit logo intro on the home page
  components/ThemeToggle.astro   light/dark switch
  pages/                         index, projects/[slug], workflow, 404, sitemap, robots
  styles/global.css              tokens and every shared style (story.css: the story frame)
public/                          font, site logo, share image, tool icons
scripts/setup.mjs                setup and doctor; port.mjs runs dev on the checkout's port; remove.mjs removes a worktree
scripts/shots.mjs                the screenshot check; browser.mjs picks Chrome or Playwright's Chromium
scripts/cloud.mjs                makes a cloud session ready (run by the SessionStart hook in .claude/settings.json)
scripts/anatomy/                 the isometric drawing kit behind the machines in stories (MIT, third party)
scripts/peeks/                   storyboards and renderer for the product clips
scripts/peeks/shots/<slug>/      real UI states captured for a clip, crossfaded in order
public/peeks/<slug>.mp4          the clip that plays in the home peek and leads the project page
```

## Common edits

- **Add a project:** add `src/content/projects/<slug>.yaml` and a `<slug>/` folder with `logo.png` and screenshots. Copy an existing file for the shape. `stage` picks its line on home: `shipped`, `playing` or `shelved`. The lines count themselves, and one with nothing in it doesn't show. Jaal has no page here, so its row is in `src/pages/index.astro`. The home row, its page, the next/previous links, the 404 and the sitemap all pick it up. For a clip, capture a few real states of one interaction at the same size into `scripts/peeks/shots/<slug>/`, add a storyboard to `scripts/peeks/stories.js` and run `bun run peeks -- <slug>`. When the movement is the point, use a real recording with `P.video` instead, the way Krida's does. Without a clip the page falls back to the first screenshot. If the clip isn't made from the product's real screens (Critly's is a made-up page it fixes), set `clipCaption` in the yaml to say so. A square clip (one made for a social post, like Chitti's) needs `clipShape: square`. Critly's clip states come from `scripts/peeks/critly-fix/`: edit `page.html`, run `node scripts/peeks/critly-fix/capture.mjs`, then `bun run peeks -- critly`.
- **Update the workflow page:** edit the tool lists in `src/pages/workflow.astro`, then bump `workflowUpdated` in `src/data/site.ts`.
- **Change the domain, description or email:** `src/data/site.ts`. The email is also in `/hud/`, see below.
- **Update the HUD page:** `src/pages/hud/index.html` and `public/hud/` are made by scripts, so don't edit them here. Edit `~/dev/sandbox/hud-teardown` on the Mac mini, then run `node publish.mjs <this checkout>` there, and `node art.mjs <this checkout>` for the share image. Home doesn't link to it.

## How the moving parts work

- **Intro:** plays once per tab on a first visit to `/` (and on reload). It's skipped for reduced motion and when arriving from another page on the site. A CSS failsafe shows the page if the script never finishes.
- **Page transitions:** native cross-document view transitions. Every project logo has `view-transition-class: project-logo`, so the logo morphs between its home row and its page for any number of projects. Browsers without support just navigate.
- **Theme:** follows the system until you press the toggle, then remembers your choice in `localStorage`. The switch wipes in from the button.
- **JavaScript:** all inline and small. The only emitted bundle is Astro's link prefetch.

## Deploy

Vercel builds with `bun run build` and serves `dist/` (see `vercel.json`).
