/**
 * AISHVOR — Google Sheet backend (Apps Script web app)
 *
 *  GET  ?action=products  → live product list for the website (from the "Products" tab)
 *  POST {action:"order"}  → adds a row to the "Orders" tab with Status = New
 *  onEdit                 → when an order's Status becomes Confirmed (or Paid/Shipped/Delivered)
 *                           the items' Stock is reduced once; if it is later Cancelled, stock is restored.
 *
 * Setup: see SETUP.md. Run setup() once, then Deploy → New deployment → Web app.
 */

const PRODUCTS = 'Products';
const ORDERS = 'Orders';
const PRODUCT_HEADERS = ['SKU', 'Name', 'Category', 'Tone', 'Group', 'Price', 'MRP', 'Stock', 'Badge', 'Occasion', 'Style',
  'Image1', 'Image2', 'Image3', 'Image4', 'Description', 'Base Metal', 'Plating', 'Stone', 'Closure', 'Size', 'Weight', 'Care',
  'Active', 'Sort', 'Added'];
const ORDER_HEADERS = ['Order ID', 'Created', 'Status', 'Name', 'Phone', 'Address', 'Landmark', 'Pincode', 'City', 'State', 'Map Link',
  'Payment', 'Items', 'Subtotal', 'Shipping', 'COD Fee', 'Total', 'Customer Note', 'Stock Adjusted', 'Your Notes', 'Items JSON'];
const STATUSES = ['New', 'Confirmed', 'Paid', 'Shipped', 'Delivered', 'Cancelled'];
const DEDUCT_ON = ['Confirmed', 'Paid', 'Shipped', 'Delivered'];
const CACHE_KEY = 'products_v1';

/* ---------------------------------------------------------------- setup */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const p = ensureSheet_(ss, PRODUCTS, PRODUCT_HEADERS);
  const o = ensureSheet_(ss, ORDERS, ORDER_HEADERS);

  // Status dropdown on Orders
  const statusCol = ORDER_HEADERS.indexOf('Status') + 1;
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build();
  o.getRange(2, statusCol, o.getMaxRows() - 1, 1).setDataValidation(rule);
  // Active dropdown on Products
  const activeCol = PRODUCT_HEADERS.indexOf('Active') + 1;
  p.getRange(2, activeCol, p.getMaxRows() - 1, 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).build());

  // Colour the status column so the queue is easy to scan
  const sr = o.getRange(2, statusCol, o.getMaxRows() - 1, 1);
  const colours = { New: '#FFF3D6', Confirmed: '#E3EEE8', Paid: '#D5E8DC', Shipped: '#DCE6F2', Delivered: '#CFE3D6', Cancelled: '#EEE7E4' };
  o.setConditionalFormatRules(Object.keys(colours).map(function (s) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s).setBackground(colours[s]).setRanges([sr]).build();
  }));
  o.setColumnWidths(1, ORDER_HEADERS.length, 120);
  o.setColumnWidth(ORDER_HEADERS.indexOf('Items') + 1, 320);
  o.setColumnWidth(ORDER_HEADERS.indexOf('Address') + 1, 260);
  o.hideColumns(ORDER_HEADERS.indexOf('Items JSON') + 1);
  SpreadsheetApp.getUi().alert('AISHVOR sheet is ready. Next: import products, then Deploy → New deployment → Web app.');
}

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  const current = sh.getRange(1, 1, 1, headers.length).getValues()[0];
  if (current.join('') === '') sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#122E27').setFontColor('#F2EFE9');
  sh.setFrozenRows(1);
  return sh;
}

/* ---------------------------------------------------------------- GET: products */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'products';
  if (action !== 'products') return json_({ error: 'unknown action' });
  const cache = CacheService.getScriptCache();
  const hit = cache.get(CACHE_KEY);
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  const out = JSON.stringify({ products: readProducts_(), updated: new Date().toISOString() });
  try { cache.put(CACHE_KEY, out, 60); } catch (err) { /* too large to cache — fine */ }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

/* Products come from two places:
 *  1. Meesho bulk-upload tabs: import your Meesho Excel into this spreadsheet (File → Import →
 *     Insert new sheet(s)). Any tab whose name contains "Fill this" is read automatically.
 *  2. The "Products" tab: products that aren't on Meesho, and website-only overrides. A row whose
 *     SKU matches a Meesho SKU overrides that product (only the cells you fill: Badge, Active, Sort,
 *     Group, Price, extra images…).
 */
const MEESHO_SHIPPING = 52; // Meesho shipping slab; used only if "Customer Price on App" is blank
const DEFAULT_CARE = 'Keep away from perfume, water and sanitiser. Wipe with a soft dry cloth and store in the AISHVOR pouch.';

function readProducts_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const bySku = {}, order = [];
  readMeeshoProducts_(ss).forEach(function (p) { if (!bySku[p.SKU]) { bySku[p.SKU] = p; order.push(p.SKU); } });
  readOwnProducts_(ss).forEach(function (o) {
    const sku = String(o.SKU).trim();
    if (bySku[sku]) Object.keys(o).forEach(function (k) { if (o[k] !== '' && o[k] !== null) bySku[sku][k] = o[k]; });
    else { bySku[sku] = o; order.push(sku); }
  });
  return order.map(function (k) { return bySku[k]; });
}

function readOwnProducts_(ss) {
  const sh = ss.getSheetByName(PRODUCTS);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getDataRange().getValues();
  const head = values.shift().map(String);
  return values
    .filter(function (r) { return String(r[0]).trim() !== ''; })
    .map(function (r) {
      const o = {};
      head.forEach(function (h, i) { if (h) o[h] = r[i] instanceof Date ? Utilities.formatDate(r[i], 'Asia/Kolkata', 'yyyy-MM-dd') : r[i]; });
      return o;
    });
}

/* ---------------- Meesho bulk-upload tabs ---------------- */
function meeshoTabs_(ss) {
  return ss.getSheets().filter(function (sh) { return /fill\s*this/i.test(sh.getName()); }).map(function (sh) {
    const values = sh.getDataRange().getValues();
    const h = meeshoHeader_(values);
    return h ? { sheet: sh, values: values, head: h.head, start: h.row + 1, template: String(values[0][0] || sh.getName()) } : null;
  }).filter(Boolean);
}

// Meesho puts "\n\nProduct Name\n\nPlease enter…" in the header row and a second label row under it.
function meeshoHeader_(values) {
  const first = function (v) { return String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(String)[0] || ''; };
  for (let r = 0; r < Math.min(values.length, 8); r++) {
    const labels = values[r].map(first);
    if (labels.indexOf('Product Name') === -1) continue;
    const below = values[r + 1] || [];
    const head = labels.map(function (l, i) {
      const b = String(below[i] || '').trim();
      if (/\(system generated\)$/i.test(b)) return b.replace(/\s*\(system generated\)$/i, '');
      if (/^Enter /.test(b) && b.length < 40) return b.replace(/^Enter /, '');
      return l;
    });
    return { head: head, row: r + 1 };
  }
  return null;
}

function readMeeshoProducts_(ss) {
  const out = [];
  meeshoTabs_(ss).forEach(function (t) {
    for (let r = t.start; r < t.values.length; r++) {
      const m = {};
      t.head.forEach(function (h, i) { if (h && !(h in m)) m[h] = t.values[r][i]; });
      const sku = String(m['SKU ID'] || m['Product ID / Style ID'] || '').trim();
      if (!sku || !String(m['Product Name'] || '').trim()) continue;
      out.push(meeshoToProduct_(m, sku, t.template, out.length + 1));
    }
  });
  return out;
}

function meeshoToProduct_(m, sku, template, n) {
  const num = function (v) { const x = Number(String(v || '').replace(/[^\d.]/g, '')); return isFinite(x) ? x : 0; };
  const s = function (v) { return String(v == null ? '' : v).trim(); };
  const name = s(m['Product Name']);
  const type = s(m['Type']).replace(/^Jhumkhas$/i, 'Jhumkas');
  const price = num(m['Customer Price on App']) || (num(m['Meesho Price']) ? num(m['Meesho Price']) + MEESHO_SHIPPING : 0);
  const unit = s(m['Product Dimension Unit']) || 'cm';
  const dims = [m['Product Length'], m['Product Width'], m['Product Height']].map(s).filter(function (x) { return x && x !== '0'; });
  const stone = s(m['Stone Type']);
  return {
    SKU: sku,
    Name: cleanMeeshoName_(name),
    Category: meeshoCategory_(name + ' ' + type, template),
    Tone: meeshoTone_(s(m['Plating']) + ' ' + s(m['Color'])),
    Group: s(m['Group ID']),
    Price: price,
    MRP: num(m['MRP']) || '',
    Stock: num(m['Inventory']),
    Badge: '',
    Occasion: meeshoOccasion_(s(m['Occasion'])),
    Style: type || s(m['Trend']),
    Image1: s(m['Image 1 (Front)']), Image2: s(m['Image 2']), Image3: s(m['Image 3']), Image4: s(m['Image 4']),
    Description: cleanMeeshoDescription_(s(m['Product Description'])),
    'Base Metal': s(m['Base Metal']),
    Plating: s(m['Plating']),
    Stone: /^(no stone|not available)$/i.test(stone) ? 'None' : stone,
    Closure: '',
    Size: dims.length ? dims.join(' × ') + ' ' + unit : '',
    Weight: num(m['Net Weight (gms)']) ? num(m['Net Weight (gms)']) + ' g' : '',
    Care: DEFAULT_CARE,
    'Country of Origin': s(m['Country of Origin']),
    Active: 'Yes',
    Sort: 100 + n,
    Added: '',
    Source: 'Meesho'
  };
}

function meeshoCategory_(text, template) {
  const t = (text + ' ').toLowerCase();
  if (/necklace set|jewell?ery set|bridal set/.test(t) || (/necklace|choker|pendant/.test(t) && /earring/.test(t))) return 'Sets';
  if (/necklace|pendant|chain|choker|mangalsutra/.test(t)) return 'Necklaces';
  if (/\bring\b|rings\b/.test(t) && !/earring/.test(t)) return 'Rings';
  if (/bracelet|bangle|kada|cuff/.test(t)) return 'Bracelets';
  if (/anklet|payal/.test(t)) return 'Anklets';
  if (/earring|stud|jhumk|chandbali|hoop|drop|bali/.test(t)) return 'Earrings';
  const tp = String(template).toLowerCase();
  if (/necklace/.test(tp)) return 'Necklaces';
  if (/ring/.test(tp) && !/earring/.test(tp)) return 'Rings';
  if (/bangle|bracelet/.test(tp)) return 'Bracelets';
  if (/anklet/.test(tp)) return 'Anklets';
  if (/set/.test(tp)) return 'Sets';
  return 'Earrings';
}

function meeshoTone_(t) {
  t = t.toLowerCase();
  if (/rose/.test(t)) return 'Rose';
  if (/silver|rhodium|white/.test(t)) return 'Silver';
  return 'Gold';
}

function meeshoOccasion_(o) {
  o = o.toLowerCase();
  if (/party|evening|cocktail/.test(o)) return 'Evening';
  if (/office|work|formal/.test(o)) return 'Work';
  if (/casual|daily|everyday/.test(o)) return 'Everyday';
  if (/festive|ethnic|bridal|wedding|traditional/.test(o)) return 'Festive';
  return 'Everyday';
}

// "…Earrings for Women and Girls" → "…Earrings"
function cleanMeeshoName_(n) {
  return n.replace(/\s+(for|with)\s+(women|girls|ladies)(\s*(and|&|,)\s*(women|girls|ladies))*\s*$/i, '').replace(/\s{2,}/g, ' ').trim();
}

// Drop the keyword list Meesho descriptions often end with ("Also great for …")
function cleanMeeshoDescription_(d) {
  return d.replace(/\s*(Also (great|perfect|suitable|ideal) for|Keywords?:|Search terms?:)[\s\S]*$/i, '').trim();
}

/* ---------------------------------------------------------------- POST: order */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action !== 'order' || !body.order) return json_({ ok: false, error: 'bad request' });
    const o = body.order;
    const c = o.customer || {};
    if (!/^AV-\d{6}-[A-Z0-9]{4}$/.test(o.orderId || '')) return json_({ ok: false, error: 'bad id' });

    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ORDERS);
    // ignore duplicate submissions of the same order
    const ids = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues().map(function (r) { return r[0]; });
    if (ids.indexOf(o.orderId) !== -1) return json_({ ok: true, duplicate: true });

    // Re-price from the Products sheet so totals can't be tampered with
    const products = {};
    readProducts_().forEach(function (p) { products[String(p.SKU).trim()] = p; });
    const notes = [];
    let subtotal = 0;
    const items = (o.items || []).slice(0, 30).map(function (it) {
      const p = products[String(it.sku)];
      const qty = Math.max(1, Math.min(10, parseInt(it.qty, 10) || 1));
      if (!p) { notes.push('Unknown SKU ' + it.sku); return { sku: it.sku, name: it.name, tone: it.tone, qty: qty, price: Number(it.price) || 0 }; }
      const price = Number(p.Price) || 0;
      if (Number(it.price) !== price) notes.push(it.sku + ' price on site ' + it.price + ' vs sheet ' + price);
      if ((Number(p.Stock) || 0) < qty) notes.push(it.sku + ' only ' + p.Stock + ' in stock');
      subtotal += price * qty;
      return { sku: it.sku, name: p.Name, tone: p.Tone, qty: qty, price: price };
    });
    if (subtotal !== Number(o.subtotal)) notes.push('Subtotal recalculated (site said ' + o.subtotal + ')');
    const shipping = Number(o.shipping) || 0, cod = Number(o.codFee) || 0;

    sh.appendRow([
      o.orderId, new Date(), 'New',
      safe_(c.name), "'" + String(c.phone || '').replace(/\D/g, ''), safe_(c.address), safe_(c.landmark), "'" + String(c.pincode || '').replace(/\D/g, ''),
      safe_(c.city), safe_(c.state), mapLink_(c.mapUrl), safe_(o.payment),
      items.map(function (i) { return i.sku + ' · ' + i.name + ' (' + i.tone + ') × ' + i.qty + ' @ ₹' + i.price; }).join('\n'),
      subtotal, shipping, cod, subtotal + shipping + cod,
      safe_(o.note), '', notes.join('; '), JSON.stringify(items)
    ]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------------------------------------------------------------- Stock on status change */
function onEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() !== ORDERS) return;
  const statusCol = ORDER_HEADERS.indexOf('Status') + 1;
  if (e.range.getColumn() > statusCol || e.range.getLastColumn() < statusCol) return;
  for (let r = e.range.getRow(); r <= e.range.getLastRow(); r++) {
    if (r === 1) continue;
    applyStock_(sh, r);
  }
}

function applyStock_(orders, row) {
  const col = function (name) { return ORDER_HEADERS.indexOf(name) + 1; };
  const status = String(orders.getRange(row, col('Status')).getValue()).trim();
  const adjCell = orders.getRange(row, col('Stock Adjusted'));
  const adjusted = String(adjCell.getValue()).indexOf('Deducted') === 0;
  let direction = 0;
  if (DEDUCT_ON.indexOf(status) !== -1 && !adjusted) direction = -1;
  if (status === 'Cancelled' && adjusted) direction = +1;
  if (!direction) return;

  const items = JSON.parse(orders.getRange(row, col('Items JSON')).getValue() || '[]');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const warnings = [];
  items.forEach(function (it) {
    const cell = stockCell_(ss, String(it.sku));
    if (!cell) { warnings.push('SKU ' + it.sku + ' not found'); return; }
    const current = Number(cell.getValue()) || 0;
    let next = current + direction * it.qty;
    if (next < 0) { warnings.push(it.sku + ' went below 0 (had ' + current + ')'); next = 0; }
    cell.setValue(next);
  });
  const stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM HH:mm');
  adjCell.setValue(direction < 0 ? 'Deducted ' + stamp : 'Restored ' + stamp);
  if (warnings.length) {
    const n = orders.getRange(row, col('Your Notes'));
    n.setValue([n.getValue(), 'Stock: ' + warnings.join('; ')].filter(String).join('\n'));
  }
  try { CacheService.getScriptCache().remove(CACHE_KEY); } catch (err) { /* cache expires in 60s anyway */ }
}

// Where a SKU's stock lives: a filled Stock cell on the Products tab wins, otherwise the Meesho "Inventory" column
function stockCell_(ss, sku) {
  const p = ss.getSheetByName(PRODUCTS);
  if (p && p.getLastRow() > 1) {
    const data = p.getDataRange().getValues();
    const skuCol = data[0].map(String).indexOf('SKU'), stockCol = data[0].map(String).indexOf('Stock');
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][skuCol]).trim() === sku && String(data[i][stockCol]).trim() !== '') return p.getRange(i + 1, stockCol + 1);
    }
  }
  const tabs = meeshoTabs_(ss);
  for (let t = 0; t < tabs.length; t++) {
    const h = tabs[t].head, skuI = h.indexOf('SKU ID'), styleI = h.indexOf('Product ID / Style ID'), invI = h.indexOf('Inventory');
    if (invI === -1) continue;
    for (let r = tabs[t].start; r < tabs[t].values.length; r++) {
      const row = tabs[t].values[r];
      const s = String((skuI > -1 && row[skuI]) || (styleI > -1 && row[styleI]) || '').trim();
      if (s === sku) return tabs[t].sheet.getRange(r + 1, invI + 1);
    }
  }
  return null;
}

/* ---------------------------------------------------------------- helpers */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
// Only accept a plain Google Maps pin link
function mapLink_(u) { u = String(u || ''); return /^https:\/\/maps\.google\.com\/\?q=-?\d{1,3}\.\d+,-?\d{1,3}\.\d+$/.test(u) ? u : ''; }
// Prevent spreadsheet formula injection from customer-typed text
function safe_(v) { v = String(v == null ? '' : v).slice(0, 500); return /^[=+\-@]/.test(v) ? "'" + v : v; }
