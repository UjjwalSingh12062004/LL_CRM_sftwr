# Laundry Legend — Clickable Demo

A beginner-friendly, clickable demo of a multi-store laundry franchise management web app for India, built with **Vite + React + TypeScript + Tailwind CSS**.

> **Demo Data Only:** No backend, no database, no login, and no paid services. Everything saves locally in your browser's `localStorage`. Use the **Reset demo data** button in the bottom-left sidebar anytime to start fresh.

---

## How to Run on Windows (PowerShell)

Because PowerShell blocks `npm` scripts on your computer, always use **`npm.cmd`** and **`npx.cmd`** (do **not** change your Windows security settings).

1. Open PowerShell in this folder (`c:\LL_CRM_sftwr`).
2. Add Node.js to this PowerShell session (needed if `npm.cmd` says "not recognized", since Node is installed at `C:\Program Files\nodejs\`):
   ```powershell
   $env:Path = "C:\Program Files\nodejs;" + $env:Path
   ```
3. Install dependencies (first time only):
   ```powershell
   npm.cmd install
   ```
4. Start the app:
   ```powershell
   npm.cmd run dev
   ```
5. Open the URL shown in the terminal (usually **http://localhost:5173**).

To build for production or check TypeScript errors:
```powershell
npm.cmd run build
```

---

## Logo

To display your own logo, drop a PNG file at:
```text
c:\LL_CRM_sftwr\public\logo.png
```
If `logo.png` is missing, the sidebar automatically displays clean **Laundry Legend** text on a white background.

---

## Where to Find the Sample Data

All made-up demo data lives in **one folder**: `src/data/`:
- `stores.ts` — 4 franchise stores (Indira Nagar, Hazratganj, Aliganj, Gomtinagar), 1 Central Workshop, and role menu definitions
- `staff.ts` — 6 fake staff members
- `customers.ts` — 15 fake customers (phones `9000000001`–`9000000015`)
- `garments.ts` — 25 garments with English + Hindi names, service prices, and add-ons
- `orders.ts` — 30 sample orders across Today, 7 days, and 30 days
- `workshop.ts` — piece-level barcode tag generator (`LL-order-line-piece`) and sample challans
- `royalty.ts` — sample monthly royalty payments
- `stops.ts` — today's pickup & delivery stops for the Driver role
- `inventory.ts` — consumables & low-stock items across stores and Central Workshop

---

## What Works Now (All Screens 1–6 & Menus)

1. **Dashboard** — Today / 7 days / 30 days filters, Orders / Sales / Collected / Dues KPIs, sales bar chart, clickable store comparison table, and "Needs Attention" list.
2. **New Order** — Find customer by phone/name (or add new with 10-digit phone check), 4 service tabs, garment cards with original icons + Hindi names, sticky bill with `+`/`-` qty, colour & stain notes, add-ons, discount `%` (0–100), Regular/Express toggle, tax `%`, part payment, inline validation messages, and a **WhatsApp message preview** after saving.
3. **Orders (List & Detail)** — Search and status filter chips (`New`, `In Process`, `Ready`, `Delivered`, `Overdue`, `Cancelled`), full order breakdown, payment history, **Record a payment**, **Cancel order** (requires a reason), and **Garment Tags** button.
4. **Garment Tags** — One printable tag per piece with a real scannable **Code128 barcode** (`jsbarcode`), numbered `LL-order-line-piece` (e.g. `LL-1002-1-1`), showing store, customer first name, garment, service, and due date.
5. **Challans & Workshop** — Create dispatch challans to/from Central Workshop, verify received counts with missing-piece alerts, scan or type a tag ID to move pieces through `Received → Washing → Ironing → Quality Check → Ready`, send pieces to rewash with a reason, and automatically mark an order **Ready** only when **all** its pieces are Ready.
6. **Royalty** — Editable royalty `%` per franchise store (Head Office only), calculated as `(sales after discount, before tax) × royalty %`, monthly table with Paid/Pending, record payment form, and printable statement.
7. **Other Working Menus:** Customers (directory + wallet top-up + order history), Payments (receipt book), Pickup & Delivery (mobile-friendly Driver stop list with **Collected / Delivered / Could Not Complete**), Inventory (low-stock alerts + `+/-`), Price List (editable rates synced live to New Order), Stores & Staff, and Reports (charts, CSV export, print).
