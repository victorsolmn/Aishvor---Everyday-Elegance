/* =========================================================================
   AISHVOR site settings — the ONLY file you normally need to edit.
   Anything marked PLACEHOLDER must be confirmed before launch.
   ========================================================================= */
window.AISHVOR_CONFIG = {
  // WhatsApp number that receives orders: country code + number, digits only.
  whatsappNumber: "919000000000", // PLACEHOLDER

  // Google Apps Script web-app URL (see apps-script/SETUP.md).
  // Leave empty to use the sample catalogue in data/products.json.
  sheetApiUrl: "",

  // Delivery & charges (₹) — PLACEHOLDERS until shipping partner is chosen
  deliveryDays: "4–7",
  dispatchDays: "1–2",
  freeShippingThreshold: 999,
  shippingFee: 79,
  codFee: 49, // extra charge for Cash on Delivery

  // How customers can pay (shown on site and in the order form)
  payments: [
    { id: "UPI", label: "UPI", note: "Pay now · scan QR or use any UPI app" },
    { id: "COD", label: "Cash on Delivery", note: "Pay in cash on delivery · +₹49" }
  ],

  // UPI details shown at checkout (QR is generated with the exact amount + order ID)
  upi: {
    id: "aishvor@ptyes",
    payeeName: "AISHVOR"
  },

  // Rotating messages in the top bar
  announcements: [
    "Free shipping on orders above ₹999",
    "Order easily on WhatsApp · UPI or Cash on Delivery",
    "Delivering across India in 4–7 days"
  ],

  // Social links — PLACEHOLDERS
  socials: {
    instagram: "https://instagram.com/",
    threads: "https://www.threads.net/",
    x: "https://x.com/",
    facebook: "https://facebook.com/",
    whatsapp: "https://wa.me/919000000000",
    email: "hello@example.com"
  },

  // Legal seller details (Consumer Protection (E-Commerce) Rules, 2020) — PLACEHOLDERS
  seller: {
    legalName: "[Registered business name]",
    address: "[Registered address, City, State, PIN]",
    gstin: "[GSTIN, if registered]",
    grievanceOfficer: "[Grievance Officer name]",
    grievanceEmail: "hello@example.com",
    grievancePhone: "+91 90000 00000"
  },

  // Highlight placeholder text on pages (turn off before launch)
  showPlaceholderMarkers: true,

  // Analytics (optional). Paste IDs to switch on.
  analytics: { ga4: "", cloudflareToken: "" }
};
