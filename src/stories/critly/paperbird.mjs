// Paperbird, a made-up invoicing app. Its landing page is drawn the way an agent left alone
// tends to build one, then fixed one Critly concept at a time. Each fix is a class on .pb:
//   c colour · t type · s spacing and corners · h controls you can hit
// The last state is k, the taste pass: the same product with a direction of its own.
// measure.mjs lints exactly this markup and paperbird.css, and the story draws the same two files.
export const FIXES = ["", "c", "c t", "c t s", "c t s h", "k"];

const icon = {
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icon[name]}</svg>`;

// An invoice folded into a bird. The near wing is the invoice's own page, so it carries the text.
const bird = `<svg class="pb-bird" viewBox="0 0 720 520" aria-hidden="true">
  <defs><linearGradient id="pb-page" x1="140" y1="70" x2="375" y2="325" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#f1e8d0"/></linearGradient></defs>
  <path fill="#f3e6c1" d="M392 262 516 8l-36 262z"/><path fill="#d9c48d" d="m516 8 96 74-132 188z"/>
  <path fill="#fbf3dc" d="M270 380 34 474l176-8z"/><path fill="#cdb67b" d="m270 380-60 86 214 6z"/>
  <path fill="#fffaec" d="m480 270 138-74-128 172z"/><path fill="#e6d5a6" d="M490 368 618 196 424 472z"/>
  <path fill="#cdb67b" d="m618 196 88 40-104 28z"/>
  <path fill="#ead9ab" d="M270 380 480 270 424 472z"/><path fill="#f6ebcb" d="m480 270 10 98-66 104z"/>
  <path fill="url(#pb-page)" d="M30 130 250 10l230 260-210 110z"/><path fill="#ead9ab" d="m30 130 44 80 196 170z"/>
  <g transform="matrix(.88 -.48 .677 .735 30 130)" font-size="17">
    <text class="pb-bird__b" font-size="25" x="26" y="42">Invoice 1042</text><text x="26" y="64">Northwind Studio</text>
    <path stroke="#17150e" stroke-opacity=".18" d="M26 84h198M26 156h198"/>
    <text x="26" y="112">Brand refresh</text><text x="224" y="112" text-anchor="end">1,440</text>
    <text x="26" y="138">Logo files</text><text x="224" y="138" text-anchor="end">320</text>
    <text class="pb-bird__sum" font-size="44" x="224" y="204" text-anchor="end">$1,760</text>
  </g>
</svg>`;

const day = (n, title, text) => `<li class="pb-d${n}"><i></i><b>${title}</b><span>${text}</span></li>`;

const finished = `<div class="pb k">
  ${bird}
  <div class="pb-nav">
    <div class="pb-brand"><svg viewBox="0 0 26 22" aria-hidden="true"><path d="M0 14 10 0l4 11 12-3-10 13z"/></svg>Paperbird</div>
    <div class="pb-links"><a href="#h">How it works</a><a href="#p">Pricing</a><a href="#l">Log in</a></div>
  </div>
  <div class="pb-pitch">
    <h1>Never write “just following up” again</h1>
    <p>Paperbird sends your invoice, nudges the client for you, and stops the moment they pay.</p>
    <button class="pb-go" type="button">Send your first invoice</button>
  </div>
  <div class="pb-days"><u></u><u></u><ol>
    ${day(0, "Day 0", "Invoice sent")}${day(3, "Day 3", "A polite nudge")}${day(7, "Day 7", "A firmer one")}${day(9, "Day 9", "Paid, $1,760")}${day(14, "Day 14", "Never needed")}
  </ol></div>
</div>`;

export function paperbird(fix) {
  const has = (key) => fix.split(" ").includes(key);
  if (has("k")) return finished;
  const [type, touch] = [has("t"), has("h")];
  const emoji = (mark) => (type ? "" : mark);
  const named = (label) => (touch ? ` aria-label="${label}"` : "");
  const card = (mark, name, title, body) =>
    `<div class="pb-card"><div class="pb-inner"><div class="pb-ico">${type ? svg(name) : mark}</div><h3>${title}</h3><p>${body}</p></div></div>`;
  return `<div class="pb ${fix}">
  <div class="pb-glow"></div>
  <div class="pb-promo"><span>${emoji("🎉 ")}Launch week: 20% off every plan</span><button class="pb-x" type="button"${named("Dismiss")}>${svg("close")}</button></div>
  <div class="pb-nav">
    <div class="pb-brand"><i></i>Paperbird</div>
    <div class="pb-links"><a href="#f">Features</a><a href="#p">Pricing</a><a href="#c">Customers</a><a href="#d">Docs</a></div>
    <div class="pb-navbtns"><button class="pb-btn pb-alt" type="button">Log in</button><button class="pb-btn pb-start" type="button">Get Started${emoji(" 🚀")}</button><button class="pb-menu" type="button"${named("Menu")}>${svg("menu")}</button></div>
  </div>
  <div class="pb-hero">
    <div class="pb-pitch">
      <div class="pb-badge">${emoji("✨ ")}New: invoices that chase themselves</div>
      <h1>Supercharge Your <em>Invoicing</em> Workflow${emoji(" ⚡")}</h1>
      <p class="pb-sub">Paperbird sends the invoice, reminds the client and records the payment, so you never write another follow-up.</p>
      <div class="pb-ctas"><button class="pb-btn" type="button">Start Free Trial</button><button class="pb-btn pb-alt" type="button">Book a Demo</button></div>
    </div>
  </div>
  <div class="pb-feats">
    ${card("⚡", "bolt", "Lightning Fast Invoices", "Draft an invoice from a past one in two clicks.")}
    ${card("🔔", "bell", "Smart Reminders", "Polite follow-ups go out on day 3, 7 and 14.")}
    ${card("🔒", "lock", "Bank-Grade Security", "Clients pay from the invoice. You see it land.")}
  </div>
</div>`;
}
