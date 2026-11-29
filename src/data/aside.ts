type Capture = {
  file: string;
  alt: string;
  caption: string;
  pins?: { number: number; x: number; y: number; target: string; label: string }[];
};

type Bug = {
  id: string;
  severity: "high" | "medium" | "low";
  title: string;
  result: string;
  steps: string[];
  expected: string;
  observed: string;
  captures?: Capture[];
};

export const asideBugs: Bug[] = [
  {
    id: "removed-attachment",
    severity: "high",
    title: "removed page context comes back",
    result: "2 of 2 trials",
    steps: [
      "Open Ask Aside on a web page and type a draft.",
      "Remove the attached page from the draft.",
      "Switch to another tab, then switch back.",
    ],
    expected: "The draft stays intact and the page stays removed.",
    observed: "Aside kept the draft and reattached the page both times. A user could submit the draft with context they meant to exclude. I left the test drafts unsent.",
  },
  {
    id: "tab-focus",
    severity: "medium",
    title: "switching tabs moves typing into the draft",
    result: "2 of 2 trials",
    steps: [
      "Leave Ask Aside open and click a different browser tab.",
      "Type a letter without clicking the AI draft.",
    ],
    expected: "Switching the browser tab leaves the draft untouched.",
    observed: "The next letter went into the draft on both tab switches. In the capture, z was added to “Windows QA draft one.”",
    captures: [{
      file: "tab-switch-draft",
      alt: "Ask Aside draft reading Windows QA draft onez after switching browser tabs",
      caption: "the next letter lands in the AI draft",
      pins: [{ number: 1, x: 66, y: 45, target: "tab-focus-observed", label: "the letter z appended to the draft" }],
    }],
  },
  {
    id: "navigation-focus",
    severity: "medium",
    title: "opening a url can move typing into the draft",
    result: "1 of 3 trials",
    steps: [
      "With Ask Aside open, press Ctrl+T.",
      "Enter a URL in the center Search field and press Enter.",
      "After the page loads, type a letter.",
    ],
    expected: "The site loads and typing stays outside the AI draft.",
    observed: "The site loaded normally. The next letter went into the AI draft in one of three trials. In the panel-closed comparison, focus stayed on the page.",
    captures: [{
      file: "navigation-draft",
      alt: "Ask Aside composer containing only the letter q after navigating to a URL",
      caption: "q appears in the draft after the page loads",
    }],
  },
  {
    id: "unnamed-switches",
    severity: "medium",
    title: "four settings switches lack accessible names",
    result: "4 unnamed controls",
    steps: [
      "Open General in Settings and inspect the switches in the Windows accessibility tree.",
      "In Security & Privacy, inspect the Help improve Aside switch.",
    ],
    expected: "Each switch exposes its visible label to assistive technology.",
    observed: "Auto Picture-in-Picture, Screenshot, Spell check, and Help improve Aside had unnamed switch nodes. The adjacent ad-blocking control exposed a name.",
    captures: [
      { file: "general-unnamed-switches", alt: "General settings with visible labels for Picture-in-Picture, Screenshot, and Spell check", caption: "three switches in general settings" },
      { file: "privacy-switch-labels", alt: "Security and Privacy settings with the Help improve Aside row visible", caption: "help improve aside in privacy settings" },
    ],
  },
  {
    id: "new-tab-focus-trap",
    severity: "medium",
    title: "keyboard focus can't leave the new tab field",
    result: "2 of 2 trials on macOS",
    steps: [
      "Open a new Incognito tab and type in the center field.",
      "Press Tab twice so Ask is selected and its controls appear.",
      "Press Shift+Tab, Escape, Tab and Shift+Tab, then type !.",
    ],
    expected: "Tab moves focus out of the field to the Ask controls, the way it does in any web form.",
    observed: "Tab and Shift+Tab only flip between Search and Ask. Escape keeps focus in the field, the ! lands in the draft, and Sign in, Skip confirmation and the model picker never get focus. A keyboard-only user can't change the confirmation setting before sending.",
    captures: [{
      file: "mac-focus-trap",
      alt: "New Tab in Ask mode with keyboard focus check! typed in the field and the Ask controls below it",
      caption: "after shift+tab, escape and tab, typing still goes into the field",
      pins: [
        { number: 1, x: 32, y: 47, target: "new-tab-focus-trap-observed", label: "the ! typed after trying to leave the field" },
        { number: 2, x: 24, y: 71, target: "new-tab-focus-trap-observed", label: "Ask controls the keyboard never reaches" },
      ],
    }],
  },
  {
    id: "ads-privacy-link",
    severity: "medium",
    title: "ads privacy opens the wrong settings page",
    result: "2 of 2 trials on macOS",
    steps: [
      "Open Settings, then Security & Privacy.",
      "Click Ads privacy, described as “Manage ad topics, site-suggested ads, and ad measurement.”",
    ],
    expected: "A page with the ad topic, site-suggested ad and ad measurement controls.",
    observed: "A new tab opens Chromium’s own settings at “You and Aside.” The link points to chrome://settings/adPrivacy, but the tab lands on chrome://settings/ and none of the ad controls are there. The page also switches from Aside’s dark settings to Chromium’s light ones.",
    captures: [
      {
        file: "mac-ads-privacy-link",
        alt: "Aside Security and Privacy settings with the Ads privacy row",
        caption: "the ads privacy row in aside settings",
        pins: [{ number: 1, x: 84, y: 75, target: "ads-privacy-link-observed", label: "the Ads privacy link" }],
      },
      {
        file: "mac-ads-privacy-opens",
        alt: "Chromium settings in a light theme showing You and Aside instead of ad controls",
        caption: "where it lands",
        pins: [{ number: 2, x: 32, y: 11, target: "ads-privacy-link-observed", label: "the You and Aside page instead of ad controls" }],
      },
    ],
  },
  {
    id: "tab-search-shortcut",
    severity: "low",
    title: "ctrl+w fails after closing tab search",
    result: "2 of 2 trials",
    steps: [
      "Open Tab Search from the sidebar and enter a query.",
      "Press Escape, then press Ctrl+W.",
    ],
    expected: "Escape closes Tab Search and Ctrl+W closes the current tab.",
    observed: "All four test tabs stayed open both times. Clicking the page restored Ctrl+W and closed the active tab.",
    captures: [
      { file: "tab-search-escape-ctrl-w-ignored", alt: "Four test tabs remain after Escape and Ctrl+W", caption: "after escape and ctrl+w" },
      { file: "tab-search-ctrl-w-page-focus-control", alt: "Three test tabs remain after clicking the page and pressing Ctrl+W", caption: "after clicking the page and pressing ctrl+w" },
    ],
  },
  {
    id: "settings-search",
    severity: "low",
    title: "settings search can't find the split tab shortcuts",
    result: "2 of 2 trials on macOS",
    steps: [
      "Open Settings, then Appearance, and scroll to Keyboard shortcuts.",
      "Find “Split tabs (side by side)” and “Split tabs (stacked).”",
      "Type Split tabs in the Settings search field.",
    ],
    expected: "Search lists both shortcuts, or a result that scrolls to them.",
    observed: "The menu says “No settings found” while both rows are on screen. Searching “Keyboard shortcuts” does find the section.",
    captures: [{
      file: "mac-split-search-empty",
      alt: "Settings search showing No settings found above a list that includes both split tab shortcuts",
      caption: "no results, with the matches visible below",
      pins: [
        { number: 1, x: 12, y: 16, target: "settings-search-observed", label: "No settings found" },
        { number: 2, x: 37, y: 85, target: "settings-search-observed", label: "the matching shortcut rows" },
      ],
    }],
  },
  {
    id: "narrow-window",
    severity: "low",
    title: "the ask aside close icon maximizes a narrow window",
    result: "2 of 2 trials at 702 px",
    steps: [
      "Open the vertical tab strip and Ask Aside.",
      "Shrink the restored window to about 702 pixels across the capture.",
      "Click the visible Ask Aside close icon.",
    ],
    expected: "The controls stay separate and the icon closes the panel.",
    observed: "The address and title overlapped, the composer clipped, and clicking the icon maximized the window in both trials. At full width, the icon closed the panel.",
    captures: [
      {
        file: "narrow-toolbar",
        alt: "Narrow Aside window where the domain overlaps the title near the Windows controls",
        caption: "both panels open at 702 px",
        pins: [{ number: 1, x: 38, y: 34, target: "narrow-window-observed", label: "overlapping address and page title" }],
      },
      { file: "wide-window-toolbar-control", alt: "Wide Aside toolbar where the panel close and Windows controls have distinct positions", caption: "full width, with separate control positions" },
    ],
  },
];

// Measured from the screenshots with the WCAG formula. "fix" is the smallest white
// alpha over the same surface that passes, rounded to Aside's own tokens.
export type ContrastRow = { where: string; sample: string; fg: string; bg: string; ratio: number; needs: number; fix: string; fixFg: string };

export const asideContrast: ContrastRow[] = [
  { where: "settings search placeholder (mac)", sample: "Search..", fg: "#545454", bg: "#1e1e1e", ratio: 2.2, needs: 4.5, fix: "55% white, the existing muted token", fixFg: "#949494" },
  { where: "new tab and composer placeholder", sample: "Search or type a URL", fg: "#5e5e5e", bg: "#2b2b2b", ratio: 2.18, needs: 4.5, fix: "55% white instead of 25%", fixFg: "#9e9e9e" },
  { where: "sidebar section labels (windows)", sample: "Bookmarks", fg: "#838383", bg: "#2d2d2d", ratio: 3.63, needs: 4.5, fix: "55% white, like the rows below them", fixFg: "#9e9e9e" },
  { where: "page title in the toolbar (mac)", sample: "Example Domain", fg: "#787878", bg: "#222222", ratio: 3.6, needs: 4.5, fix: "55% white, matching the domain", fixFg: "#949494" },
  { where: "suggested task descriptions (windows)", sample: "Ask Aside to learn from your context", fg: "#818181", bg: "#1b1b1b", ratio: 4.42, needs: 4.5, fix: "55% white", fixFg: "#909090" },
  { where: "keyboard focus ring (the --ring token)", sample: "focus", fg: "#3c3c3c", bg: "#2b2b2b", ratio: 1.28, needs: 3, fix: "40% white", fixFg: "#7f7f7f" },
];
