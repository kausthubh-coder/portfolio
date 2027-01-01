# Project stories

Each project page is a post Kausthubh wrote about something he made: part launch announcement, part blog. It says what the thing is, why he made it, how it works, what went wrong and what came of it, in that order, in his words. Someone who has never heard of it should understand it from the first screen and never have to work anything out.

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

## The shape of a page

On Dec 31, 2026 he asked for pages that are much easier to understand, and said the 3D machines weren't helping. Before that he had rejected a shared template, then giant type, near-empty screens and small pictures. So the order below is the same on every page, and the look isn't.

1. **The first screen answers three things.** What is it (the logo, the name and one plain sentence a friend would understand). Where is it: every link as a visible row, website, GitHub, download, npm, docs, whichever exist. What does it look like: the real product, big, as a clip or a screenshot. All three show at 1440, 1366×680 and 390×664 without scrolling, though the picture may run off the bottom.
2. **Why he made it.** The personal reason, early and in full. It's the best part of the post.
3. **How it works.** The two to four ideas that matter, each explained before it's shown. Say what a word means the first time it's used.
4. **What went wrong, and what he changed.** Real bugs, wrong turns and redesigns, with what he learned.
5. **What came of it,** then the links again. End on a result or on what he got out of it, never on a to-do list.

- **It's a post, so it reads like one.** One column of text you go down, with pictures that break out of it. No sticky stages, no scroll-driven scenes, no split screens to decode.
- **A page is branded by its product.** Use the product's own typeface, accent, icon, voice and real screens, and one small thing that belongs only to it (Amy's cat, Likh's pill, Critly's red pen). Put two pages side by side with the logos hidden and you should still know which is which.
- **Normal-size type.** At most 32px (`--t-xl`) for the h1, 24px for section headings, 16px for text. The shared `--t-h2` is bigger than that, so set it on the page.
- **No empty screens.** Wherever someone stops scrolling, there's something finished to look at.
- **Two first screens before one page.** Build both for real, look at them side by side at full size, and keep the better one. Save both pictures so he can see the choice.

## Pictures

- **No 3D or isometric machines.** Don't add one, and take out the ones a page you're rebuilding still has. (`scripts/anatomy/` stays only for the pages that haven't been rebuilt.)
- **Real things first:** clips and screenshots of the product, then a small working piece of it, then a flat labelled diagram, then code. Crop in on the part the text is about.
- **Every picture explains the paragraph beside it** and has a caption that says what to notice. If you cover the picture and lose nothing, cut it.
- **A demo has to make sense in five seconds,** without instructions, and look right before anyone touches it. Keep the good ones a page already has. Cut the clever ones that need explaining.
- **Diagrams** have words in them, read left to right or top to bottom, and hold about six things at most.

## What makes a good one

- **Timeless.** On Jan 1, 2027 he said these pages are there to show people what he built and prove he's exceptional, while staying authentic. So nothing on a page can go out of date: no "not in the beta yet", "next release", "still has bugs", "I'm working on", version numbers or download counts. Products keep improving and the page shouldn't have to. A bug belongs here only as a story with an ending, told in the past tense with the fix.
- **Lead with results.** When there's a number, put it in the heading or the first line ("I got an idle window from 313 MB to 7 MB"), with what it was before. Say how it was measured beside it if it was a small test. Never stretch one.
- **Tell it as a story, not a feature list.** "I tried these, they annoyed me like this, so I did this, and then this broke." Features turn up inside the story, where they were needed.
- **Show how it changed, and how he solved things.** The page is about him as much as the product. Read his past T3 threads on the project (both machines) for what the first version was, what he dropped, and the problems he worked through. Let the decisions make the case; never praise him. Threads are private, so retell what happened without quotes, names or links.
- **Explain the hard parts properly.** The technical bits are interesting when they're explained from the start: the problem, the obvious fix, why it failed, what worked.
- **Around 800 to 1,500 words.** Short paragraphs. Cut a section before you pad one.
- **His words are the source** for why he made something, what he tried and how he feels about it. Keep his reasons and opinions, in clean sentences. The repo, its commits, issues and docs, and his T3 threads fill in the rest. If you can't find a reason, leave it out.

## Rules

- **Every claim is checked** against the project's latest `origin/main`, its release or its live site, and the number is current. Never invent a number, a quote, a user or a motive. List the source of each claim in your report.
- **Copy** is Kausthubh's voice: first person, plain, short sentences, sentence case, no marketing polish, no em dashes. Run `unslop` on it. Headings say something specific ("The GPU cost 200 MB, so I dropped it"), not a category ("Architecture").
- **Colour:** the page itself is greys, from the tokens in `global.css`. The product's own colours live in its pictures, and its one accent may mark things on the page: a link underline, a list marker, the part of a diagram being pointed at.
- **Likh is the one exception:** its page is near-black in both themes with the pill's coral on it, because the page is the product's own window. It passes `themeColor` to `StoryLayout` and hides the theme button. Ask him before doing that on another page.
- **Type and spacing** come from the tokens (`--t-*`, `--w-*`, `--s-*`, plus `--t-hero` and `--t-h2` in stories). Sora, or the product's own typeface when it has one. No tiny uppercase labels above headings, no gradient text, no glow blobs.
- **No dates or timelines** for the project. No private data in a picture: use made-up names, courses, mail and events. No keys, hostnames, IPs or account ids.
- **Both themes, both sizes.** A picture of a dark product stays dark on the light page. At 390px, redesign a visual for the width instead of shrinking it. Hover is never the only way to something.
- **Images** go through `Shot` or `astro:assets`, so they're sized and compressed. Clips are muted MP4 (H.264, under 2 MB), written as `<video data-src muted loop playsinline poster width height aria-label>`.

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
4. Show the first screen alone to a fresh reader (a subagent with only the picture) and ask what the product is, who it's for and where to get it. If any answer is wrong, fix the screen.
