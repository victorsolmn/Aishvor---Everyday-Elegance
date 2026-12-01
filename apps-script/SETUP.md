# Connect the website to Google Sheets (about 10 minutes, one time)

This sets up one Google Sheet with two tabs:

- **Products**: what the website shows. Edit a price, stock or photo here and the site updates within about a minute.
- **Orders**: every "Send order on WhatsApp" lands here automatically with Status **New**.

## 1. Create the Sheet and add the script
1. Go to sheets.google.com and create a blank sheet. Name it **AISHVOR – Products & Orders**.
2. Click **Extensions → Apps Script**.
3. Delete the sample code, paste in everything from `apps-script/Code.gs`, and click **Save** 💾.
4. In the toolbar's function dropdown pick **setup**, then click **Run**.
   - Google asks for permission. Choose your account, then **Advanced → Go to project (unsafe) → Allow**. "Unsafe" appears only because you wrote this script yourself; it runs only on your sheet.
5. Back in the Sheet you'll see two tabs, **Products** and **Orders**, with headers.

## 2. Add products
- **Quick start:** open the **Products** tab, then **File → Import → Upload** `apps-script/products-sample.csv` and choose **Replace current sheet**. Edit or replace the 24 sample rows.
- Each row is one item that can be ordered. A gold and a silver version are two rows with the same **Group** (for example `aria`), which shows the tone swatches on the product page.

| Column | What to put |
|---|---|
| SKU | Unique code, e.g. `AV-ER-007`. Never reuse or change it once orders exist. |
| Name, Category | Category must be one of: Earrings, Necklaces, Rings, Bracelets, Anklets, Sets |
| Tone | Gold, Silver or Rose |
| Price, MRP | Numbers only. MRP is optional; if it's higher than Price, the strike-through price and % off appear. |
| Stock | Number available. **0 = shows Sold out.** Reduced automatically when you confirm an order. |
| Badge | Optional: `Bestseller`, `New`, etc. |
| Occasion | Everyday, Work, Evening or Festive |
| Image1–Image4 | A Google Drive link (file shared as "Anyone with the link") **or** a file name placed in `assets/products/` on the website. Leave empty to show an illustration. Square or 4:5 portrait photos, at least 1200 px wide. |
| Base Metal … Care | Shown in "Details & materials" on the product page |
| Active | `No` hides the product without deleting it |
| Sort | Lower numbers show first |
| Added | Date added (used for "New arrivals") |

## 3. Publish the script as a web app
1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear ⚙ → **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**. The website needs this to read products and send orders. Visitors can't open or edit your sheet.
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. Open `assets/js/config.js` on the website and paste it in:
   `sheetApiUrl: "https://script.google.com/macros/s/XXXX/exec",`

> If you ever change the script code: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The URL stays the same.

## 4. Working with orders (daily)
| Status | Meaning | Stock |
|---|---|---|
| **New** | Customer tapped "Send order on WhatsApp" (they may not have actually sent it). | unchanged |
| **Confirmed** | You've confirmed on WhatsApp. | **reduced once** |
| Paid / Shipped / Delivered | Track progress. | unchanged (already reduced) |
| **Cancelled** | Order called off. | **restored** if it was reduced |

- Change the status by hand using the dropdown. Stock adjusts only when *you* change it.
- **Stock Adjusted** shows when stock was reduced or restored.
- **Your Notes** flags problems automatically: a price on the site that doesn't match the sheet, low stock, or an unknown SKU. Totals in the sheet are always recalculated from your Products prices.
- Use **Your Notes** for UPI reference numbers, courier and tracking IDs, and so on.
- **UPI orders:** the customer pays at checkout (QR or UPI app, with the order ID in the payment note), then sends the order on WhatsApp with a screenshot. Check that the money has actually reached your Paytm or bank app (screenshots can be faked) before setting Status to **Paid**.
- **COD orders:** the ₹49 COD fee is already included in the Total.
- **Map Link:** if the customer pinned their location at checkout, this column has a Google Maps link to their door. Share it with your courier.
