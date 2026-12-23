// Paperbird, a made-up invoicing app. Its landing page is drawn the way an agent left alone
// tends to build one, then fixed one Critly concept at a time. Each fix is a class on .pb:
//   c colour · t type · s spacing and corners · h controls you can hit · k the taste pass
// measure.mjs lints exactly this markup and paperbird.css, and the story draws the same two files.
export const FIXES = ["", "c", "c t", "c t s", "c t s h", "c t s h k"];

const icon = {
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icon[name]}</svg>`;

export function paperbird(fix) {
  const has = (key) => fix.split(" ").includes(key);
  const [type, touch, taste] = [has("t"), has("h"), has("k")];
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
      <h1>${taste ? "Get paid without chasing anyone" : `Supercharge Your <em>Invoicing</em> Workflow${emoji(" ⚡")}`}</h1>
      <p class="pb-sub">Paperbird sends the invoice, reminds the client and records the payment, so you never write another follow-up.</p>
      <div class="pb-ctas"><button class="pb-btn" type="button">${taste ? "Send your first invoice" : "Start Free Trial"}</button><button class="pb-btn pb-alt" type="button">${taste ? "See pricing" : "Book a Demo"}</button></div>
    </div>
    ${
      taste
        ? `<div class="pb-doc">
      <div class="pb-doc__top"><b>Invoice 1042</b><span>Paid</span></div>
      <p>Northwind Studio</p>
      <dl><div><dt>Brand refresh, 12 hours</dt><dd>$1,440.00</dd></div><div><dt>Logo files</dt><dd>$320.00</dd></div></dl>
      <div class="pb-doc__sum"><span>Total</span><b>$1,760.00</b></div>
      <ol><li><i></i>Sent<span>Mar 2</span></li><li><i></i>Reminder sent for you<span>Mar 5</span></li><li><i></i>Paid in full<span>Mar 6</span></li></ol>
    </div>`
        : ""
    }
  </div>
  <div class="pb-feats">
    ${card("⚡", "bolt", taste ? "Start from a past one" : "Lightning Fast Invoices", "Draft an invoice from a past one in two clicks.")}
    ${card("🔔", "bell", taste ? "Reminders on a schedule" : "Smart Reminders", "Polite follow-ups go out on day 3, 7 and 14.")}
    ${card("🔒", "lock", taste ? "Card payments built in" : "Bank-Grade Security", "Clients pay from the invoice. You see it land.")}
  </div>
</div>`;
}
