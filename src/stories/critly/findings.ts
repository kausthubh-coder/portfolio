// What the real Critly said about each state of the made-up page (measure.mjs wrote it), shaped
// for drawing on top of the picture.
import measured from "./measured.json";

export type View = "desk" | "phone";
type Box = number[];
type Finding = { rule: string; severity: string; where: string; actual: string; fix: string; selector: string; runs: string[]; at: Partial<Record<View, Box>> };
type Taste = {
  boxes: { count: number; deep: number; draw: { r: Box; depth: number }[] };
  edges: { count: number };
  lead: { verdict: string; ratio: number; ranked: { where: string; weight: number }[]; draw: Box[] };
};

export const version = measured.version;
export const states = measured.states as unknown as { count: number; exit: number; findings: Finding[]; taste: Record<View, Taste> }[];

/** The measured value on its own, short enough to sit on the picture. */
function short({ rule, actual }: Finding) {
  if (rule === "hit-area") return actual.replace(/px$/, "");
  if (rule === "type-scale") return actual.replace("font-size ", "");
  if (rule === "font-family") return actual.replace("font-family ", "");
  if (rule === "text-contrast") return /^[\d.]+:1/.exec(actual)?.[0] ?? "?";
  if (rule === "spacing-scale") return [...new Set([...actual.matchAll(/([\d.]+)px/g)].map((m) => m[1]))].join(" ");
  if (rule === "nested-radius") return /radius [\d.]+px/.exec(actual)![0].replace("radius ", "r ");
  if (rule === "icon-button-name") return "no name";
  return "";
}

/** The findings the next fix clears, as outlines, with a value on as many as fit without touching. */
export function marks(state: number, view: View) {
  const next = new Set(states[state + 1].findings.map((f) => f.rule + f.selector));
  const seen = new Map<string, { box: Box; label: string }>();
  for (const finding of states[state].findings) {
    const box = finding.at[view];
    if (!box || next.has(finding.rule + finding.selector)) continue;
    const key = box.map(Math.round).join();
    const known = seen.get(key);
    if (!known) seen.set(key, { box, label: short(finding) });
    else if (!known.label || (finding.rule === "type-scale" && finding.at[view])) known.label = short(finding) || known.label;
  }
  const taken: Box[] = [];
  return [...seen.values()].map(({ box, label }) => {
    const [x, y] = box;
    const wide = label.length * 8 + 18;
    const end = x + wide > (view === "desk" ? 1120 : 390);
    const tag = [end ? x + box[2] + 4 - wide : x - 4, y - 24, wide, 22];
    const free = y > 24 && taken.every((t) => t[0] > tag[0] + tag[2] || t[0] + t[2] < tag[0] || t[1] > tag[1] + tag[3] || t[1] + t[3] < tag[1]);
    if (label && free) taken.push(tag);
    return { box, end, label: free ? label : "" };
  });
}

/** One finding in the words the lint printed. */
export function quote(state: number, rule: string, match = "") {
  const finding = states[state].findings.find((f) => f.rule === rule && (f.where + f.actual + f.fix).includes(match));
  if (!finding) throw new Error(`no ${rule} finding in state ${state}`);
  return finding;
}
