# PARIHARA – Direct Donor-Recipient Fundraising Information Platformm

Parihara connects individuals seeking financial assistance (`Recipients`) with supporters (`Donors`) through Admin-verified campaigns while keeping all money transfers strictly **off-platform**.

- **Frontend:** `Darshan Parameshwar Moger` (`React.js` — upcoming)
- **Backend:** `Vijayakumar M` (`Java 21`, `Spring Boot 3.5.14`, `Spring Security`, `JWT`, `PostgreSQL 18`)

## Core Platform Boundaries
- **Zero Money Handling:** No payment gateways, UPI options, escrow, payouts, refunds, or donation receipts.
- **No OTP:** Email and BCrypt-hashed password authentication using Spring Security + stateless JWT.
- **No Cloud Storage:** Campaign images and private verification documents are persisted directly in PostgreSQL (`BYTEA`).
- **Triple-Gate Disclosure:** Contact and bank details are exposed only when `(campaign is APPROVED/ACTIVE) AND (viewer is logged in) AND (consentShareDetails == true)`.

## Repository Structure
- `backend/` — Spring Boot 3.5.14 REST API, PostgreSQL schema/seed SQL (`database/`), integration tests, and Postman collection (`postman/`).
- `PARIHARA_PROJECT_DOCUMENTATION.docx` — Full project specification.
- `PARIHARA_DAY1_BACKEND_PLAN.docx` — Day 1 backend plan, schema design, lifecycle, and API specification.
- `PARIHARA_BACKEND_IMPLEMENTATION_DOC.docx` — Day 1 + Day 2 backend implementation and verification documentation.
- `DAY1_WORK_LOG.md` — Backend execution checklist and engineering notes.
- `BACKEND_TEST_REPORT.txt` — Live PostgreSQL 18 91-case API & edge-case verification report (`91/91` passing).

## Quickstart (Backend)
1. Create PostgreSQL database `parihara_db` and apply `backend/database/schema.sql` and `backend/database/seed.sql`.
2. Copy `backend/src/main/resources/application-local.properties.example` to `application-local.properties` (git-ignored) and set your local PostgreSQL password (or pass `DB_PASSWORD` via environment variable).
3. Run tests or start the backend:
   ```powershell
   cd backend
   mvn test
   mvn spring-boot:run
   ```
4. Import `backend/postman/Parihara_API.postman_collection.json` into Postman (`baseUrl = http://localhost:8085`).
