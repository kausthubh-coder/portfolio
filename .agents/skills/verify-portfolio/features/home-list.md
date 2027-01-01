# Home project list

Home is three lines, one per `stage` in the yaml: "I've shipped…", "I'm playing with…", "…on the shelf". There are no status labels. One line is open and lists its projects with logo, name and one-liner; the others show theirs as a strip of icons. Shipped is open on a first visit. Hovering a row colours its logo, tilts it, and shows a screenshot that trails the cursor.

## Sub-features

- `list-read` every row of the open line shows its name and one-liner as visible text.
- `list-stage` clicking a closed line (its icons too) flies its icons out into a list and folds the open one back up; clicking the open title closes it. A second click mid-flight carries on from there. Playing icons jiggle, shelved ones are faded. Closed lists are `inert`. The open line is remembered in `sessionStorage["kausthubh:stage"]`.
- `list-hover` the hovered row gets a surface, its logo goes from grey to colour and moves, and the other rows dim.
- `list-peek` on desktop with a mouse, a card follows the cursor over the list and plays that project's clip (`public/peeks/<slug>.mp4`). Phone apps get a tall card. It flips above the cursor near the bottom of the window. A project without a clip (Jaal) shows its first screenshot.
- `list-keys` `j`/`k` (anywhere) and the arrow keys (inside the list) move focus between rows, opening the next line when they cross into it.
- `list-return` coming back from a project page opens its line and flashes that project's row once.
- `copy-email` the copy button in "say hi" puts the email on the clipboard and briefly reads "copied".
- `cards` the two "how I build" cards (workflow, skills library) deal out their art on hover or focus.

## How to get to it (user POV)

- Open `/` and point at a row, or press `j`.
- Open a project and use back home, or the browser back button.

## Driving it with the T3 preview tools

Preconditions: preview running at 1280x800, intro done (`document.documentElement.dataset.introState === "done"`).

- **Read.** Snapshot `/`. The accessibility tree shows one link per project, named "<Name> <one-liner>".
- **Hover.** `preview_hover` on `a.work-row[data-slug="likh"]`, then hover again a few pixels away so `pointermove` fires. The snapshot shows the peek card next to the cursor, `document.querySelector("[data-peek-card]").classList.contains("is-on")` is true, and its `video` has `src` `/peeks/<slug>.mp4`, `paused === false` and `currentTime` going up.
- **Keys.** Press `j` twice. `document.activeElement.dataset.slug` is the second project, and its row has a focus ring.
- **Return.** Click the Kriyan row, then run `document.querySelector(".back-link").click()` on the project page. Within 500 ms, `document.querySelector(".is-returning").dataset.slug === "kriyan"` on home.
- **Copy.** Click `[data-copy-email]`. The button gets `is-copied` for 1.6 s.

## Gotchas

- The rows carry `data-peek` (the image URL); the card is `[data-peek-card]`. Querying `[data-peek]` finds the first row, not the card.
- The peek waits 320 ms for the pointer to rest before it opens, then follows instantly between rows. Hover twice with a pause.
- The peek only runs with `(hover: hover) and (pointer: fine)`, at 900 px or wider, and without reduced motion. It's absent at 390 by design.
- Playwright's Alt+Left doesn't trigger back in the T3 preview. Click the back link instead.
