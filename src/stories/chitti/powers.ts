// What a bot can do on my phone: Chitti's nine phone plugins, with their real names,
// actions and inputs (packages/core/src/phone.logic.ts, apps/server/src/phone).
// The people, places and messages are made up.
export type Power = {
  id: string;
  name: string;
  ask: string;
  says: string;
  tool: string;
  input: Record<string, string | boolean>;
  back: string;
  note: string;
  /** What shows up on the phone itself. */
  shows: { title: string; line: string };
};

const RUNS = "Reading runs without asking.";

export const POWERS: Power[] = [
  {
    id: "alarms", name: "Alarms", ask: "Wake me at 6:30 tomorrow", says: "Set for 6:30.",
    tool: "phone_alarms", input: { action: "set", at: "tomorrow 06:30", label: "Up for the lab" },
    back: "Set for 6:30 AM. It rings like any alarm.", note: "It's labeled with the bot that set it.",
    shows: { title: "6:30 AM", line: "Up for the lab, set by a bot" },
  },
  {
    id: "calendar", name: "Calendar", ask: "What do I have on Thursday?", says: "The desk comes before noon. Lab at 2.",
    tool: "phone_calendar", input: { action: "events", from: "Thursday" },
    back: "Desk delivery, before 12:00\nPhysics lab, 14:00 to 16:00", note: "Every calendar the phone syncs. Deleting an event asks me first.",
    shows: { title: "Thursday", line: "Desk delivery, Physics lab" },
  },
  {
    id: "messages", name: "Texts", ask: "Did the dentist text me back?", says: "Yes. Tuesday at 3 works.",
    tool: "phone_messages", input: { action: "read", from: "dentist" },
    back: "Dentist: Tuesday at 3 works.\n[hidden: this looks like a sign-in code or password message]", note: "The phone hides sign-in codes before a bot sees them.",
    shows: { title: "Dentist", line: "Tuesday at 3 works." },
  },
  {
    id: "notifications", name: "Notifications", ask: "Did my package arrive?", says: "It's at the front door.",
    tool: "phone_notifications", input: { action: "recent", app: "Parcels" },
    back: "Parcels, 11:42: Left at the front door", note: "What other apps told me, newest first. Codes stay hidden here too.",
    shows: { title: "Parcels", line: "Left at the front door" },
  },
  {
    id: "focus", name: "Do Not Disturb", ask: "Silence my phone until class is over", says: "Quiet until then.",
    tool: "phone_focus", input: { action: "set", on: true },
    back: "Do Not Disturb is on.", note: "Watch the phone's status bar.",
    shows: { title: "Do Not Disturb", line: "On" },
  },
  {
    id: "location", name: "Location", ask: "How long to campus from here?", says: "14 minutes on foot.",
    tool: "phone_location", input: { action: "here" },
    back: "A street address, right now", note: "Only when I ask something that needs it.",
    shows: { title: "14 min walk", line: "Leave by 1:45 for the lab" },
  },
  {
    id: "contacts", name: "Contacts", ask: "What's Sam's number?", says: "555 0142.",
    tool: "phone_contacts", input: { action: "search", query: "Sam" },
    back: "Sam, mobile 555 0142", note: RUNS,
    shows: { title: "Sam", line: "555 0142" },
  },
  {
    id: "open", name: "Open on phone", ask: "Send me directions to the DMV", says: "Tap it when you leave.",
    tool: "phone_open", input: { action: "directions", to: "DMV", mode: "driving" },
    back: "Sent as a notification to tap.", note: "A link, a route or a number to call.",
    shows: { title: "Directions to the DMV", line: "Tap to open in Maps" },
  },
  {
    id: "device", name: "Battery", ask: "Is my phone charged?", says: "82%, and charging.",
    tool: "phone_device", input: { action: "status" },
    back: "82%, charging, on Wi-Fi, ringer on", note: RUNS,
    shows: { title: "82%", line: "Charging" },
  },
];
