# AISHVOR — Everyday Elegance · website

A mobile-first catalogue site for the WhatsApp ordering trial. It's plain HTML, CSS and JavaScript, so there's no build step and it can be hosted for free (Netlify).

## How ordering works
Browse → Add to bag → Delivery details (name, phone, address, pincode) → **Send order on WhatsApp**
- The order is logged to the Google Sheet (**Orders** tab, Status *New*).
- WhatsApp opens with the full order message typed out, including the order ID `AV-YYMMDD-XXXX`.
- You confirm in chat and take payment by UPI or Cash on Delivery. Setting Status to *Confirmed* in the sheet reduces stock.

## Files
| Path | What it is |
|---|---|
| `assets/js/config.js` | **Your settings**: WhatsApp number, Sheet URL, delivery days, shipping fee, social links, seller details |
| `apps-script/` | Google Sheet backend (`Code.gs`), setup guide (`SETUP.md`), sample products CSV |
| `data/products.json` | Sample catalogue, used only until `sheetApiUrl` is set |
| `assets/brand/` | Logo files (SVG and PNG), favicon, Instagram avatar |
| `assets/css/styles.css` | Design system: brand colours, fonts, all components |
| `assets/js/app.js` | Header, menu, search, bag, order form, WhatsApp hand-off |
| `assets/js/pages.js` | Home, shop and filters, product page, wishlist |
| `*.html` | Pages: home, shop, product, wishlist, how-to-order, about, founder, care, FAQ, contact, shipping, returns, privacy, terms, 404 |

## Preview on your computer
```
cd ~/Developer/VYRA-website
python3 -m http.server 8080
```
Then open http://localhost:8080

## Before launch checklist
- [ ] `config.js`: real WhatsApp Business number, social links, email, seller and grievance details, then `showPlaceholderMarkers: false`
- [ ] Shipping fee, free-shipping threshold and delivery days confirmed (`config.js` plus the Shipping/FAQ text)
- [ ] Product claims confirmed with your supplier: anti-tarnish, lead and nickel safe, base metal, country of origin
- [ ] Policies reviewed by your CA or legal adviser (all text highlighted in sand)
- [ ] Founder's story, About details and founder photo
- [ ] Real product photos in the Sheet
- [ ] Google Sheet connected (`apps-script/SETUP.md`)
- [ ] Analytics ID added in `config.js`
- [ ] Delete `.frame.html` and `.test.html` (developer test pages)

## Project status (updated 1 Dec 2026)
**Decided**
- Brand renamed from VYRA to **AISHVOR** (1 Dec 2026, new kit in `~/Downloads/Aishvor Branding/`). Monogram, colours, fonts and tagline unchanged. SKUs and order IDs now start with `AV-`.
- Phase 1 is a demand trial (1–2 months): catalogue site plus WhatsApp ordering, payment by UPI or COD, India only, no Shopify yet. Shopify comes later only if demand is proven; product columns are kept Shopify-import friendly.
- Logo redraw approved. The mobile header shows the monogram plus the AISHVOR wordmark.
- Order form collects name, phone, full address and pincode. The Google Sheet drives products and logs orders. Stock drops on *Confirmed* and is restored on *Cancelled*.

**Done**
- v1 site: all pages, design system, bag → WhatsApp flow, filters, search, wishlist, sold-out handling
- Google Sheet backend script and setup guide (tested against a simulated spreadsheet)
- Drafts of About, Founder's Story, FAQ, Care and all policies (placeholders highlighted)

**Waiting on Victor**
- Review the site and send feedback
- WhatsApp Business number, social handles, email, seller details, GSTIN, grievance officer
- Shipping partner, fee and threshold, delivery days; payment gateway decision (later)
- Supplier-confirmed product claims and materials; real products, prices and photos
- Founder's story details and photo
- Google Sheet setup (`apps-script/SETUP.md`)

**Next up**
1. Apply Victor's review changes
2. Connect the real Google Sheet and test a live order end to end
3. Deploy to Netlify on the AISHVOR domain and add analytics
4. Launch checklist (above), then run the trial and build a demand report after 4–8 weeks
