/* =========================================================================
   AISHVOR — site script
   - Loads the catalogue (Google Sheet via Apps Script, or data/products.json)
   - Renders header, footer, menu, search, bag drawer
   - Bag → customer details → order logged to Sheet → WhatsApp message
   ========================================================================= */
(function () {
  "use strict";
  const C = window.AISHVOR_CONFIG || {};
  const VY = (window.VY = window.VY || {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  const slug = (s) => String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const store = {
    get(k, d) { try { const v = localStorage.getItem("aishvor_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("aishvor_" + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const root = document.documentElement.dataset.root || "";
  Object.assign(VY, { $, $$, esc, inr, slug, store, root });

  /* ---------------- Icons ---------------- */
  const I = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 7h18M3 12h18M3 17h12"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    heart: '<svg class="heart" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" stroke-linejoin="round"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 8h14l-1 12H6L5 8Z" stroke-linejoin="round"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m9 6 6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m15 6-6 6 6 6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.3 4.8 4.9-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16.5 11.2c-.3-2.4-1.8-3.7-4.2-3.7-2.6 0-4.1 1.9-4.1 4.5 0 2.8 1.6 4.6 4.2 4.6 1.9 0 3.4-1 3.4-2.7 0-2.6-3.8-2.9-5.3-1.7-1.2 1 .1 2.8 1.9 2.4 2.5-.5 3.5-3 3-5.6C14.8 5.8 12.9 4 10 4.3 6.4 4.7 4.5 7.6 4.5 12c0 4.8 2.6 7.8 7.5 7.8 4.1 0 6.7-2.2 7-5.4"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.3l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.9L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 8.5h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.5L17 11h-3V9a.5.5 0 0 1 .5-.5Z" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="5.5" width="18" height="13" rx="1"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.7"/><circle cx="17" cy="17.5" r="1.7"/></svg>',
    cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.5" y="6.5" width="19" height="11" rx="1"/><circle cx="12" cy="12" r="2.5"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 9h14l-3-3M20 15H6l3 3"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3.5 13.8 10l6.7 2-6.7 2L12 20.5 10.2 14 3.5 12l6.7-2L12 3.5Z" stroke-linejoin="round"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 7-7"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/></svg>',
    check: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="24" cy="24" r="21"/><path d="m15 24.5 6 6 12-13"/></svg>',
    filter: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
  };
  VY.icons = I;

  /* ---------------- Placeholder product art (until real photos) ---------------- */
  const TONES = {
    gold: { a: "#B8914E", b: "#E6CF9C", label: "Gold tone", sw: "linear-gradient(135deg,#E9D3A1,#B8914E)" },
    silver: { a: "#8E9393", b: "#E1E3E2", label: "Silver tone", sw: "linear-gradient(135deg,#F1F2F1,#9A9F9E)" },
    rose: { a: "#B87A68", b: "#EBC6B8", label: "Rose tone", sw: "linear-gradient(135deg,#F0D2C6,#B87A68)" }
  };
  const toneOf = (t) => TONES[slug(t)] || TONES.gold;
  function art(category, tone, v) {
    const t = toneOf(tone), A = t.a, B = t.b;
    const bg = v % 2 ? "#F2EFE9" : "#ECE7DE";
    const sh = `<ellipse cx="200" cy="420" rx="120" ry="14" fill="#000" opacity=".06"/>`;
    const g = `<defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${B}"/><stop offset=".55" stop-color="${A}"/><stop offset="1" stop-color="${B}"/></linearGradient></defs>`;
    const S = `stroke="url(#m)" fill="none" stroke-linecap="round"`;
    let body = "";
    switch (slug(category)) {
      case "earrings":
        body = v % 2
          ? `<path d="M150 150v40" ${S} stroke-width="5"/><circle cx="150" cy="232" r="38" ${S} stroke-width="9"/><path d="M250 150v40" ${S} stroke-width="5"/><circle cx="250" cy="232" r="38" ${S} stroke-width="9"/>`
          : `<circle cx="140" cy="230" r="62" ${S} stroke-width="11"/><circle cx="262" cy="230" r="62" ${S} stroke-width="11"/>`;
        break;
      case "necklaces":
        body = `<path d="M70 60C90 230 150 300 200 300S310 230 330 60" ${S} stroke-width="3" stroke-dasharray="2 5"/><path d="M200 300v14" ${S} stroke-width="3"/>` +
          (v % 2 ? `<path d="M200 318l18 30-18 26-18-26z" fill="url(#m)"/>` : `<circle cx="200" cy="344" r="24" ${S} stroke-width="8"/>`);
        break;
      case "rings":
        body = `<ellipse cx="200" cy="260" rx="96" ry="40" ${S} stroke-width="14"/><ellipse cx="200" cy="248" rx="96" ry="40" ${S} stroke-width="3" opacity=".5"/>` +
          (v % 2 ? `<path d="M200 186l16 16-16 16-16-16z" fill="url(#m)"/>` : "");
        break;
      case "bracelets":
        body = `<ellipse cx="200" cy="250" rx="128" ry="62" ${S} stroke-width="${v % 2 ? 16 : 6}"/>` + (v % 2 ? "" : `<ellipse cx="200" cy="250" rx="128" ry="62" ${S} stroke-width="2" stroke-dasharray="1 9" transform="translate(0 6)"/>`);
        break;
      case "anklets":
        body = `<path d="M60 200C120 300 280 300 340 200" ${S} stroke-width="3" stroke-dasharray="2 6"/>` +
          [90, 140, 200, 260, 310].map((x, i) => `<circle cx="${x}" cy="${[238, 268, 280, 268, 238][i]}" r="${v % 2 ? 9 : 6}" fill="url(#m)"/>`).join("");
        break;
      default:
        body = `<circle cx="120" cy="250" r="44" ${S} stroke-width="9"/><path d="M200 90C210 200 240 250 290 260S350 210 360 90" ${S} stroke-width="3" stroke-dasharray="2 5"/><circle cx="290" cy="282" r="18" ${S} stroke-width="6"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">${g}<rect width="400" height="500" fill="${bg}"/>${sh}<g transform="translate(0 20)">${body}</g></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  VY.art = art;

  function imgUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/);
    if (m) return "https://lh3.googleusercontent.com/d/" + m[1] + "=w1200";
    if (/^https?:\/\//.test(u) || u.startsWith("data:")) return u;
    return root + "assets/products/" + u.replace(/^\/+/, "");
  }

  /* ---------------- Catalogue ---------------- */
  const KEYMAP = { sku: "sku", name: "name", productname: "name", category: "category", tone: "tone", finish: "tone", group: "group",
    price: "price", sellingprice: "price", mrp: "mrp", stock: "stock", badge: "badge", occasion: "occasion", style: "style",
    image1: "image1", image2: "image2", image3: "image3", image4: "image4", description: "description", basemetal: "baseMetal",
    plating: "plating", stone: "stone", closure: "closure", size: "size", sizelength: "size", weight: "weight", care: "care",
    active: "active", sort: "sort", added: "added", dateadded: "added" };
  function normalize(row) {
    const p = {};
    Object.keys(row).forEach((k) => { const key = KEYMAP[k.toLowerCase().replace(/[^a-z0-9]/g, "")] || k; p[key] = row[k]; });
    p.sku = String(p.sku || "").trim();
    p.price = Number(String(p.price).replace(/[^\d.]/g, "")) || 0;
    p.mrp = Number(String(p.mrp || "").replace(/[^\d.]/g, "")) || 0;
    p.stock = Math.max(0, parseInt(p.stock, 10) || 0);
    p.active = !/^(no|false|0|hide|hidden)$/i.test(String(p.active ?? "yes").trim());
    p.inStock = p.stock > 0;
    p.catSlug = slug(p.category);
    p.toneSlug = slug(p.tone || "gold");
    p.sort = Number(p.sort) || 999;
    const imgs = [p.image1, p.image2, p.image3, p.image4].map(imgUrl).filter(Boolean);
    p.images = imgs.length ? imgs : [art(p.category, p.tone, 0), art(p.category, p.tone, 1), art(p.category, p.tone, 2)];
    p.isPlaceholderImg = !imgs.length;
    p.off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
    p.url = root + "product.html?sku=" + encodeURIComponent(p.sku);
    return p;
  }
  let catalogue = null;
  VY.products = function () {
    if (catalogue) return catalogue;
    const cacheKey = "catalogue_v1";
    const cached = store.get(cacheKey, null);
    const fresh = (C.sheetApiUrl
      ? fetch(C.sheetApiUrl + (C.sheetApiUrl.includes("?") ? "&" : "?") + "action=products", { cache: "no-store" }).then((r) => r.json()).then((j) => j.products || j)
      : fetch(root + "data/products.json", { cache: "no-cache" }).then((r) => r.json()).then((j) => j.products || j)
    ).then((rows) => { store.set(cacheKey, { t: Date.now(), rows }); return rows; });
    const rowsP = cached && cached.rows && Date.now() - cached.t < 5 * 60 * 1000 ? Promise.resolve(cached.rows) : fresh.catch(() => (cached ? cached.rows : []));
    if (cached && cached.rows) fresh.catch(() => {}); // refresh cache in background
    catalogue = rowsP.then((rows) => rows.map(normalize).filter((p) => p.sku && p.name && p.active).sort((a, b) => a.sort - b.sort));
    return catalogue;
  };
  VY.bySku = (list, sku) => list.find((p) => p.sku === sku);

  /* ---------------- Cart / wishlist / recent ---------------- */
  const cart = {
    items: store.get("cart", []),
    save() { store.set("cart", this.items); updateCounts(); },
    add(sku, qty = 1, max = 10) {
      const it = this.items.find((i) => i.sku === sku);
      if (it) it.qty = Math.min(max, it.qty + qty); else this.items.push({ sku, qty: Math.min(max, qty) });
      this.save();
    },
    set(sku, qty) { const it = this.items.find((i) => i.sku === sku); if (it) { it.qty = qty; if (qty <= 0) this.remove(sku); else this.save(); } },
    remove(sku) { this.items = this.items.filter((i) => i.sku !== sku); this.save(); },
    clear() { this.items = []; this.save(); },
    count() { return this.items.reduce((n, i) => n + i.qty, 0); }
  };
  const wish = {
    items: store.get("wish", []),
    has(s) { return this.items.includes(s); },
    toggle(s) { this.items = this.has(s) ? this.items.filter((x) => x !== s) : [s, ...this.items]; store.set("wish", this.items); updateCounts(); return this.has(s); }
  };
  VY.cart = cart; VY.wish = wish;
  VY.addRecent = (sku) => { const r = store.get("recent", []).filter((s) => s !== sku); r.unshift(sku); store.set("recent", r.slice(0, 12)); };
  VY.recent = () => store.get("recent", []);
  function updateCounts() {
    $$("[data-cart-count]").forEach((el) => { const n = cart.count(); el.textContent = n || ""; el.dataset.n = n; });
    $$("[data-wish-count]").forEach((el) => { const n = wish.items.length; el.textContent = n || ""; el.dataset.n = n; });
    $$("[data-wish-sku]").forEach((b) => { const on = wish.has(b.dataset.wishSku); b.querySelector(".heart")?.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
  }
  VY.updateCounts = updateCounts;

  /* ---------------- Analytics ---------------- */
  VY.track = function (name, params) {
    try { if (window.gtag) window.gtag("event", name, params || {}); } catch (e) {}
  };
  (function loadAnalytics() {
    const a = C.analytics || {};
    if (a.ga4) {
      const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + a.ga4; document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", a.ga4);
    }
    if (a.cloudflareToken) {
      const s = document.createElement("script"); s.defer = true; s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.setAttribute("data-cf-beacon", JSON.stringify({ token: a.cloudflareToken })); document.head.appendChild(s);
    }
  })();

  /* ---------------- Product card ---------------- */
  VY.priceHTML = function (p, lg) {
    return `<div class="price${lg ? " price--lg" : ""}"><span class="price__now">${inr(p.price)}</span>${p.off ? `<span class="price__mrp">${inr(p.mrp)}</span><span class="price__off">${p.off}% off</span>` : ""}</div>`;
  };
  VY.card = function (p) {
    const badge = !p.inStock ? `<span class="card__badge card__badge--soldout">Sold out</span>` : p.badge ? `<span class="card__badge">${esc(p.badge)}</span>` : "";
    const img2 = p.images[1] ? `<img src="${p.images[1]}" alt="" loading="lazy" decoding="async">` : "";
    return `<article class="card${p.inStock ? "" : " is-soldout"}">
      <a href="${p.url}" class="card__media" aria-label="${esc(p.name)}, ${esc(p.tone)} tone">
        <img src="${p.images[0]}" alt="${esc(p.name)} — ${esc(p.tone)} tone" loading="lazy" decoding="async">${img2}${badge}
      </a>
      <button class="icon-btn card__wish" data-wish-sku="${esc(p.sku)}" aria-label="Save ${esc(p.name)} to wishlist" aria-pressed="false">${I.heart}</button>
      <a href="${p.url}" class="card__body">
        <span class="card__name">${esc(p.name)}</span>
        <span class="card__meta">${esc(p.tone)} tone</span>
        ${VY.priceHTML(p)}
      </a>
    </article>`;
  };

  /* ---------------- Toast ---------------- */
  let toastT;
  VY.toast = function (msg) {
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("is-on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("is-on"), 2400);
  };

  /* ---------------- Chrome: header, menu, footer ---------------- */
  const CATS = ["Earrings", "Necklaces", "Rings", "Bracelets", "Anklets", "Sets"];
  VY.CATS = CATS;
  const OCCASIONS = ["Everyday", "Work", "Evening", "Festive"];
  VY.OCCASIONS = OCCASIONS;
  const page = document.body.dataset.page || "";

  function socialLinks(cls) {
    const s = C.socials || {};
    const L = [["instagram", I.ig, "Instagram"], ["threads", I.threads, "Threads"], ["x", I.x, "X"], ["facebook", I.fb, "Facebook"], ["whatsapp", I.wa, "WhatsApp"], ["email", I.mail, "Email"]];
    return `<div class="${cls}">${L.filter(([k]) => s[k]).map(([k, ic, label]) => `<a class="icon-btn" href="${k === "email" ? "mailto:" + esc(s[k]) : esc(s[k])}" ${k === "email" ? "" : 'target="_blank" rel="noopener"'} aria-label="AISHVOR on ${label}">${ic}</a>`).join("")}</div>`;
  }

  function renderChrome() {
    const h = $("#site-header");
    if (h) {
      const ann = (C.announcements || []).map((a, i) => `<div class="announce__item${i ? "" : " is-on"}">${esc(a)}</div>`).join("");
      h.outerHTML = `${ann ? `<div class="announce" aria-live="off">${ann}</div>` : ""}
      <header class="site-header">
        <div class="container site-header__bar">
          <div class="site-header__left">
            <button class="icon-btn" data-open="menu" aria-label="Open menu" aria-controls="menu-drawer">${I.menu}</button>
            <button class="icon-btn" data-open="search" aria-label="Search">${I.search}</button>
          </div>
          <a href="${root}index.html" class="logo" aria-label="AISHVOR home">
            <img class="logo__mono" src="${root}assets/brand/aishvor-monogram.svg" alt="" width="40" height="44">
            <img class="logo__word" src="${root}assets/brand/aishvor-wordmark.svg" alt="AISHVOR" width="118" height="18">
          </a>
          <div class="site-header__right">
            <a class="icon-btn" href="${root}wishlist.html" aria-label="Wishlist">${I.heart}<span class="badge-count" data-wish-count></span></a>
            <button class="icon-btn" data-open="cart" aria-label="Open bag" aria-controls="cart-drawer">${I.bag}<span class="badge-count" data-cart-count></span></button>
          </div>
        </div>
        <nav class="desk-nav container" aria-label="Main">
          <a href="${root}shop.html">Shop all</a>
          ${CATS.map((c) => `<a href="${root}shop.html?c=${slug(c)}">${c}</a>`).join("")}
          <a href="${root}how-to-order.html">How to order</a>
          <a href="${root}about.html">Our story</a>
        </nav>
      </header>`;
      // rotate announcements
      const items = $$(".announce__item");
      if (items.length > 1) { let i = 0; setInterval(() => { items[i].classList.remove("is-on"); i = (i + 1) % items.length; items[i].classList.add("is-on"); }, 4200); }
      // mark current nav
      $$(".desk-nav a").forEach((a) => { if (a.href === location.href) a.setAttribute("aria-current", "page"); });
    }

    // Overlay + menu drawer + search + cart containers
    const shell = document.createElement("div");
    shell.innerHTML = `
      <div class="overlay" data-close></div>
      <aside class="drawer drawer--left" id="menu-drawer" aria-label="Menu" aria-hidden="true">
        <div class="drawer__head"><img src="${root}assets/brand/aishvor-wordmark.svg" alt="AISHVOR" style="height:16px"><button class="icon-btn" data-close aria-label="Close menu">${I.close}</button></div>
        <div class="drawer__body">
          <ul class="menu-list">
            <li><a href="${root}shop.html">Shop all ${I.chev}</a></li>
            ${CATS.map((c) => `<li><a href="${root}shop.html?c=${slug(c)}">${c} ${I.chev}</a></li>`).join("")}
          </ul>
          <div class="menu-group"><p class="eyebrow">Shop by occasion</p><div class="chips">${OCCASIONS.map((o) => `<a class="chip" href="${root}shop.html?o=${slug(o)}">${o}</a>`).join("")}</div></div>
          <div class="menu-group"><p class="eyebrow">Shop by price</p><div class="chips">${[599, 999, 1499].map((n) => `<a class="chip" href="${root}shop.html?max=${n}">Under ${inr(n)}</a>`).join("")}</div></div>
          <ul class="menu-list" style="margin-top:12px">
            <li><a href="${root}how-to-order.html">How to order ${I.chev}</a></li>
            <li><a href="${root}about.html">Our story ${I.chev}</a></li>
            <li><a href="${root}founder.html">Founder's story ${I.chev}</a></li>
            <li><a href="${root}care.html">Jewellery care ${I.chev}</a></li>
            <li><a href="${root}faq.html">FAQ ${I.chev}</a></li>
            <li><a href="${root}contact.html">Contact us ${I.chev}</a></li>
          </ul>
          ${socialLinks("menu-social")}
        </div>
      </aside>
      <div class="search" id="search" role="dialog" aria-modal="true" aria-label="Search products">
        <form class="search__bar" role="search" action="${root}shop.html">
          ${I.search.replace("<svg", '<svg width="20" height="20" aria-hidden="true"')}
          <label class="visually-hidden" for="search-input">Search jewellery</label>
          <input id="search-input" name="q" type="search" placeholder="Search hoops, pearls, rings…" autocomplete="off" enterkeyhint="search">
          <button type="button" class="icon-btn" data-close aria-label="Close search">${I.close}</button>
        </form>
        <div class="search__body" id="search-body"></div>
      </div>
      <aside class="drawer drawer--right" id="cart-drawer" aria-label="Your bag" aria-hidden="true">
        <div class="drawer__head"><span class="drawer__title" id="cart-title">Your bag</span><button class="icon-btn" data-close aria-label="Close bag">${I.close}</button></div>
        <div class="drawer__body" id="cart-body"></div>
        <div class="drawer__foot" id="cart-foot"></div>
      </aside>`;
    document.body.appendChild(shell);

    const f = $("#site-footer");
    if (f) {
      const s = C.seller || {};
      f.outerHTML = `<footer class="site-footer">
        <div class="container">
          <div class="site-footer__top">
            <div class="site-footer__brand">
              <img src="${root}assets/brand/aishvor-lockup-sand-transparent.svg" alt="AISHVOR — Everyday Elegance" width="150" height="152">
              <p style="opacity:.85;max-width:34ch">Refined everyday jewellery, made to be worn — not saved for later.</p>
              ${socialLinks("social")}
            </div>
            <div class="site-footer__cols">
              <div><h4>Shop</h4><ul><li><a href="${root}shop.html">Shop all</a></li>${CATS.map((c) => `<li><a href="${root}shop.html?c=${slug(c)}">${c}</a></li>`).join("")}</ul></div>
              <div><h4>Help</h4><ul><li><a href="${root}how-to-order.html">How to order</a></li><li><a href="${root}shipping.html">Shipping</a></li><li><a href="${root}returns.html">Returns &amp; exchange</a></li><li><a href="${root}care.html">Jewellery care</a></li><li><a href="${root}faq.html">FAQ</a></li></ul></div>
              <div><h4>About</h4><ul><li><a href="${root}about.html">Our story</a></li><li><a href="${root}founder.html">Founder's story</a></li><li><a href="${root}contact.html">Contact us</a></li></ul></div>
              <div><h4>Policies</h4><ul><li><a href="${root}privacy.html">Privacy policy</a></li><li><a href="${root}terms.html">Terms of use</a></li><li><a href="${root}returns.html">Refund policy</a></li><li><a href="${root}contact.html#grievance">Grievance officer</a></li></ul></div>
            </div>
          </div>
          <div class="pay-chips" aria-label="Payment methods">${(C.payments || []).map((p) => `<span>${esc(p.label)}</span>`).join("")}</div>
          <div class="site-footer__legal" style="margin-top:22px">
            <span>© ${new Date().getFullYear()} AISHVOR. All rights reserved.</span>
            <span><span class="ph">${esc(s.legalName)}</span> · <span class="ph">${esc(s.address)}</span></span>
          </div>
        </div>
      </footer>`;
    }
    if (!C.showPlaceholderMarkers) document.body.classList.add("hide-ph");
    wireChrome();
    updateCounts();
  }

  /* ---------------- Open/close panels ---------------- */
  let lastFocus = null;
  function openPanel(name) {
    lastFocus = document.activeElement;
    closeAll(true);
    const ov = $(".overlay");
    if (name === "menu") { $("#menu-drawer").classList.add("is-open"); $("#menu-drawer").setAttribute("aria-hidden", "false"); ov.classList.add("is-on"); $("#menu-drawer button").focus(); }
    if (name === "cart") { renderCart(); $("#cart-drawer").classList.add("is-open"); $("#cart-drawer").setAttribute("aria-hidden", "false"); ov.classList.add("is-on"); $("#cart-drawer .drawer__head button").focus(); VY.track("view_cart"); }
    if (name === "search") { $("#search").classList.add("is-open"); renderSearch(""); setTimeout(() => $("#search-input").focus(), 30); }
    if (name === "filters") { $("#filter-sheet")?.classList.add("is-open"); ov.classList.add("is-on"); }
    document.body.classList.add("no-scroll");
  }
  function closeAll(silent) {
    $$(".drawer.is-open,.sheet.is-open,.search.is-open").forEach((d) => { d.classList.remove("is-open"); d.setAttribute("aria-hidden", "true"); });
    $(".overlay")?.classList.remove("is-on");
    document.body.classList.remove("no-scroll");
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  VY.openPanel = openPanel; VY.closeAll = closeAll;

  function wireChrome() {
    document.addEventListener("click", (e) => {
      const o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); openPanel(o.dataset.open); return; }
      if (e.target.closest("[data-close]")) { e.preventDefault(); closeAll(); return; }
      const w = e.target.closest("[data-wish-sku]");
      if (w) { e.preventDefault(); const on = wish.toggle(w.dataset.wishSku); VY.toast(on ? "Saved to your wishlist" : "Removed from wishlist"); if (on) VY.track("add_to_wishlist", { item_id: w.dataset.wishSku }); }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
    const input = $("#search-input");
    let t; input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => renderSearch(input.value), 120); });
  }

  /* ---------------- Search ---------------- */
  VY.match = function (p, q) {
    const hay = [p.name, p.category, p.tone, p.style, p.occasion, p.stone, p.description, p.sku].join(" ").toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w.replace(/s$/, "")));
  };
  async function renderSearch(q) {
    const body = $("#search-body"); const list = await VY.products(); q = q.trim();
    if (!q) {
      body.innerHTML = `<p class="eyebrow">Popular searches</p><div class="chips" style="margin-bottom:24px">${["Hoops", "Pearl", "Studs", "Pendant", "Adjustable ring", "Anklet", "Silver"].map((s) => `<a class="chip" href="${root}shop.html?q=${encodeURIComponent(s)}">${s}</a>`).join("")}</div>
        <p class="eyebrow">Categories</p><div class="chips">${CATS.map((c) => `<a class="chip" href="${root}shop.html?c=${slug(c)}">${c}</a>`).join("")}</div>`;
      return;
    }
    const res = list.filter((p) => VY.match(p, q));
    body.innerHTML = res.length
      ? `<p class="fine">${res.length} result${res.length > 1 ? "s" : ""}</p>${res.slice(0, 8).map((p) => `<a class="search-result" href="${p.url}"><img src="${p.images[0]}" alt=""><span><span style="display:block;font-size:14px">${esc(p.name)}</span><span class="fine">${esc(p.tone)} tone · ${esc(p.category)}</span></span><span class="price__now" style="font-size:14px">${inr(p.price)}</span></a>`).join("")}
         ${res.length > 8 ? `<a class="btn btn--outline btn--block" style="margin-top:16px" href="${root}shop.html?q=${encodeURIComponent(q)}">See all ${res.length}</a>` : ""}`
      : `<div class="empty">No matches for “${esc(q)}”. Try “hoops” or “pendant”.</div>`;
  }

  /* ---------------- Cart drawer ---------------- */
  let cartView = "bag";
  const shippingFor = (sub) => (sub === 0 || sub >= (C.freeShippingThreshold || Infinity) ? 0 : C.shippingFee || 0);
  async function cartLines() {
    const list = await VY.products();
    return cart.items.map((i) => ({ ...i, p: VY.bySku(list, i.sku) })).filter((l) => l.p);
  }
  async function renderCart() {
    const body = $("#cart-body"), foot = $("#cart-foot"), title = $("#cart-title");
    const lines = await cartLines();
    // drop items no longer sold
    if (lines.length !== cart.items.length) { cart.items = cart.items.filter((i) => lines.some((l) => l.sku === i.sku)); cart.save(); }
    const sub = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const ship = shippingFor(sub);
    const blocked = lines.some((l) => !l.p.inStock || l.qty > l.p.stock);

    if (cartView === "done") return; // done view is rendered by placeOrder()
    if (!lines.length) {
      cartView = "bag"; title.textContent = "Your bag";
      body.innerHTML = `<div class="cart-empty">${I.bag.replace("<svg", '<svg width="64" height="64"')}<h3 class="h3" style="margin-bottom:8px">Your bag is empty</h3><p class="fine" style="margin-bottom:20px">Everyday pieces, ready when you are.</p><a class="btn btn--primary" href="${root}shop.html">Shop jewellery</a></div>`;
      foot.innerHTML = ""; foot.hidden = true; return;
    }
    foot.hidden = false;

    if (cartView === "bag") {
      title.textContent = `Your bag (${cart.count()})`;
      const thr = C.freeShippingThreshold || 0;
      const meter = thr ? `<div class="ship-meter">${sub >= thr ? "You've unlocked <b>free shipping</b>." : `Add <b>${inr(thr - sub)}</b> more for free shipping.`}<div class="ship-meter__bar"><span style="width:${Math.min(100, (sub / thr) * 100)}%"></span></div></div>` : "";
      body.innerHTML = meter + lines.map((l) => {
        const max = Math.min(10, l.p.stock);
        const warn = !l.p.inStock ? "Sold out — please remove to continue." : l.qty > l.p.stock ? `Only ${l.p.stock} left — reduce quantity to continue.` : "";
        return `<div class="line" data-sku="${esc(l.sku)}">
          <a href="${l.p.url}"><img class="line__img" src="${l.p.images[0]}" alt=""></a>
          <div>
            <a class="line__name" href="${l.p.url}">${esc(l.p.name)}</a>
            <div class="line__meta">${esc(l.p.tone)} tone · ${inr(l.p.price)}</div>
            <div class="line__row">
              <div class="qty" role="group" aria-label="Quantity"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><input type="number" inputmode="numeric" value="${l.qty}" min="1" max="${max}" aria-label="Quantity" readonly><button type="button" data-q="1" aria-label="Increase quantity" ${l.qty >= max ? "disabled" : ""}>+</button></div>
              <span class="price__now">${inr(l.p.price * l.qty)}</span>
            </div>
            <button class="line__remove" data-remove>Remove</button>
            ${warn ? `<div class="line__warn">${warn}</div>` : ""}
          </div></div>`;
      }).join("");
      foot.innerHTML = `<div class="totals"><div><span>Subtotal</span><span>${inr(sub)}</span></div><div><span>Shipping</span><span>${ship ? inr(ship) : "Free"}</span></div><div class="grand"><span>Total</span><span>${inr(sub + ship)}</span></div></div>
        <button class="btn btn--primary btn--block" data-checkout ${blocked ? "disabled" : ""}>Continue to order</button>
        <p class="fine center" style="margin:10px 0 0">You'll confirm on WhatsApp · Pay by UPI or Cash on Delivery</p>`;
      body.onclick = (e) => {
        const line = e.target.closest(".line"); if (!line) return;
        const sku = line.dataset.sku, it = cart.items.find((i) => i.sku === sku), p = lines.find((l) => l.sku === sku).p;
        if (e.target.closest("[data-remove]")) { cart.remove(sku); renderCart(); return; }
        const q = e.target.closest("[data-q]");
        if (q) { const n = it.qty + Number(q.dataset.q); if (n < 1) cart.remove(sku); else cart.set(sku, Math.min(n, Math.min(10, p.stock))); renderCart(); }
      };
      foot.onclick = (e) => { if (e.target.closest("[data-checkout]")) { cartView = "details"; renderCart(); VY.track("begin_checkout", { value: sub + ship, currency: "INR" }); } };
      return;
    }

    if (cartView === "details") {
      title.textContent = "Delivery details";
      const d = store.get("customer", {});
      const pay = C.payments || [];
      body.innerHTML = `<button class="back-link" data-back>${I.back} Back to bag</button>
        <div class="order-summary-mini" style="margin-top:10px"><span>${cart.count()} item${cart.count() > 1 ? "s" : ""}</span><b>${inr(sub + ship)}</b></div>
        <form class="form" id="order-form" novalidate>
          <div class="field"><label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name" required value="${esc(d.name)}"><span class="field__err">Please enter your name.</span></div>
          <div class="field"><label for="f-phone">Mobile number (WhatsApp)</label><input id="f-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" placeholder="10-digit mobile" required value="${esc(d.phone)}"><span class="field__err">Enter a valid 10-digit Indian mobile number.</span></div>
          <div class="field"><label for="f-address">House / flat, street, area</label><textarea id="f-address" name="address" autocomplete="street-address" required>${esc(d.address)}</textarea><span class="field__err">Please enter your full address.</span></div>
          <div class="field"><label for="f-landmark">Landmark (optional)</label><input id="f-landmark" name="landmark" value="${esc(d.landmark)}"></div>
          <div class="field-row">
            <div class="field"><label for="f-pin">Pincode</label><input id="f-pin" name="pincode" inputmode="numeric" autocomplete="postal-code" maxlength="6" required value="${esc(d.pincode)}"><span class="field__err">6-digit pincode.</span></div>
            <div class="field"><label for="f-city">City</label><input id="f-city" name="city" autocomplete="address-level2" required value="${esc(d.city)}"><span class="field__err">Enter city.</span></div>
          </div>
          <div class="field"><label for="f-state">State</label><select id="f-state" name="state" autocomplete="address-level1" required><option value="">Select state</option>${STATES.map((s) => `<option${d.state === s ? " selected" : ""}>${s}</option>`).join("")}</select><span class="field__err">Select your state.</span></div>
          <fieldset class="field" style="border:0;padding:0;margin:0"><legend style="font-size:13px;font-weight:500;margin-bottom:6px">Payment</legend>
            <div class="radio-cards">${pay.map((p, i) => `<label class="radio-card"><input type="radio" name="payment" value="${esc(p.id)}" ${(d.payment ? d.payment === p.id : i === 0) ? "checked" : ""}><b>${esc(p.label)}</b><span class="fine">${esc(p.note)}</span></label>`).join("")}</div>
          </fieldset>
          <div class="field"><label for="f-note">Note (optional)</label><input id="f-note" name="note" placeholder="Gift message, preferred delivery time…"></div>
          <p class="fine">We use these details only to deliver your order. See our <a href="${root}privacy.html" style="text-decoration:underline">privacy policy</a>.</p>
        </form>`;
      foot.innerHTML = `<button class="btn btn--wa btn--block" data-place>${I.wa.replace("<svg", '<svg width="20" height="20"')} Send order on WhatsApp</button>
        <p class="fine center" style="margin:10px 0 0">WhatsApp opens with your order ready — just tap send.</p>`;
      body.onclick = (e) => { if (e.target.closest("[data-back]")) { cartView = "bag"; renderCart(); } };
      // live-sanitise numeric fields
      ["f-phone", "f-pin"].forEach((id) => $("#" + id).addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, ""); }));
      foot.onclick = (e) => { if (e.target.closest("[data-place]")) placeOrder(lines, sub, ship); };
    }
  }
  VY.renderCart = renderCart;
  VY.openCart = () => { cartView = "bag"; openPanel("cart"); };
  VY.openCheckout = () => { cartView = "details"; openPanel("cart"); };

  const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

  function validate(form) {
    let ok = true, first = null;
    const rules = {
      name: (v) => v.trim().length >= 2,
      phone: (v) => /^[6-9]\d{9}$/.test(v),
      address: (v) => v.trim().length >= 8,
      pincode: (v) => /^[1-9]\d{5}$/.test(v),
      city: (v) => v.trim().length >= 2,
      state: (v) => !!v
    };
    Object.entries(rules).forEach(([n, fn]) => {
      const el = form.elements[n], fld = el.closest(".field"), good = fn(el.value);
      fld.classList.toggle("is-invalid", !good); el.setAttribute("aria-invalid", !good);
      if (!good) { ok = false; first = first || el; }
    });
    if (first) first.focus();
    return ok;
  }

  function newOrderId() {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X");
    return `AV-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${rnd}`;
  }

  function placeOrder(lines, sub, ship) {
    const form = $("#order-form");
    if (!validate(form)) { VY.toast("Please check the highlighted fields"); return; }
    const f = Object.fromEntries(new FormData(form).entries());
    store.set("customer", { name: f.name, phone: f.phone, address: f.address, landmark: f.landmark, pincode: f.pincode, city: f.city, state: f.state, payment: f.payment });
    const id = newOrderId();
    const payLabel = ((C.payments || []).find((p) => p.id === f.payment) || {}).label || f.payment;
    const codFee = f.payment === "COD" ? C.codFee || 0 : 0;
    const total = sub + ship + codFee;
    const order = {
      orderId: id, createdAt: new Date().toISOString(),
      items: lines.map((l) => ({ sku: l.sku, name: l.p.name, tone: l.p.tone, qty: l.qty, price: l.p.price })),
      subtotal: sub, shipping: ship, codFee, total, payment: f.payment,
      customer: { name: f.name.trim(), phone: f.phone, address: f.address.trim(), landmark: (f.landmark || "").trim(), pincode: f.pincode, city: f.city.trim(), state: f.state },
      note: (f.note || "").trim(), page: location.href
    };

    // 1) Log the order to the Google Sheet (fire-and-forget; survives page change)
    if (C.sheetApiUrl) {
      const body = JSON.stringify({ action: "order", order });
      try { fetch(C.sheetApiUrl, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body }); }
      catch (e) { try { navigator.sendBeacon(C.sheetApiUrl, new Blob([body], { type: "text/plain" })); } catch (e2) {} }
    }

    // 2) Build WhatsApp message
    const L = [];
    L.push("Hi AISHVOR! I'd like to place an order.");
    L.push("", "Order ID: " + id, "");
    order.items.forEach((it, i) => L.push(`${i + 1}. ${it.name} (${it.tone} tone) x ${it.qty} = ${inr(it.price * it.qty)}  [${it.sku}]`));
    L.push("", "Subtotal: " + inr(sub), "Shipping: " + (ship ? inr(ship) : "Free"));
    if (codFee) L.push("COD fee: " + inr(codFee));
    L.push("Total: " + inr(total), "Payment: " + payLabel, "");
    L.push("Name: " + order.customer.name, "Phone: " + order.customer.phone);
    L.push("Address: " + order.customer.address + (order.customer.landmark ? ", near " + order.customer.landmark : "") + ", " + order.customer.city + ", " + order.customer.state + " - " + order.customer.pincode);
    if (order.note) L.push("Note: " + order.note);
    const waUrl = "https://wa.me/" + String(C.whatsappNumber || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(L.join("\n"));

    VY.track("whatsapp_order", { value: total, currency: "INR", transaction_id: id, items: order.items.map((i) => ({ item_id: i.sku, item_name: i.name, quantity: i.qty, price: i.price })) });
    store.set("lastOrder", { id, waUrl, total, at: Date.now() });

    // 3) Open WhatsApp (synchronously inside the tap so it isn't blocked)
    const w = window.open(waUrl, "_blank", "noopener");
    if (!w) setTimeout(() => { location.href = waUrl; }, 50);

    // 4) Show confirmation and clear the bag
    cart.clear();
    cartView = "done";
    $("#cart-title").textContent = "Order created";
    $("#cart-body").innerHTML = `<div class="done">${I.check}<p class="eyebrow" style="margin-top:8px">Your order ID</p><div class="order-id">${id}</div>
      <p>We've opened WhatsApp with your order. <b>Tap send</b> and we'll confirm availability and payment there.</p>
      <p class="fine">Didn't open? Use the button below.</p></div>`;
    $("#cart-foot").innerHTML = `<a class="btn btn--wa btn--block" href="${waUrl}" target="_blank" rel="noopener">${I.wa.replace("<svg", '<svg width="20" height="20"')} Open WhatsApp again</a>
      <button class="btn btn--outline btn--block" style="margin-top:10px" data-close-done>Continue shopping</button>`;
    $("#cart-foot").onclick = (e) => { if (e.target.closest("[data-close-done]")) { cartView = "bag"; closeAll(); } };
  }

  /* ---------------- Boot ---------------- */
  document.addEventListener("DOMContentLoaded", () => {
    renderChrome();
    // closing the drawer after a completed order resets it
    document.addEventListener("click", (e) => { if (cartView === "done" && e.target.closest("[data-close]")) cartView = "bag"; });
    VY.products().then(() => { if (typeof VY.onReady === "function") VY.onReady(); });
  });
})();
