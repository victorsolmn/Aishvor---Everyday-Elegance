/* AISHVOR — per-page renderers (home, shop, product, wishlist) */
(function () {
  "use strict";
  const VY = window.VY, C = window.AISHVOR_CONFIG || {};
  const { $, $$, esc, inr, slug, root } = VY;
  const page = document.body.dataset.page;

  VY.onReady = async function () {
    const list = await VY.products();
    ({ home, shop, product, wishlist }[page] || (() => {}))(list);
    VY.updateCounts();
  };

  /* ---------------- Home ---------------- */
  function home(list) {
    const cats = $("#home-cats");
    // only show categories that have products (all of them while the catalogue is empty)
    const has = VY.CATS.filter((c) => list.some((x) => x.category === c));
    if (cats) cats.innerHTML = (has.length ? has : VY.CATS).map((c, i) => {
      const p = list.find((x) => x.category === c && !x.isPlaceholderImg);
      const img = p ? p.images[0] : VY.art(c, i % 3 === 1 ? "Silver" : "Gold", i);
      return `<a class="cat-tile" href="${root}shop.html?c=${slug(c)}"><div class="cat-tile__img"><img src="${img}" alt="" loading="lazy"></div><div class="cat-tile__label">${c}</div></a>`;
    }).join("");

    const best = $("#home-best");
    if (best) {
      let b = list.filter((p) => /best/i.test(p.badge) && p.inStock);
      if (b.length < 4) b = b.concat(list.filter((p) => p.inStock && !b.includes(p))).slice(0, 8);
      best.innerHTML = b.slice(0, 8).map(VY.card).join("");
    }
    const nw = $("#home-new");
    if (nw) {
      const n = [...list].sort((a, b) => String(b.added).localeCompare(String(a.added)) || b.sort - a.sort).filter((p) => p.inStock);
      nw.innerHTML = n.slice(0, window.innerWidth >= 1100 ? 8 : 4).map(VY.card).join("");
    }
    $$("[data-occ-art]").forEach((el, i) => { el.innerHTML = `<img class="tile__art" src="${VY.art(el.dataset.occArt, i % 2 ? "Silver" : "Gold", i)}" alt="" style="position:absolute;left:0;right:0;top:-12%;width:100%;height:80%;object-fit:cover;opacity:.5">`; });
    recent(list);
  }

  function recent(list, exclude) {
    const wrap = $("#recent"); if (!wrap) return;
    const items = VY.recent().filter((s) => s !== exclude).map((s) => VY.bySku(list, s)).filter(Boolean).slice(0, 8);
    if (!items.length) { wrap.hidden = true; return; }
    wrap.hidden = false; $("#recent-rail").innerHTML = items.map(VY.card).join("");
  }

  /* ---------------- Shop / collection ---------------- */
  const SORTS = { featured: "Featured", new: "New arrivals", "price-asc": "Price: low to high", "price-desc": "Price: high to low" };
  const PRICES = [[0, 599, "Under ₹599"], [600, 999, "₹600 – ₹999"], [1000, 1499, "₹1,000 – ₹1,499"], [1500, 99999, "₹1,500 & above"]];

  function shop(list) {
    const params = new URLSearchParams(location.search);
    const state = {
      c: params.get("c") || "", o: params.get("o") || "", t: params.get("t") || "",
      p: params.get("p") || (params.get("max") ? "max" + params.get("max") : ""),
      q: params.get("q") || "", sort: params.get("sort") || "featured", stock: params.get("stock") === "1"
    };
    const PAGE = 12; let shown = PAGE;
    function renderHead() {
      const catName = VY.CATS.find((c) => slug(c) === state.c);
      const title = state.q ? `Results for “${state.q}”` : catName || (state.o ? `${cap(state.o)} edit` : "All jewellery");
      $("#shop-title").textContent = title;
      document.title = `${title} · AISHVOR — Everyday Elegance`;
      $("#crumb-current").textContent = title;
      $("#shop-lead").textContent = catName ? LEADS[state.c] || "" : state.q ? "" : "Everyday pieces in gold, silver and rose tones — light, refined and made to be worn.";
      $("#cat-chips").innerHTML = [`<a class="chip${!state.c ? " is-on" : ""}" href="${root}shop.html">All</a>`]
        .concat(VY.CATS.map((c) => `<a class="chip${state.c === slug(c) ? " is-on" : ""}" href="${root}shop.html?c=${slug(c)}">${c}</a>`)).join("");
    }
    renderHead();

    // sort
    const sel = $("#sort");
    sel.innerHTML = Object.entries(SORTS).map(([k, v]) => `<option value="${k}"${state.sort === k ? " selected" : ""}>${v}</option>`).join("");
    sel.addEventListener("change", () => { state.sort = sel.value; shown = PAGE; sync(); draw(); });

    // filter sheet
    const tones = [...new Set(list.map((p) => p.tone).filter(Boolean))];
    const sheet = document.createElement("aside");
    sheet.className = "sheet"; sheet.id = "filter-sheet"; sheet.setAttribute("aria-label", "Filters");
    document.body.appendChild(sheet);
    function drawSheet() {
      sheet.innerHTML = `<div class="drawer__head"><span class="drawer__title">Filter</span><button class="icon-btn" data-close aria-label="Close filters">${VY.icons.close}</button></div>
        <div class="sheet__body">
          ${group("Category", "c", VY.CATS.map((c) => [slug(c), c]))}
          ${group("Price", "p", PRICES.map(([a, b, l]) => [a + "-" + b, l]))}
          ${group("Tone", "t", tones.map((t) => [slug(t), t + " tone"]))}
          ${group("Occasion", "o", VY.OCCASIONS.map((o) => [slug(o), o]))}
          <div class="filter-group"><label class="switch-row"><span>Hide sold-out pieces</span><input type="checkbox" data-stock ${state.stock ? "checked" : ""}></label></div>
        </div>
        <div class="sheet__foot"><button class="btn btn--outline" data-clear>Clear</button><button class="btn btn--primary" data-apply>Show results</button></div>`;
    }
    function group(label, key, opts) {
      return `<div class="filter-group"><h4>${label}</h4><div class="chips">${opts.map(([v, l]) => `<button type="button" class="chip" data-f="${key}" data-v="${esc(v)}" aria-pressed="${state[key] === v}">${esc(l)}</button>`).join("")}</div></div>`;
    }
    drawSheet();
    sheet.addEventListener("click", (e) => {
      const ch = e.target.closest("[data-f]");
      if (ch) { const k = ch.dataset.f; state[k] = state[k] === ch.dataset.v ? "" : ch.dataset.v; $$(`[data-f="${k}"]`, sheet).forEach((b) => b.setAttribute("aria-pressed", state[k] === b.dataset.v)); updateApply(); }
      if (e.target.closest("[data-clear]")) { Object.assign(state, { c: "", o: "", t: "", p: "", stock: false }); drawSheet(); updateApply(); }
      if (e.target.closest("[data-apply]")) { shown = PAGE; sync(); VY.closeAll(); renderHead(); draw(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    });
    sheet.addEventListener("change", (e) => { if (e.target.matches("[data-stock]")) { state.stock = e.target.checked; updateApply(); } });
    function updateApply() { const n = filtered().length; $("[data-apply]", sheet).textContent = `Show ${n} result${n === 1 ? "" : "s"}`; }

    function filtered() {
      let r = list.filter((p) =>
        (!state.c || p.catSlug === state.c) && (!state.o || slug(p.occasion) === state.o) && (!state.t || p.toneSlug === state.t) &&
        (!state.q || VY.match(p, state.q)) && (!state.stock || p.inStock) && priceOk(p));
      const s = state.sort;
      if (s === "price-asc") r.sort((a, b) => a.price - b.price);
      else if (s === "price-desc") r.sort((a, b) => b.price - a.price);
      else if (s === "new") r.sort((a, b) => String(b.added).localeCompare(String(a.added)) || b.sort - a.sort);
      else r.sort((a, b) => (b.inStock - a.inStock) || a.sort - b.sort); // featured: in-stock first
      return r;
    }
    function priceOk(p) {
      if (!state.p) return true;
      if (state.p.startsWith("max")) return p.price < Number(state.p.slice(3));
      const [a, b] = state.p.split("-").map(Number); return p.price >= a && p.price <= b;
    }
    function sync() {
      const u = new URLSearchParams();
      ["c", "o", "t", "p", "q"].forEach((k) => state[k] && u.set(k, state[k]));
      if (state.sort !== "featured") u.set("sort", state.sort);
      if (state.stock) u.set("stock", "1");
      history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
    }
    function activeCount() { return ["o", "t", "p"].filter((k) => state[k]).length + (state.stock ? 1 : 0); }
    function draw() {
      const r = filtered();
      $("#count").textContent = `${r.length} piece${r.length === 1 ? "" : "s"}`;
      const n = activeCount(); $("#filter-btn-label").textContent = n ? `Filter (${n})` : "Filter";
      const grid = $("#grid");
      grid.innerHTML = r.length ? r.slice(0, shown).map(VY.card).join("") : "";
      $("#empty").hidden = !!r.length;
      const lm = $("#load-more");
      lm.hidden = r.length <= shown;
      $("#lm-text").textContent = `Showing ${Math.min(shown, r.length)} of ${r.length}`;
      VY.updateCounts();
    }
    $("#lm-btn").addEventListener("click", () => { shown += PAGE; draw(); });
    $("#filter-btn").addEventListener("click", () => { drawSheet(); updateApply(); VY.openPanel("filters"); });
    draw();
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const LEADS = {
    earrings: "Huggies, hoops, studs and drops — light enough to wear from morning to night.",
    necklaces: "Fine chains and quiet pendants for layering or wearing alone.",
    rings: "Adjustable bands and signets that stack well and fit most fingers.",
    bracelets: "Chains, cuffs and a little sparkle for the wrist.",
    anklets: "Delicate chains that move with you.",
    sets: "Matched pieces, ready to wear or gift."
  };

  /* ---------------- Product page ---------------- */
  function product(list) {
    const sku = new URLSearchParams(location.search).get("sku");
    const p = VY.bySku(list, sku) || list[0];
    const wrap = $("#pdp");
    if (!p) { wrap.innerHTML = `<div class="empty">This piece isn't available. <a href="${root}shop.html">Browse all jewellery</a></div>`; return; }
    VY.addRecent(p.sku);
    document.title = `${p.name} (${p.tone} tone) · AISHVOR`;
    $('meta[name="description"]')?.setAttribute("content", `${p.name} in ${p.tone.toLowerCase()} tone — ${p.description} ${inr(p.price)}. Order on WhatsApp, UPI or Cash on Delivery.`);
    $("#crumb-cat").innerHTML = `<a href="${root}shop.html?c=${p.catSlug}">${esc(p.category)}</a>`;
    $("#crumb-current").textContent = p.name;

    const variants = p.group ? list.filter((x) => x.group === p.group && x.category === p.category) : [p];
    const max = Math.min(10, p.stock);
    const stockNote = !p.inStock ? `<p class="stock-note stock-note--out">Sold out — check back soon or message us on WhatsApp.</p>`
      : p.stock <= 3 ? `<p class="stock-note stock-note--low">Only ${p.stock} left</p>` : `<p class="stock-note" style="color:var(--ok)">In stock · ships in ${esc(C.dispatchDays)} days</p>`;
    const rows = [["Base metal", p.baseMetal], ["Plating / finish", p.plating], ["Stone", p.stone], ["Closure", p.closure], ["Size", p.size], ["Weight", p.weight], ["SKU", p.sku], ["Country of origin", p.origin ? esc(p.origin) : "India <span class='ph'>[confirm]</span>"]]
      .filter(([, v]) => v).map(([k, v]) => `<tr><th>${k}</th><td>${/\[/.test(v) && !/<span/.test(v) ? `<span class="ph">${esc(v)}</span>` : k === "Country of origin" ? v : esc(v)}</td></tr>`).join("");

    wrap.innerHTML = `
      <div class="gallery">
        <div class="gallery__track" id="gallery">${p.images.map((src, i) => `<div class="gallery__slide"><img src="${src}" alt="${esc(p.name)} — view ${i + 1}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></div>`).join("")}</div>
        <div class="gallery__dots">${p.images.map((_, i) => `<button aria-label="Image ${i + 1}" class="${i ? "" : "is-on"}" data-i="${i}"></button>`).join("")}</div>
        <button class="icon-btn gallery__wish" data-wish-sku="${esc(p.sku)}" aria-label="Save to wishlist" aria-pressed="false">${VY.icons.heart}</button>
      </div>
      <div class="pdp__info">
        <p class="eyebrow">${esc(p.category)}${p.badge ? " · " + esc(p.badge) : ""}</p>
        <h1 class="pdp__title">${esc(p.name)}</h1>
        ${VY.priceHTML(p, true)}
        <p class="tax-note">Inclusive of all taxes</p>
        ${variants.length > 1 ? `<div class="opt"><div class="opt__label">Tone: <b>${esc(p.tone)}</b></div><div class="swatches">${variants.map((v) => `<a href="${v.url}" class="swatch${v.sku === p.sku ? " is-on" : ""}${v.inStock ? "" : " is-out"}" aria-label="${esc(v.tone)} tone${v.inStock ? "" : " (sold out)"}" ${v.sku === p.sku ? 'aria-current="true"' : ""}><span style="background:${toneSw(v.tone)}"></span></a>`).join("")}</div></div>` : `<div class="opt"><div class="opt__label">Tone: <b>${esc(p.tone)}</b></div></div>`}
        ${stockNote}
        <div class="buy-row" id="buy-row">
          ${p.inStock ? `<div class="qty" role="group" aria-label="Quantity"><button type="button" data-q="-1" aria-label="Decrease">−</button><input id="qty" type="number" value="1" min="1" max="${max}" inputmode="numeric" aria-label="Quantity" readonly><button type="button" data-q="1" aria-label="Increase">+</button></div>
          <button class="btn btn--primary" data-add>Add to bag</button>
          <button class="btn btn--outline" data-buy>${VY.icons.wa.replace("<svg", '<svg width="18" height="18"')} Order now on WhatsApp</button>`
          : `<a class="btn btn--outline" style="grid-column:1/-1" target="_blank" rel="noopener" href="https://wa.me/${String(C.whatsappNumber).replace(/\D/g, "")}?text=${encodeURIComponent(`Hi AISHVOR! Please tell me when ${p.name} (${p.tone} tone) [${p.sku}] is back in stock.`)}">${VY.icons.wa.replace("<svg", '<svg width="18" height="18"')} Notify me on WhatsApp</a>`}
        </div>
        <div class="trust-chips">
          <span>${VY.icons.leaf}<span class="ph">Skin-friendly</span></span>
          <span>${VY.icons.spark}<span class="ph">Anti-tarnish finish</span></span>
          <span>${VY.icons.shield}<span class="ph">Lead &amp; nickel safe</span></span>
        </div>
        <ul class="info-list">
          <li>${VY.icons.truck}<span>Delivery in <b>${esc(C.deliveryDays)} days</b> across India${C.freeShippingThreshold ? ` · Free shipping above ${inr(C.freeShippingThreshold)}` : ""}</span></li>
          <li>${VY.icons.cash}<span>Pay by <b>UPI</b> or <b>Cash on Delivery</b></span></li>
          <li>${VY.icons.swap}<span><a href="${root}returns.html" style="text-decoration:underline">Easy exchange</a> on damaged or wrong items</span></li>
        </ul>
        <div class="acc">
          <details open><summary>Description</summary><div class="acc__body"><p>${esc(p.description)}</p>${p.style || p.occasion ? `<p class="fine">Style: ${esc(p.style)} · Best for: ${esc(p.occasion)}</p>` : ""}</div></details>
          <details><summary>Details &amp; materials</summary><div class="acc__body"><table class="spec">${rows}</table></div></details>
          <details><summary>Care</summary><div class="acc__body"><p>${esc(p.care || "Keep away from perfume and water. Wipe with a soft cloth and store in the pouch.")}</p><a href="${root}care.html" style="text-decoration:underline">Full care guide</a></div></details>
          <details><summary>Shipping &amp; exchange</summary><div class="acc__body"><p>Dispatched in ${esc(C.dispatchDays)} business days and delivered in ${esc(C.deliveryDays)} days across India. Exchange accepted for damaged or wrong items reported within <span class="ph">48 hours</span> of delivery with an unboxing video.</p><a href="${root}shipping.html" style="text-decoration:underline">Shipping policy</a> · <a href="${root}returns.html" style="text-decoration:underline">Returns &amp; exchange</a></div></details>
        </div>
        ${p.isPlaceholderImg ? `<p class="draft-banner" style="margin-top:18px">Illustration shown — real product photos will replace this once uploaded to the Sheet.</p>` : ""}
      </div>`;

    // sticky bar (mobile)
    const sticky = document.createElement("div");
    sticky.className = "sticky-buy";
    sticky.innerHTML = p.inStock
      ? `<div class="sticky-buy__price"><span class="fine">${esc(p.name)}</span><b>${inr(p.price)}</b></div><button class="btn btn--primary" data-add>Add to bag</button>`
      : `<div class="sticky-buy__price"><b>Sold out</b></div><button class="btn is-disabled" disabled>Sold out</button>`;
    document.body.appendChild(sticky); document.body.classList.add("has-sticky");
    const buyRow = $("#buy-row");
    new IntersectionObserver(([e]) => sticky.classList.toggle("is-on", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(buyRow);

    // gallery dots
    const track = $("#gallery"), dots = $$(".gallery__dots button");
    track.addEventListener("scroll", () => { const i = Math.round(track.scrollLeft / track.clientWidth); dots.forEach((d, j) => d.classList.toggle("is-on", i === j)); }, { passive: true });
    dots.forEach((d) => d.addEventListener("click", () => track.scrollTo({ left: track.clientWidth * Number(d.dataset.i), behavior: "smooth" })));

    // qty + add
    const qty = $("#qty");
    document.addEventListener("click", (e) => {
      const q = e.target.closest("#buy-row [data-q]");
      if (q && qty) { qty.value = Math.max(1, Math.min(max, Number(qty.value) + Number(q.dataset.q))); }
      const add = e.target.closest("[data-add]"), buy = e.target.closest("[data-buy]");
      if ((add || buy) && p.inStock) {
        const n = qty ? Number(qty.value) : 1;
        const inCart = (VY.cart.items.find((i) => i.sku === p.sku) || {}).qty || 0;
        if (inCart + n > p.stock) { VY.toast(`Only ${p.stock} available — ${inCart} already in your bag`); if (!buy) return; }
        VY.cart.add(p.sku, n, Math.min(10, p.stock));
        VY.track("add_to_cart", { currency: "INR", value: p.price * n, items: [{ item_id: p.sku, item_name: p.name, price: p.price, quantity: n }] });
        if (buy) VY.openCheckout(); else VY.openCart();
      }
    });

    // related + recent
    const rel = list.filter((x) => x.sku !== p.sku && x.group !== p.group && (x.category === p.category || x.occasion === p.occasion)).sort((a, b) => (b.category === p.category) - (a.category === p.category) || b.inStock - a.inStock).slice(0, 8);
    $("#related").innerHTML = rel.map(VY.card).join("");
    recent(list, p.sku);

    // Structured data for Google
    const ld = document.createElement("script"); ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.description, brand: { "@type": "Brand", name: "AISHVOR" }, image: p.isPlaceholderImg ? undefined : p.images,
      offers: { "@type": "Offer", priceCurrency: "INR", price: p.price, availability: "https://schema.org/" + (p.inStock ? "InStock" : "OutOfStock"), url: location.href } });
    document.head.appendChild(ld);
    VY.track("view_item", { currency: "INR", value: p.price, items: [{ item_id: p.sku, item_name: p.name, price: p.price }] });
  }
  function toneSw(t) { return ({ gold: "linear-gradient(135deg,#E9D3A1,#B8914E)", silver: "linear-gradient(135deg,#F1F2F1,#9A9F9E)", rose: "linear-gradient(135deg,#F0D2C6,#B87A68)" })[slug(t)] || "#ccc"; }

  /* ---------------- Wishlist ---------------- */
  function wishlist(list) {
    const draw = () => {
      const items = VY.wish.items.map((s) => VY.bySku(list, s)).filter(Boolean);
      $("#wish-grid").innerHTML = items.map(VY.card).join("");
      $("#wish-empty").hidden = !!items.length;
      $("#wish-count").textContent = items.length ? `${items.length} saved piece${items.length > 1 ? "s" : ""} · saved on this device` : "";
      VY.updateCounts();
    };
    draw();
    document.addEventListener("click", (e) => { if (e.target.closest("[data-wish-sku]")) setTimeout(draw, 0); });
  }
})();
