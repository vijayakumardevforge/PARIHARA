# Parihara Frontend (React + Vite)

Frontend web application for **PARIHARA – Direct Donor-Recipient Fundraising Information Platform**.  
**Owner:** Darshan Parameshwar Moger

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
- Home Page (`/`) — Hero, platform stats, search/category/status filter, featured campaigns
- Register (`/register`) & Login (`/login`) — Email/password JWT auth (no OTP), Donor/Recipient/Both roles
- Campaign Details (`/campaigns/:id`) — Triple-gated contact/bank disclosure, self-reported acknowledgements, report modal
- Donor Dashboard (`/donor`) — Browse campaigns & self-reported support history
- Recipient Dashboard (`/recipient`) & 5-Step Create/Edit Wizard (`/recipient/campaigns/new`)
- Admin Panel (`/admin`) — KPIs, category donut & status bar charts, verification queue, Blob doc viewer, users, categories, complaints, audit logs
- Notifications (`/notifications`) & Profile/Role Settings (`/settings`)
