# Parihara Backend (Java 21 + Spring Boot + PostgreSQL)

Backend REST API service for **PARIHARA – Direct Donor-Recipient Fundraising Information Platform**.  
**Owner:** Vijayakumar M

## Key Architecture Rules
- **Zero Payment Handling:** No payment gateway, in-app UPI collection, money holding, payouts, refunds, or donation receipts. Optional static `upiId` and `UPI_QR` images are stored strictly as off-platform informational details.
- **No OTP:** Email and BCrypt-hashed password authentication using Spring Security + stateless JWT.
- **Triple-Gate Disclosure:** Recipient `contactInfo`, `bankDetails`, `upiId`, and `upiQrDocId` are returned only when `(status is APPROVED/ACTIVE) AND (viewer is logged in) AND (consentShareDetails == true)`.
- **Strict Document & Verification Rules:** `IDENTITY`, `MEDICAL`, `FINANCIAL`, and `UPI_QR` files are restricted by role (`IDENTITY` proof required on campaign submission; `ADMIN` approval requires verification remarks and surfaces automated `fraudWarnings` for missing proof or duplicate bank/UPI/phone numbers across accounts).
- **Support Claim Verification & Consent Enforcement:** Donor support acknowledgements (`POST /api/campaigns/{id}/acknowledgements`) are blocked unless the campaign is `ACTIVE`, verified, and `consentShareDetails == true`, and remain `Unverified` until confirmed by the Recipient (`POST /api/campaigns/{id}/acknowledgements/{supportId}/verify`).

## 1. PostgreSQL Setup (`parihara_db` Ready)
Database `parihara_db` is initialized on `localhost:5432` with all 9 tables (`database/schema.sql`) and 4 seeded categories (`database/seed.sql`), validated via `spring.jpa.hibernate.ddl-auto=validate`.

## 2. Configuration & Environment Variables
`application.properties` defaults to `jdbc:postgresql://localhost:5432/parihara_db`, user `postgres`, and server port `8085` (since port `8080` is occupied on this host). You can override any setting via environment variables or `application-local.properties`:
```powershell
$env:SERVER_PORT="8085"
$env:DB_URL="jdbc:postgresql://localhost:5432/parihara_db"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="<your-password>"
$env:ADMIN_SEED_PASSWORD="<optional-dev-admin-password>"
```

## 3. Build, Test, and Run
Using Maven (or IntelliJ IDEA Maven):
```powershell
# Run automated integration tests (H2 PostgreSQL compatibility profile)
mvn test

# Run live backend server against PostgreSQL 18 (http://localhost:8085)
mvn spring-boot:run
```

## 4. Postman Collection
Import `postman/Parihara_API.postman_collection.json` into Postman (pre-configured with `baseUrl = http://localhost:8085`) to test Auth, Categories, Campaigns, Documents, Self-Reported Progress/Acknowledgements, Admin Verification, Complaints, Notifications, and Audit Logs.
