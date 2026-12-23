// The demo's stand-in for the model: 30 foods with the reference calories Amy's own
// estimates are tested against (scripts/eval-agent.ts in the Amy repo). The rest is
// ported from src/agent/match.ts, src/domain/lines.ts and src/utils/number.ts.

export type Answer =
  | { kind: "yours"; cal: number; per: number; times: number; name: string }
  | { kind: "typed"; cal: number }
  | { kind: "estimate"; cal: number; sure: number; assumed: string }
  | { kind: "not-food" }
  | { kind: "unknown" };

type Food = { words: string; cal: number; sure: number; assumed: string; count?: number };

// How sure follows the rubric in Amy's prompt: 0.9 for a brand, 0.75 when you said how
// much, 0.6 when the amount is a guess, 0.4 for something vague.
const FOODS: Food[] = [
  { words: "scrambled egg", cal: 215, sure: 0.75, assumed: "Assumed large eggs, scrambled in butter.", count: 2 },
  { words: "egg", cal: 215, sure: 0.75, assumed: "Assumed large eggs, scrambled in butter.", count: 2 },
  { words: "banana", cal: 105, sure: 0.75, assumed: "Assumed 1 medium banana.", count: 1 },
  { words: "rice", cal: 205, sure: 0.6, assumed: "Assumed 1 cup, cooked." },
  { words: "grilled chicken breast", cal: 280, sure: 0.6, assumed: "Assumed 6 oz." },
  { words: "chicken breast", cal: 280, sure: 0.6, assumed: "Assumed 6 oz, grilled." },
  { words: "olive oil", cal: 119, sure: 0.6, assumed: "Assumed 1 tbsp." },
  { words: "toast peanut butter", cal: 255, sure: 0.6, assumed: "Assumed 2 slices of whole wheat, 1 tbsp peanut butter." },
  { words: "milk", cal: 149, sure: 0.6, assumed: "Assumed 1 cup, whole." },
  { words: "oatmeal banana", cal: 260, sure: 0.6, assumed: "Assumed 1 cup cooked oats and a medium banana." },
  { words: "turkey sandwich", cal: 360, sure: 0.6, assumed: "Assumed 2 slices of bread, deli turkey and mayo." },
  { words: "caesar salad chicken", cal: 470, sure: 0.6, assumed: "Assumed a restaurant portion." },
  { words: "avocado", cal: 240, sure: 0.75, assumed: "Assumed 1 medium avocado.", count: 1 },
  { words: "almond", cal: 164, sure: 0.6, assumed: "Assumed 1 oz." },
  { words: "greek yogurt", cal: 100, sure: 0.6, assumed: "Assumed 170 g, plain and nonfat." },
  { words: "coke", cal: 140, sure: 0.9, assumed: "Assumed a 12 oz can.", count: 1 },
  { words: "ipa", cal: 260, sure: 0.6, assumed: "Assumed a pint.", count: 1 },
  { words: "red wine", cal: 125, sure: 0.6, assumed: "Assumed a 5 oz glass.", count: 1 },
  { words: "starbucks latte", cal: 220, sure: 0.9, assumed: "Assumed a grande with whole milk.", count: 1 },
  { words: "big mac meal", cal: 1120, sure: 0.9, assumed: "Assumed medium fries and a medium coke.", count: 1 },
  { words: "big mac", cal: 590, sure: 0.9, assumed: "Published McDonald's nutrition, US.", count: 1 },
  { words: "chipotle burrito", cal: 1060, sure: 0.9, assumed: "Assumed chicken, rice, black beans, salsa, cheese and sour cream.", count: 1 },
  { words: "pepperoni pizza", cal: 600, sure: 0.6, assumed: "Assumed 2 slices of a large 14 inch pizza." },
  { words: "chick-fil-a sandwich", cal: 420, sure: 0.9, assumed: "Assumed the original chicken sandwich.", count: 1 },
  { words: "pasta", cal: 300, sure: 0.4, assumed: "Assumed 1 cup of spaghetti with marinara." },
  { words: "spaghetti marinara", cal: 300, sure: 0.6, assumed: "Assumed 1 cup, cooked." },
  { words: "protein shake", cal: 120, sure: 0.6, assumed: "Assumed 1 scoop of whey and water.", count: 1 },
  { words: "apple", cal: 95, sure: 0.75, assumed: "Assumed 1 medium apple.", count: 1 },
  { words: "potato chip", cal: 150, sure: 0.6, assumed: "Assumed a handful, about 1 oz." },
  { words: "chocolate chip cookie", cal: 230, sure: 0.75, assumed: "Assumed the regular packaged size.", count: 3 },
  { words: "cheerio", cal: 210, sure: 0.6, assumed: "Assumed a bowl with 2% milk." },
  { words: "salmon", cal: 350, sure: 0.6, assumed: "Assumed a 6 oz fillet, baked." },
  { words: "pad thai", cal: 900, sure: 0.6, assumed: "Assumed a restaurant portion with chicken." },
];

const NOT_FOOD = ["felt tired after lunch", "felt tired", "call mom"];
const FILLER = new Set("a an the of with and some my in on for from cup bowl glass can pint slice handful medium large small whole cooked baked fillet oz g tbsp plain restaurant bag piece".split(" "));

export const normalize = (line: string) => line.trim().toLowerCase().replace(/\s+/g, " ");

/** Worth looking up: two characters, one of them a letter. */
export const loggable = (line: string) => line.trim().length >= 2 && /[a-zÀ-￿]/i.test(line);

function singular(value: string) {
  return value
    .split(" ")
    .map((word) => {
      if (word.length <= 3 || !word.endsWith("s") || word.endsWith("ss")) return word;
      if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
      if (/(ch|sh|x|ss|z)es$/.test(word)) return word.slice(0, -2);
      return word.slice(0, -1);
    })
    .join(" ");
}

function quantity(norm: string) {
  const match = norm.match(/^(\d+(?:\.\d+)?|half|a|an|one|two|three|four)\s*x?\s+(.+)$/);
  if (!match) return null;
  const words: Record<string, number> = { half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4 };
  const times = words[match[1]] ?? Number(match[1]);
  return times > 0 && times <= 20 ? { times, rest: match[2] } : null;
}

/** "1,200" and "1.200" are twelve hundred; "12,5" is twelve and a half. */
export function typedNumber(value: string) {
  const text = value.replace(/\s/g, "");
  if (!text) return undefined;
  let plain = text.replace(",", ".");
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) plain = text.replace(/,/g, "");
  else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) plain = text.replace(/\./g, "").replace(",", ".");
  const parsed = Number(plain);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function inline(line: string) {
  const match = line
    .trim()
    .match(/^(.*?[A-Za-zÀ-￿].*?)[\s,:\-–—=]+(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?|\d{1,4}(?:[.,]\d+)?)\s*(?:k?cals?|calories)\.?$/i);
  const cal = match && typedNumber(match[2]);
  return cal === null || cal === undefined || cal > 9999 ? null : Math.round(cal);
}

const keyOf = (words: string) => [...new Set(words.split(" "))].sort().join(" ");
const byWords = new Map(FOODS.map((food) => [keyOf(food.words), food]));

/** What Amy does with a line, in its order: your numbers, a number in the line, then the model. */
export function answer(line: string, yours: Map<string, number>): Answer {
  const norm = normalize(line);
  const own = yours.get(norm);
  if (own !== undefined) return { kind: "yours", cal: own, per: own, times: 1, name: norm };
  const many = quantity(norm);
  if (many) {
    for (const [name, per] of yours) {
      if (singular(name) === singular(many.rest)) return { kind: "yours", cal: Math.round(per * many.times), per, times: many.times, name };
    }
  }
  const typed = inline(line);
  if (typed !== null) return { kind: "typed", cal: typed };
  if (NOT_FOOD.includes(norm)) return { kind: "not-food" };

  const words = singular((many?.rest ?? norm).replace(/[^a-z0-9%\- ]/g, " "))
    .split(" ")
    .filter((word) => word && !FILLER.has(word));
  const food = byWords.get(keyOf(words.join(" ")));
  if (!food) return { kind: "unknown" };
  const times = many && food.count ? many.times / food.count : 1;
  return { kind: "estimate", cal: Math.round(food.cal * times), sure: food.sure, assumed: food.assumed };
}

/** What every version up to 1.0.10 logged when it had no estimate (localEstimate in openRouter.ts). */
export function madeUp(line: string) {
  const lower = line.toLowerCase();
  let cal = 520;
  if (lower.includes("chick")) cal = 1150;
  if (lower.includes("egg")) cal = 390;
  if (lower.includes("salad")) cal = 530;
  return cal;
}
