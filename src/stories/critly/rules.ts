// The docs' contents, and the six rules you can break on the page you're reading.
export const contents = [
  {
    title: "Start here",
    items: [
      { id: "introduction", name: "Introduction" },
      { id: "example", name: "A whole page, fixed" },
      { id: "setup", name: "Set it up" },
    ],
  },
  {
    title: "Rules",
    items: [
      { id: "contrast", name: "Contrast", rule: "text-contrast" },
      { id: "type", name: "Type scale", rule: "type-scale" },
      { id: "lines", name: "Line length", rule: "line-length" },
      { id: "targets", name: "Hit areas", rule: "hit-area" },
      { id: "tracking", name: "Letter spacing", rule: "letter-spacing" },
      { id: "corners", name: "Nested corners", rule: "nested-radius" },
    ],
  },
  {
    title: "Past the rules",
    items: [
      { id: "motion", name: "Motion" },
      { id: "taste", name: "The taste pass" },
      { id: "mistakes", name: "What I got wrong" },
    ],
  },
];

/** Each one sets a custom property on the page, so the whole page breaks, not a copy of it. */
export const breaks = [
  { id: "contrast", rule: "text-contrast", label: "Readable grey text", prop: "--muted", bad: "color-mix(in oklch, var(--ink), var(--bg) 66%)" },
  { id: "type", rule: "type-scale", label: "Text sizes from one scale", prop: "--critly-body", bad: "17px" },
  { id: "lines", rule: "line-length", label: "Lines short enough to follow", prop: "--critly-line", bad: "870px" },
  { id: "targets", rule: "hit-area", label: "Targets big enough to hit", prop: "--critly-target", bad: "18px" },
  { id: "tracking", rule: "letter-spacing", label: "Tight headings", prop: "--critly-track", bad: "0.07em" },
  { id: "corners", rule: "nested-radius", label: "Corners that match", prop: "--critly-inner", bad: "20px" },
];
