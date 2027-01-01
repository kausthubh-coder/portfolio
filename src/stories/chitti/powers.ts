// Four of the things a bot can do on my phone (packages/core/src/phone.logic.ts in
// Chitti's repo). The messages are made up.
export type Power = {
  id: string;
  ask: string;
  says: string;
  /** What shows up on the phone itself. */
  shows: { title: string; line: string };
};

export const POWERS: Power[] = [
  { id: "alarms", ask: "Wake me at 6:30 tomorrow", says: "Set for 6:30.", shows: { title: "6:30 AM", line: "Up for the lab, set by a bot" } },
  { id: "notifications", ask: "Did my package arrive?", says: "It's at the front door.", shows: { title: "Parcels", line: "Left at the front door" } },
  { id: "messages", ask: "Did the dentist text me back?", says: "Yes. Tuesday at 3 works.", shows: { title: "Dentist", line: "Tuesday at 3 works." } },
  { id: "focus", ask: "Silence my phone until class is over", says: "Quiet until then.", shows: { title: "Do Not Disturb", line: "On" } },
];
