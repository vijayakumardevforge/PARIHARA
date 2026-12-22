# Parihara Frontend (React + Vite)

Frontend web application for **PARIHARA – Direct Donor-Recipient Fundraising Information Platform**.  
**Owner:** Darshan Parameshwar Moger

## Design System
- **Palette:** Forest Green (`#12382D`), Deep Green (`#0D2922`), Warm Ivory (`#F7F2E8`), Light Cream (`#FCF9F2`), Burnt Orange (`#E88727`), Muted Sage (`#CBD8C5`), and Charcoal (`#252923`).
- **Typography & Icons:** `Inter` webfont (`Caveat` only where noted) and `lucide-react` icons, paired with custom editorial illustrations and live-data sparkline KPI cards (`KpiStatCard`).

## Run Locally
1. Ensure the Spring Boot backend is running on `http://localhost:8085`.
2. (Optional) Create `frontend/.env` with `VITE_API_BASE_URL=http://localhost:8085`.
3. Install dependencies and start the dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.

## Production Build
```powershell
npm run build
```

## Screens Included
- **Home Page (`/`)** — Full-width editorial hero, live platform stats (`KpiStatCard`), zero-payment notice, search/category/status filter, and verified campaign cards (redirects authenticated users to their primary dashboard).
- **Register (`/register`) & Login (`/login`)** — Email/password JWT auth (no OTP, no Forgot Password link), Donor/Recipient/Both role selection.
- **Campaign Details (`/campaigns/:id`)** — Triple-gated contact/bank/static UPI & QR disclosure, 1-click **Enable Sharing Consent** / **Hide Contact & Bank Details** toggle for campaign owners, Donor off-platform claim logging (blocked unless verified + consent shared), inline Recipient claim confirmation, and report modal.
- **Donor Dashboard (`/donor`)** — Pinned sidebar, search bar, Overview (hero, sparkline KPIs, Active Campaigns, Quick Actions, dual-role Recipient shortcut, Support History), Explore tab, and Support History tab.
- **Recipient Dashboard (`/recipient`) & 5-Step Wizard (`/recipient/campaigns/new`)** — My Campaigns, **Confirm Donor Claims** (`Confirm Received` / `Not Received`), **Update Received Amount**, and guided wizard defaulting Step 4 to private `IDENTITY`, supporting optional static `UPI ID` / `UPI_QR` in Step 3, and guarding Step 5 Sharing Consent on submission.
- **Admin Panel (`/admin`)** — KPIs, category donut & status bar charts, Verification Queue, automated `fraudWarnings` & Sharing Consent OFF notice, mandatory identity-inspection checklist & remarks on approval, Blob document viewer, user management, categories, complaints, and audit logs.
- **Notifications (`/notifications`) & Profile/Role Settings (`/settings`)** — Actionable notifications, dual-role switching (`JWT` refresh), and account deactivation.
