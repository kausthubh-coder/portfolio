// One bot and one helper, as the rules Chitti follows. A port of its TLA+ model
// (docs/statecharts/bot/BotAtWork.tla), action for action. Walking every state from
// here reaches the same number the real checker does, so the page can run the check.

type Item = readonly [messages: number, reports: number];
export type State = {
  manager: "none" | "run" | "abort";
  worker: "none" | "run" | "abort" | "quiet";
  queue: readonly Item[];
  held: number;
  paused: boolean;
  /** A helper was cut off and the manager hasn't been told. */
  cutOff: boolean;
  stopped: boolean;
  stopLogged: boolean;
  made: Item;
  heard: Item;
  dropped: Item;
  /** Whether a login really has room, and whether Chitti thinks so. */
  subs: boolean;
  believe: boolean;
  timer: boolean;
  turn: Item;
  outs: number;
};
/** Four of the bugs it found, as the code had them. All are fixed. */
export type Bug =
  | "stop" // a restart didn't know I had pressed Stop
  | "message" // a restart lost what was waiting
  | "report" // work finished during a pause was thrown away
  | "cutoff" // the manager never heard that a helper was cut off
  | null;
export type Move = { name: string; mine: boolean; to: State };

const NONE: Item = [0, 0];
const MESSAGE: Item = [1, 0];
const REPORT: Item = [0, 1];
const plus = (a: Item, b: Item): Item => [a[0] + b[0], a[1] + b[1]];
const minus = (a: Item, b: Item): Item => [a[0] - b[0], a[1] - b[1]];
const waiting = (queue: readonly Item[], kind: 0 | 1) => queue.reduce((sum, item) => sum + item[kind], 0);

export const START: State = {
  manager: "none", worker: "none", queue: [], held: 0, paused: false, cutOff: false, stopped: false, stopLogged: false,
  made: NONE, heard: NONE, dropped: NONE, subs: true, believe: true, timer: false, turn: NONE, outs: 0,
};

/** Everything that can happen next. */
export function movesFrom(s: State, bug: Bug = null): Move[] {
  const moves: Move[] = [];
  const busy = s.manager !== "none" || s.worker !== "none";
  const inFlight = s.manager === "none" ? 0 : s.turn[1];
  const recovered = inFlight ? [[0, inFlight] as Item, ...s.queue] : s.queue;
  const before = minus(s.heard, [0, inFlight]);

  // A manager that starts hears about cut-off work. A Stop stays on record until a new turn.
  const books = (next: Partial<State>, cutOff = s.cutOff): State => {
    const to = { ...s, ...next };
    const starts = to.manager === "run" && s.manager !== "run";
    return {
      ...to,
      cutOff: starts && bug !== "cutoff" ? false : cutOff,
      stopLogged: s.stopLogged && !starts && (to.manager !== "none" || to.worker !== "none"),
    };
  };
  const add = (name: string, to: State, mine = false) => moves.push({ name, mine, to });
  const start = (item: Item, heard = s.heard) => ({ manager: "run" as const, heard: plus(heard, item), turn: item });
  const drain = (manager: State["manager"], queue: readonly Item[], heard: Item): Partial<State> =>
    manager === "none" && queue.length && !s.paused && s.believe
      ? { ...start(queue[0]!, heard), queue: queue.slice(1), timer: false }
      : { manager, queue, heard, timer: manager === "none" && !s.paused ? queue.length > 0 : s.timer };
  const deliver = (item: Item): Partial<State> =>
    s.paused || s.manager === "abort"
      ? { queue: [...s.queue, item] }
      : s.manager === "run"
        ? { heard: plus(s.heard, item), turn: plus(s.turn, item) }
        : s.believe
          ? start(item)
          : { queue: [...s.queue, item], timer: true };
  const aborted = <T extends string>(who: T) => (who === "run" ? "abort" : who) as T;

  add("I send a message", books({ stopped: false, made: plus(s.made, MESSAGE), ...deliver(MESSAGE) }), true);
  if (!s.paused)
    add("I pause it", books({ paused: true, manager: aborted(s.manager), worker: aborted(s.worker) }, s.cutOff || s.worker === "run"), true);
  else {
    const queue = s.held ? [...s.queue, [0, s.held] as Item] : s.queue;
    const go = s.manager === "none" && queue.length > 0 && s.believe;
    add(
      "I resume it",
      books({
        paused: false,
        held: 0,
        ...(go ? { ...start(queue[0]!), queue: queue.slice(1), timer: false } : { queue, timer: (s.manager === "none" && queue.length > 0) || s.timer }),
      }),
      true,
    );
  }
  if (busy || s.queue.length)
    add(
      "I press Stop",
      {
        ...s,
        stopped: true,
        stopLogged: s.stopLogged || busy,
        manager: aborted(s.manager),
        worker: s.worker === "none" ? "none" : "quiet",
        dropped: plus(s.dropped, [waiting(s.queue, 0), waiting(s.queue, 1) + s.held + inFlight]),
        heard: before,
        turn: NONE,
        queue: [],
        held: 0,
        timer: false,
      },
      true,
    );

  if (s.manager === "run" && s.worker === "none" && !s.paused) add("The manager starts a helper", books({ worker: "run" }));
  if (s.manager !== "none") add("The manager ends its turn", books(s.manager === "abort" ? drain("none", recovered, before) : drain("none", s.queue, s.heard)));
  if (s.worker === "run" && !s.paused) add("The helper reports", books({ worker: "none", made: plus(s.made, REPORT), ...deliver(REPORT) }));
  if (s.worker === "abort" && s.paused) {
    add("The helper stops", books({ worker: "none" }));
    add("The helper finishes anyway", books({ worker: "none", made: plus(s.made, REPORT), held: s.held + (bug === "report" ? 0 : 1) }, false));
  }
  if (s.worker === "abort" && !s.paused) add("The helper reports late", books({ worker: "none", made: plus(s.made, REPORT), ...deliver(REPORT) }));
  if (s.worker === "quiet") add("The helper goes quiet", books({ worker: "none", ...drain(s.manager, s.queue, s.heard) }));

  for (const read of [false, true]) {
    const resumes = busy && (!s.stopLogged || bug === "stop") && (inFlight === 0 || read);
    const free = !s.paused && s.believe;
    const kept = read ? s.queue : recovered;
    const found = bug === "message" ? [] : kept;
    const heard = read ? s.heard : before;
    const base = resumes && !free ? [...found, NONE] : found;
    const queue = s.held ? [...base, [0, s.held] as Item] : base;
    const next: Partial<State> =
      resumes && free
        ? { manager: "run", queue, turn: NONE, timer: false, heard }
        : queue.length && free
          ? { ...start(queue[0]!, heard), queue: queue.slice(1), timer: false }
          : { manager: "none", queue, timer: queue.length > 0 && !s.paused, heard, turn: NONE };
    add("Chitti crashes and restarts", { ...s, ...next, worker: "none", held: 0, cutOff: s.cutOff && next.manager !== "run", stopLogged: false });

    if (busy && !s.stopLogged && !s.paused && (!read || s.manager === "run")) {
      const all = s.held ? [...kept, [0, s.held] as Item] : kept;
      const goesOn = s.manager === "run" && (s.turn[0] > 0 || s.turn[1] === 0 || read);
      const after: Partial<State> = goesOn
        ? { manager: "run", turn: [s.turn[0], 0], queue: all, heard, timer: false }
        : drain("none", all, heard);
      add("Chitti updates itself", {
        ...s,
        ...after,
        worker: s.worker === "run" ? "run" : "none",
        held: 0,
        stopLogged: false,
        cutOff: s.cutOff && (s.manager === "run" || after.manager !== "run"),
      });
    }
  }

  if (s.subs && s.outs < 1) add("The login runs out", { ...s, subs: false, outs: s.outs + 1 });
  if (!s.subs && s.believe) add("Chitti sees the limit", { ...s, believe: false });
  if (!s.subs) add("The login has room again", { ...s, subs: true });
  if (s.manager === "run" && !s.subs)
    add("The manager hits the limit", books({ believe: false, manager: "none", queue: [s.turn, ...s.queue], heard: minus(s.heard, s.turn), turn: NONE, timer: !s.paused || s.timer }));
  if (s.timer)
    add("The timer goes off", books({ believe: true, timer: false, ...(s.manager === "none" && s.queue.length && !s.paused ? { ...start(s.queue[0]!), queue: s.queue.slice(1) } : {}) }));
  return moves;
}

/** The checker stops at two messages, two reports and three things waiting. */
export const small = (s: State) => s.made[0] <= 2 && s.made[1] <= 2 && s.queue.length <= 3;

export const RULES: { name: string; holds: (s: State) => boolean }[] = [
  { name: "A paused bot stays still", holds: (s) => !s.paused || (s.manager !== "run" && s.worker !== "run") },
  { name: "Stop means stop", holds: (s) => !s.stopped || s.manager !== "run" },
  { name: "Every message arrives", holds: (s) => s.made[0] === s.heard[0] + waiting(s.queue, 0) + s.dropped[0] },
  { name: "Finished work reports back", holds: (s) => s.made[1] === s.heard[1] + waiting(s.queue, 1) + s.held + s.dropped[1] },
  { name: "The manager hears about cut-off work", holds: (s) => s.manager !== "run" || !s.cutOff },
  { name: "A free bot only ever waits for a login", holds: (s) => !(s.queue.length && s.manager === "none" && !s.paused) || (!s.believe && s.timer) },
];
export const broken = (s: State) => RULES.findIndex((rule) => !rule.holds(s));

const MANAGER = { none: 0, run: 1, abort: 2 };
const WORKER = { none: 0, run: 1, abort: 2, quiet: 3 };
/** One number for each state. */
export function keyOf(s: State) {
  let key = MANAGER[s.manager] * 4 + WORKER[s.worker];
  const put = (value: number, size: number) => (key = key * size + value);
  for (let i = 0; i < 3; i++) put(s.queue[i] ? 1 + s.queue[i]![0] * 3 + s.queue[i]![1] : 0, 10);
  put(s.held, 3);
  for (const flag of [s.paused, s.cutOff, s.stopped, s.stopLogged, s.subs, s.believe, s.timer]) put(Number(flag), 2);
  for (const item of [s.made, s.heard, s.dropped, s.turn]) put(item[0] * 3 + item[1], 9);
  return put(s.outs, 2);
}
