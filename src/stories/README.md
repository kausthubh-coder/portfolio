# Project stories

Each project page is its own piece, and no two are laid out alike. Someone who scrolls to the end should know why Kausthubh built it, how it works, what turned out to be interesting, and how good the design is. They should have fun getting there.

A story is `src/pages/projects/<slug>.astro`, plus its images and components in `src/stories/<slug>/`. It replaces the shared `[slug].astro` template as soon as the file exists.

```astro
---
import StoryLayout from "../../layouts/StoryLayout.astro";
import Mark from "../../components/story/Mark.astro";
import Links from "../../components/story/Links.astro";
---
<StoryLayout slug="likh">
  <header class="likh-open">... <Mark slug="likh" size={64} /> <h1>...</h1> <Links slug="likh" /></header>
  <section class="text st-prose"><h2>...</h2><p>...</p></section>
</StoryLayout>
```

`StoryLayout` draws only the back link (it floats over the top left corner), one line at the bottom, and the lightbox. The rest is yours from the first pixel. Exactly one `Mark` goes on the first screen, because the logo morphs from the home row. `Links` prints the links from the yaml. Status, platform and license belong somewhere on the page too, wherever the genre would put them.

## Pick a genre

Kausthubh rejected the shared template, where every page had the same skeleton. He then rejected the first round of custom pages too: giant type, near-empty screens and small pictures. Critly and Likh were rebuilt after that, so look at those two for the standard:

- **Normal-size type.** At most 32px (`--t-xl`) for the h1, 24px for section headings, 16px for text. Critly goes smaller: 15px for everything you read, with headings only heavier. The shared `--t-h2` is bigger than that, so set it on the page, as `critly.astro` does. The product is the big thing on the screen, not the headline.
- **No empty screens.** Wherever someone stops scrolling, there's something finished to look at.
- **Two first screens before one page.** Build both for real, look at them side by side, and show him. Critly's measuring table and Likh's giant pill both won that way.
- **Judge it at real size.** Open single screens at 1440, 1366×680 and 390×664. Thumbnails hide type that's too big and pictures that are too small.

Decide what the page is, then lay it out the way the best of that kind are laid out:

- **Landing page.** The product fills the first screen and does something. Big sections, few words, one thing to try or download.
- **Announcement post.** A title, a real opening paragraph, then the news. It reads top to bottom, with pictures breaking out of the text.
- **Technical blog.** A question or a problem first, then how it was solved. Figures carry the argument, with notes in the margin and code where code is the point.
- **Documentation.** Contents that stay beside the text and follow the scroll, reference sections, live examples next to the rule they show.
- **Launch page or devlog** for a game, an interactive essay, a spec sheet: anything that fits the project better.

The genre decides the opening, the column widths, the navigation and the ending. Test it by squinting at the four scroll sheets next to another project's: if the skeletons match, change yours. Clean and well spaced still beats clever.

## What makes a good one

- **One idea leads.** Before designing, write down the single most interesting thing about the project. It gets the first screen or the biggest moment on the page.
- **Show the thing working.** The best visuals are pieces of the real product, rebuilt in HTML, SVG or canvas from its own source (its tokens, sizes, springs, icons), so they move and can be touched. Then real screenshots and clips. Then a machine that explains a mechanism (below). A picture that could sit on another project's page doesn't belong.
- **Each section has one job and its own form.** A held picture with steps, a live demo, a before and after, a full-width screen, a chart of real numbers, plain text. Don't repeat one layout down the page, and don't fall back on grids of cards with icons.
- **Let one thing run through the page.** A character, a window, an object that keeps turning up and reacting holds it together better than matching sections. Amy's cat hangs off the phone, hides behind the machine and falls asleep on the footer.
- **Pace it.** Big moments need quiet text around them. Around 600 to 1,200 words is plenty for most; a landing page needs fewer. Cut a section before you pad one.
- **Tell what happened.** Why it exists, a decision and what it cost, something that broke or surprised him, what's next. Take these from the repo's docs, commits, issues and design notes. If you can't find a reason, leave it out.

## Rules

- **Every claim is checked** against the project's latest `origin/main`, its release or its live site, and the number is current. Never invent a number, a quote, a user or a motive. List the source of each claim in your report.
- **Copy** is Kausthubh's voice: first person, plain, short sentences, sentence case, no marketing polish, no em dashes. Run `unslop` on it. Headings say something specific ("The GPU cost 200 MB, so I dropped it"), not a category ("Architecture").
- **Colour:** the page itself is greys, from the tokens in `global.css`. The product's own colours appear only inside a picture of the product. Diagrams use greys, and may use the product's one accent for the thing being pointed at.
- **Likh is the one exception:** its page is near-black in both themes with the pill's coral on it, because the page is the product's own window. It passes `themeColor` to `StoryLayout` and hides the theme button. Ask him before doing that on another page.
- **Type and spacing** come from the tokens (`--t-*`, `--w-*`, `--s-*`, plus `--t-hero` and `--t-h2` in stories). Sora only, except inside a product picture. No tiny uppercase labels above headings, no gradient text, no glow blobs.
- **No dates or timelines** for the project. No private data in a picture: use made-up names, courses, mail and events. No keys, hostnames, IPs or account ids.
- **Both themes, both sizes.** A picture of a dark product stays dark on the light page. At 390px, redesign a visual for the width instead of shrinking it. Hover is never the only way to something.
- **Images** go through `Shot` or `astro:assets`, so they're sized and compressed. Clips are muted MP4 (H.264, under 2 MB), written as `<video data-src muted loop playsinline poster width height aria-label>`.

## Machines

Kausthubh loves the figures at [Anatomy](https://skills.wheresryan.sh/anatomy). A message queue is a marble run. An LRU cache is a bookcase with four places on top. Look at the page and its collection before you draw anything.

Each story gets one machine for its hardest idea: the mechanism nobody can see in a screenshot. The product's own UI still leads the page, and the machine explains what's behind it. A second one is fine when a second idea needs it.

- **The object is the explanation.** Invent a real thing whose working is the idea, and say in one sentence what moves and what that means. Boxes, arrows, stacked plates and floating labels don't count. Don't copy one of Anatomy's figures or reuse its object for the same idea.
- **Truth first.** Write the real behaviour as a small model, and let it drive both the parts and the readout, so they can't disagree.
- **Many small real parts.** 40 to 80: feet, plate, screws, posts, rails, knobs. It should read as one object at a glance and still have something to find up close. One part is `lit`, the one to watch. No words in the drawing.
- **It answers.** Dragging, pressing or a key does something, and it plays quietly on its own until then. Scroll can drive it too, with `--p` or `Steps`.

How to build one: write `src/stories/<slug>/<name>.build.mjs`, which imports `scripts/anatomy/iso-kit.mjs` (and `lathe`, `tube`, `audit` when you need them) and writes `<name>.svg` beside it with `figureSvg`. Commit both. Import the file with `?raw` and show it with `components/story/Machine.astro`, which puts it on the site's greys in both themes. Give moving parts their own `<g class>` and move them with `transform`, from the numbers `translateAlong` gives you. The page never loads the kit. Keep an SVG under about 150 KB.

The method, the parts vocabulary and the painter's order rules are worth reading first. Clone `https://github.com/wheresryan22/anatomy` at `1482e84` into your scratch folder and read `SKILL.md`, `references/craft.md`, `references/kit.md` and `examples/dial-indicator/`. Take its method, not its page or card style. Don't install it or run its publish script.

## Layout

Children of `StoryLayout` run edge to edge with no margins. `class="wide"` holds one to about 1080px and `class="text"` to a 640px column; past that, write your own grid in scoped styles. `.st-prose` styles running text. `--gutter` is the page's side margin. If your opening is dark, set `--back-ink` on `.story` so the back link shows, and leave its corner free.

- Text is `--ink` or `--muted`. `--faint` is too light to read (3.6:1), so keep it for lines and marks. On phones, anything you tap is at least 44px tall.
- Start your class names with the slug. `global.css` is site-wide, and names like `.peek` and `.shot` are taken.
- `data-step`, `data-active`, `data-play` and the rest of the table below belong to the runtime. Use other names for your own state.

## Motion

Motion explains something: a state change, an order, a cause. Text can fade in; it doesn't fly around. Animate `transform` and `opacity`, and keep scrolling at 60fps.

| Add | You get |
| --- | --- |
| `data-reveal` | Fades up once when it enters. `style="--i: 2"` staggers siblings. |
| `data-play` | `.is-playing` while on screen. Hang CSS loops on it so they stop off screen. |
| `data-scrub` | `--p` goes 0 to 1 as it crosses the screen. |
| `data-scrub="pin"` | `--p` over a tall element whose first child sticks. Set the length with `--len: 300svh`. |
| `Steps` + `Step` | A held picture and scrolling text. The active step's index is on `data-active`. |

`story:progress` (`detail.p`) and `story:step` (`detail.index`) fire on the element for canvas or script. The behaviour is in `components/story/Runtime.astro`.

- `data-active`, `is-in` and `is-playing` can land on elements your scoped styles don't own. Write `:global([data-active="1"]) .thing { ... }`.
- With reduced motion there's no `data-motion` on `<html>`, `--p` stays 1 and nothing gets `.is-playing`. So the resting CSS of every visual must be its finished, readable state, and a pinned section collapses to its normal height.
- Don't put `overflow: hidden` on an ancestor of a stage or a pinned child; it stops them sticking. Use `overflow: clip`.
- An `IntersectionObserver` can hand you "left" and "arrived" in one batch. Read the last entry, not `([entry])`, or a fast jump leaves the picture asleep.
- No new dependencies. Page script is inline, in the component that needs it, starts when it's near the screen and stops when it isn't.

## Before it's done

1. `bun run shots -- --scroll --only /projects/<slug>/` exits 0. Open the four `.scroll.png` sheets (what a visitor sees on the way down) and the full pages, and fix what looks weak, not only what's broken.
2. Drive every interaction with a mouse, by touch at 390px and with the keyboard, and look at the page once with reduced motion.
3. Read the page top to bottom as someone who has never heard of the project. Cut what you'd skip.
