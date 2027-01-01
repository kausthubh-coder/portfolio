import type { FaceName } from "./faces";

/** The six bots, with the faces and colours they have in the app. */
export const BOTS: { id: string; color: string; blob: number; face: FaceName; does: string }[] = [
  { id: "school", color: "blue", blob: 0, face: "reading", does: "Watches my courses and tells me what's due." },
  { id: "inbox", color: "orange", blob: 2, face: "need", does: "Reads my mail and brings me what needs an answer." },
  { id: "research", color: "purple", blob: 1, face: "working", does: "Compares things and gives me one pick." },
  { id: "errands", color: "green", blob: 0, face: "finished", does: "Books tables, orders food and keeps my to-dos." },
  { id: "cto", color: "pink", blob: 2, face: "thinking", does: "Runs my coding agents and answers their questions." },
  { id: "infra", color: "teal", blob: 1, face: "resting", does: "Looks after my sites and servers." },
];
