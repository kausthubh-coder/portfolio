// Every fix I've made for Dreamshift and where it stands. When a pull request merges or opens,
// move it here and the whole page follows, the counts in the opening included.
const repo = "https://github.com/dreamshiftdev/dreamshift";
const fork = "https://github.com/kausthubh-coder/dreamshift";

export type Status = "merged" | "approved" | "draft";
export type Side = { say: string; image?: string; clip?: string; lines?: string[] };
export type Pull = { number: number; status: Status; title: string; text: string; note?: string; before: Side; after: Side };

export const pullHref = (number: number) => `${repo}/pull/${number}`;

export const pulls: Pull[] = [
  {
    number: 8187,
    status: "merged",
    title: "A spoken chat keeps its schedule",
    text: "You could set a chat to repeat every weekday and then say the job out loud. It ran once, and the schedule was gone.",
    before: { say: "It starts once. The schedule is gone.", image: "repeat-before" },
    after: { say: "Your words land in the box, and Repeat stays set.", image: "repeat-after" },
  },
  {
    number: 8398,
    status: "merged",
    title: "Incognito stays on when you talk",
    text: "On Android, a voice message ignored the Incognito switch. The agent got your name and your memory anyway.",
    before: { say: "It starts a normal chat in your home folder.", clip: "incognito-before" },
    after: { say: "It starts an Incognito chat.", clip: "incognito-after" },
  },
  {
    number: 8490,
    status: "merged",
    title: "It starts in a folder with a space in its name",
    text: "Seven scripts did nothing in a folder called “open source” or “café”. They didn't show an error either.",
    before: { say: "Nothing happens, and it says all is well.", lines: ['$ cd "open source"', "$ node deploy/taskdesk-relay.mjs", "Exit code: 0"] },
    after: { say: "The script runs.", lines: ['$ cd "open source"', "$ node deploy/taskdesk-relay.mjs", "usage: taskdesk-relay.mjs serve <socket> …", "Exit code: 2"] },
  },
  {
    number: 8705,
    status: "merged",
    title: "You can type #42, not only 42",
    text: "Everyone writes pull requests as #42. The status board said yes, then dropped the number.",
    before: { say: "It says yes and loses the number.", lines: ["$ dreamshift status add progress 'Fix login' --pr '#42'", "+ In progress: Fix login", "", '{"title":"Fix login","pr":null}'] },
    after: { say: "The number is saved.", lines: ["$ dreamshift status add progress 'Fix login' --pr '#42'", "+ In progress: Fix login", "", '{"title":"Fix login","pr":42}'] },
  },
  {
    number: 8489,
    status: "approved",
    title: "A broken recording doesn't close the app",
    text: "On Android, tapping Play on a damaged voice message closed all of Dreamshift.",
    before: { say: "The whole app closes.", clip: "voice-before" },
    after: { say: "It tells you, and the chat stays open.", clip: "voice-after" },
  },
  {
    number: 8734,
    status: "draft",
    title: "The camera stays off after you leave",
    text: "On Android, if you left the QR scanner while it was starting, the camera came on behind you.",
    note: "I slowed the camera by 2.5 seconds in both recordings, so you can see it happen.",
    before: { say: "You're back, and the camera is on.", clip: "camera-before" },
    after: { say: "It stays off.", clip: "camera-after" },
  },
];

/** The ten small fixes further down, by the id of their pictures. The links go to my copy of Dreamshift. */
export const small: Record<string, { number: number; short: string; ask?: true }> = {
  icon: { number: 1, short: "The new logo on alerts and the installed app" },
  "hint-m": { number: 2, short: "No keyboard tips on a phone" },
  pick: { number: 9, short: "Nothing looks picked until you pick it" },
  hint: { number: 3, short: "The keyboard tip moves off your message" },
  providers: { number: 4, short: "The first setup step lines up" },
  title: { number: 5, short: "Room for the chat's name on a phone", ask: true },
  sched: { number: 6, short: "Whole names in Scheduled", ask: true },
  later: { number: 7, short: "Whole names in Later", ask: true },
  bar: { number: 8, short: "The demo button moves off Send", ask: true },
  bots: { number: 10, short: "One sentence that says what a Bot is", ask: true },
};
export const smallHref = (id: string) => `${fork}/pull/${small[id].number}`;

const from = (ask: boolean) => Object.entries(small).filter(([, fix]) => !!fix.ask === ask).map(([id, fix]) => ({ short: fix.short, href: smallHref(id) }));
const issue = (number: number) => `${repo}/issues/${number}`;

/** What isn't open yet, in the order I'll open it. */
export const line = [
  {
    title: "Ready to open",
    text: "Bug fixes, in this order.",
    ordered: true,
    items: [{ short: "An agent knows when it skipped part of a long chat", href: issue(4474) }, ...from(false)],
  },
  { title: "Needs a yes first", text: "These change the design, so I ask before I open them.", items: from(true) },
  {
    title: "On hold",
    text: "Someone else asked to do these. Mine are ready if they stop.",
    items: [
      { short: "No square frame around the round reply box", href: issue(6441) },
      { short: "Schedules use the job's own time zone", href: issue(4463) },
    ],
  },
];

const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const say = (n: number) => words[n] ?? String(n);
export const count = {
  merged: pulls.filter((pull) => pull.status === "merged").length,
  open: pulls.filter((pull) => pull.status !== "merged").length,
  waiting: line.reduce((sum, group) => sum + group.items.length, 0),
};
