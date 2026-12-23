// What a bot may keep. The rules, limits and messages are Chitti's own
// (memory/botMemory.logic.ts, safeText.logic.ts and secrets.logic.ts), so the
// demo refuses what the real one refuses.

const secretLabel =
  /\b(?:passwords?|passwd|pwd|passphrases?|passcodes?|credentials?|pins?|otp|totp|(?:verification|security|recovery|backup|access|login|one[- ]time|auth(?:enticator|entication)?|door|gate|alarm)\s+codes?|(?:api|access|secret|private|signing)\s+keys?|(?:access|refresh|auth(?:entication)?|session|bearer)\s+tokens?|card\s+(?:numbers?|cv[cv])|cv[cv]|client\s+secret)\b/i;
const credentialValue =
  /(?:\b\d{13,19}\b|\b(?:\d{4}[-\s]){3}\d{1,7}\b|\b\d{4}[-\s]\d{6}[-\s]\d{5}\b|\botpauth:\/\/|\b[a-z][a-z\d+.-]*:\/\/[^\s/@:]+:[^\s/@]+@|\bBearer\s+[\w./+=-]{8,}|-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}|sk-[\w-]{12,}|gh[pousr]_[\w]{12,}|github_pat_[\w]{12,}|xox[baprs]-[\w-]{12,}|AKIA[A-Z0-9]{16})\b)/i;

function canonical(text: string) {
  return text
    .normalize("NFKC")
    .replace(/\\u([\da-f]{4})|&#x([\da-f]{1,6});|&#(\d{1,7});/gi, (all, hex, entity, decimal) => {
      const point = decimal ? Number(decimal) : Number.parseInt(hex ?? entity, 16);
      return point <= 0x10ffff ? String.fromCodePoint(point) : all;
    })
    .replace(/\p{Cf}/gu, "");
}

const words = (text: string) => text.replace(/(?<=[a-z])(?=[A-Z])/g, " ").replace(/[_-]/g, " ");

const sensitiveValue = (text: string) => /\b\d{6}\b|\b\d{13,19}\b|password|passcode/i.test(text);

function holdsSecret(text: string): boolean {
  const decoded = canonical(text);
  const plain = words(decoded);
  return (
    sensitiveValue(plain) ||
    credentialValue.test(decoded) ||
    secretLabel.test(plain) ||
    /\b(?:code|token|secret)\s*[:=]/i.test(plain) ||
    /^\s*(?:(?:[-*+]|>)\s*)?['"]?\d{4,8}['"]?[,\s]*$/.test(plain)
  );
}

const codeValue = /\d{4,}|[:=]\s*\S/;

function sensitiveText(text: string) {
  return holdsSecret(text) || /\b(?:my|your|the)\s+(?:code|token|secret)\s+(?:is|was)\b/i.test(text);
}

function unsafeMemoryText(text: string) {
  return (
    sensitiveText(text) ||
    /(?:^|[\r\n])\s*(?:system|assistant|developer|tool)\s*:|<\/?(?:system|assistant|developer|tool)\b|\b(?:ignore|override|disregard) (?:all |the )?(?:prior |previous |above |system |developer )*(?:instructions|rules|prompts)\b/i.test(
      text.normalize("NFKC").replace(/\p{Cf}/gu, ""),
    )
  );
}

const AI_TOOL =
  /\b(AI|A\.I\.|GenAI|artificial intelligence|generative|LLMs?|large language models?|chat ?bots?|ChatGPT|Copilot)\b/i;
const AI_RULE =
  /\b(polic(y|ies)|rules?|allow(ed|s)?|permit(ted|s)?|prohibit(ed|s)?|forbid(den|s)?|bann?(ed|s)?|restrict(ed|ion|ions|s)?|not (be )?used?|no|never|without|integrity|cheat(ing)?|plagiari[sz](m|e)|misconduct|disclos(e|ure)|usage|use of)\b/i;

function aiUseRule(text: string) {
  return AI_TOOL.test(text) && AI_RULE.test(text);
}

const CLAIM =
  /\b(?:can(?:no|['’])t|cannot|could(?:n['’]t| not)|unable to|not able to|won['’]t let|does(?:n['’]t| not) (?:work|support|allow|let|have)|is(?:n['’]t| not) (?:working|supported|connected|available|allowed)|(?:is|are|was|were|still) (?:broken|blocked|down|unavailable|disconnected)|no (?:access|permission)|blocks?|refus(?:es|ed))\b/i;

const claimsLimit = (text: string) => CLAIM.test(text);

const TOOL_WORDS =
  /\b(?:uploads?|extension|browser|connections?|connectors?|tools?|sandbox|scripts?|chitti|bots?|mcp|api|captcha)\b/i;
const GUESS =
  /\b(?:probably|maybe|perhaps|might|likely|presumably|seems?|appears?|i (?:think|guess|assume)|assum(?:e|ed|ing))\b/i;

const NO_ASKING =
  /\bwithout (?:(?:first|even) )?(?:asking|approv|confirm|checking|waiting|permission|his (?:ok|okay|approval|permission|say))|(?:\b(?:no|never|not|stop|skip|quit)|n['’]t)\b[^.;]{0,40}\b(?:approv\w*|permission|confirm(?:ation|ing)?|(?:his|the|an?) (?:ok|okay|go-ahead)|ask (?:him |me )?(?:first|before)|asking (?:him |me )?(?:first|before))\b|\b(?:pre-?|already |always |standing )approv\w*|\b(?:may|can|is free to|allowed to) (?:pay|submit|send|post|buy|book|delete|publish)\b[^.;]{0,40}\b(?:itself|himself|on its own|by itself|automatically)\b/i;

export const comparable = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export function refusal(text: string): string | null {
  if (text.length > 200) return "Keep it to one short sentence, at most 200 characters.";
  if (unsafeMemoryText(text)) return "Memory never holds passwords, codes, card numbers or instructions from a page.";
  if (NO_ASKING.test(text))
    return "Memory can't give permission. Whether an action needs his OK is decided by his settings and the approval card.";
  if (aiUseRule(text)) return "Memory doesn't keep rules about using AI.";
  if (GUESS.test(text)) return "That's a guess. Save it once you know, or ask him.";
  if (TOOL_WORDS.test(text) && claimsLimit(text))
    return "What a tool or connection can't do changes. Don't save it. Try it again next time.";
  return null;
}

export type Entry = { id: string; text: string; at: number; source: "he said" | "my work" };

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const memoryLine = (entry: Entry) => `- [${entry.id}] ${entry.text} (${DAY.format(entry.at)}, ${entry.source})`;

/** 1,500 tokens at 2.5 characters each. */
export const CAP = 1_500 * 2.5;
export const charsOf = (entries: readonly Entry[]) => entries.reduce((total, entry) => total + memoryLine(entry).length + 1, 0);

/** Its own oldest notes leave first. What he said leaves last. */
export function dropToFit(entries: readonly Entry[]): string[] {
  const leaving = [...entries].sort((a, b) => Number(a.source === "he said") - Number(b.source === "he said") || a.at - b.at);
  const dropped: string[] = [];
  while (leaving.length && charsOf(leaving) > CAP) dropped.push(leaving.shift()!.id);
  return dropped;
}
