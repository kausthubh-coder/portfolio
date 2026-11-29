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
