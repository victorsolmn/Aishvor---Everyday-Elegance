/* Meesho products → Shopify product CSV (legacy column names, accepted by Shopify's Products → Import).
   Input: products as produced by apps-script/Code.gs meeshoToProduct_() (SKU, Name, Category, Tone, Group, Price, MRP, Stock, …). */
(function (root) {
  const COLS = ["Handle", "Title", "Body (HTML)", "Vendor", "Product Category", "Type", "Tags", "Published",
    "Option1 Name", "Option1 Value", "Variant SKU", "Variant Grams", "Variant Inventory Tracker", "Variant Inventory Qty",
    "Variant Inventory Policy", "Variant Fulfillment Service", "Variant Price", "Variant Compare At Price",
    "Variant Requires Shipping", "Variant Taxable", "Variant Barcode", "Image Src", "Image Position", "Image Alt Text",
    "Gift Card", "SEO Title", "SEO Description", "Variant Image", "Variant Weight Unit", "Status"];

  const slug = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 80);
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const cell = (v) => { v = v == null ? "" : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };

  function body(p) {
    const rows = [["Base metal", p["Base Metal"]], ["Plating / finish", p.Plating], ["Stone", p.Stone], ["Size", p.Size],
      ["Weight", p.Weight], ["Country of origin", p["Country of Origin"]]].filter(([, v]) => v && v !== "None");
    return (p.Description ? `<p>${esc(p.Description)}</p>` : "") +
      (rows.length ? `<ul>${rows.map(([k, v]) => `<li><strong>${k}:</strong> ${esc(v)}</li>`).join("")}</ul>` : "") +
      (p.Care ? `<p><strong>Care:</strong> ${esc(p.Care)}</p>` : "");
  }

  // Products sharing a Group become one Shopify product with a "Tone" option; others are single products.
  function toShopifyRows(products, opts = {}) {
    const vendor = opts.vendor || "AISHVOR";
    const groups = new Map();
    products.forEach((p) => { const k = p.Group ? "g:" + p.Group + ":" + p.Category : "s:" + p.SKU; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
    const used = new Set(), out = [];
    groups.forEach((list) => {
      const first = list[0];
      let handle = slug(first.Name) || slug(first.SKU);
      if (used.has(handle)) handle = handle + "-" + slug(first.SKU);
      used.add(handle);
      const multi = list.length > 1;
      const tags = [...new Set(list.flatMap((p) => [p.Category, p.Tone + " tone", p.Occasion, p.Style, p.Badge]).filter(Boolean))].join(", ");
      const images = [];
      list.forEach((p) => [p.Image1, p.Image2, p.Image3, p.Image4].forEach((u) => { if (u && !images.includes(u)) images.push(u); }));
      list.forEach((p, i) => {
        const price = Number(p.Price) || 0, mrp = Number(p.MRP) || 0;
        const r = {
          Handle: handle,
          "Option1 Name": multi ? "Tone" : "Title", "Option1 Value": multi ? p.Tone : "Default Title",
          "Variant SKU": p.SKU, "Variant Grams": parseFloat(p.Weight) || "", "Variant Inventory Tracker": "shopify",
          "Variant Inventory Qty": Number(p.Stock) || 0, "Variant Inventory Policy": "deny", "Variant Fulfillment Service": "manual",
          "Variant Price": price.toFixed(2), "Variant Compare At Price": mrp > price ? mrp.toFixed(2) : "",
          "Variant Requires Shipping": "TRUE", "Variant Taxable": "TRUE", "Variant Weight Unit": "g",
          "Variant Image": multi && p.Image1 ? p.Image1 : "",
        };
        if (i === 0) Object.assign(r, {
          Title: multi ? first.Name : p.Name, "Body (HTML)": body(first), Vendor: vendor, Type: first.Category, Tags: tags,
          Published: String(first.Active).toLowerCase() === "no" ? "FALSE" : "TRUE", "Gift Card": "FALSE",
          "SEO Title": `${first.Name} | ${vendor}`.slice(0, 70),
          "SEO Description": String(first.Description || "").replace(/\s+/g, " ").slice(0, 155),
          Status: String(first.Active).toLowerCase() === "no" ? "draft" : "active",
        });
        if (images[i]) Object.assign(r, { "Image Src": images[i], "Image Position": i + 1, "Image Alt Text": first.Name });
        out.push(r);
      });
      // extra images beyond the variant rows
      for (let j = list.length; j < images.length; j++) out.push({ Handle: handle, "Image Src": images[j], "Image Position": j + 1, "Image Alt Text": first.Name });
    });
    return out;
  }

  function toCSV(rows) { return [COLS.join(","), ...rows.map((r) => COLS.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n"; }

  const api = { toShopifyRows, toCSV, COLS };
  if (typeof module !== "undefined") module.exports = api; else root.ShopifyCSV = api;
})(this);
