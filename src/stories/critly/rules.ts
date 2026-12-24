/** The rules you can break on the page you're reading. Each one sets a custom property on the page, so the whole page breaks, not a copy of it. */
export const breaks = [
  { id: "contrast", rule: "text-contrast", label: "Readable grey text", prop: "--muted", bad: "color-mix(in oklch, var(--ink), var(--bg) 66%)" },
  { id: "type", rule: "type-scale", label: "Text sizes from one scale", prop: "--critly-body", bad: "17px" },
  { id: "lines", rule: "line-length", label: "Lines short enough to follow", prop: "--critly-line", bad: "870px" },
  { id: "targets", rule: "hit-area", label: "Targets big enough to hit", prop: "--critly-target", bad: "18px" },
  { id: "face", rule: "font-family", label: "One typeface", prop: "--critly-face", bad: "Georgia, serif" },
  { id: "corners", rule: "nested-radius", label: "Corners that match", prop: "--critly-inner", bad: "20px" },
];
