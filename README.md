# PARIHARA – Direct Donor-Recipient Fundraising Information Platform

Parihara connects individuals seeking financial assistance (`Recipients`) with supporters (`Donors`) through Admin-verified campaigns while keeping all money transfers strictly **off-platform**.

- **Frontend:** `Darshan Parameshwar Moger` (`React 19`, `Vite 6`, `Lucide React` — redesigned in Forest Green, Warm Ivory, Burnt Orange & Muted Sage)
- **Backend:** `Vijayakumar M` (`Java 21`, `Spring Boot 3.5.14`, `Spring Security`, `JWT`, `PostgreSQL 18`)

## Core Platform Boundaries
- **Zero Money Handling:** No payment gateways, in-app UPI collection, escrow, payouts, refunds, or donation receipts. Recipients may optionally provide a static `upiId` and `UPI_QR` image purely as off-platform reference info under the Triple-Gate rule.
- **No OTP / No Forgot Password Link:** Email and BCrypt-hashed password authentication using Spring Security + stateless JWT.
- **No Cloud Storage:** Campaign images, private verification documents (`IDENTITY`, `MEDICAL`, `FINANCIAL`), and optional static `UPI_QR` images are persisted directly in PostgreSQL (`BYTEA`).
- **Triple-Gate Disclosure:** Contact, bank, and optional static UPI details are exposed only when `(campaign is APPROVED/ACTIVE) AND (viewer is logged in) AND (consentShareDetails == true)`.
- **Mandatory Verification & Consent Guards:**
  - Submitting a campaign requires at least one private `IDENTITY` proof; `MEDICAL` and `FINANCIAL` documents remain restricted to the owner and `ADMIN`.
  - Admin approval requires inspection confirmation and non-empty verification remarks, supported by automated `fraudWarnings` (missing supporting proof and duplicate bank/UPI/phone detection across recipients).
  - Donor off-platform support claims (`POST /api/campaigns/{id}/acknowledgements`) require the campaign to be `ACTIVE`, Admin-verified, and `consentShareDetails == true`, staying `Unverified` until the Recipient confirms bank receipt (`Confirm Received` / `Not Received`).

## Repository Structure
- `backend/` — Spring Boot 3.5.14 REST API, PostgreSQL schema/seed SQL (`database/`), integration tests, and Postman collection (`postman/`).
- `frontend/` — React 19 + Vite 6 responsive SPA (Public Home, Auth, Donor/Recipient Dashboards, 5-Step Campaign Wizard, Campaign Details, Notifications, Profile & Roles, and Admin Console).
- `PARIHARA_PROJECT_DOCUMENTATION.docx` — Project specification, modules, owners, and system architecture.
- `PARIHARA_DAY1_BACKEND_PLAN.docx` — Day 1 backend plan, schema design, lifecycle, and API specification.
- `PARIHARA_BACKEND_IMPLEMENTATION_DOC.docx` — Backend implementation and verification documentation.
- `DAY1_WORK_LOG.md` — Backend execution checklist and engineering notes.
- `BACKEND_TEST_REPORT.txt` — Live PostgreSQL 18 API & edge-case verification report (`91/91` passing).

## Quickstart (Local)

### 1. Backend (`http://localhost:8085`)
1. Create PostgreSQL database `parihara_db` and apply `backend/database/schema.sql` and `backend/database/seed.sql`.
2. Copy `backend/src/main/resources/application-local.properties.example` to `application-local.properties` (git-ignored) and set your local PostgreSQL password (or pass `DB_PASSWORD` via environment variable).
3. Run tests or start the backend:
   ```powershell
   cd backend
   mvn test
   mvn spring-boot:run
   ```
4. Import `backend/postman/Parihara_API.postman_collection.json` into Postman (`baseUrl = http://localhost:8085`).

### 2. Frontend (`http://localhost:5173`)
1. Ensure the Spring Boot backend is running on `http://localhost:8085`.
2. Install dependencies and start Vite:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.
