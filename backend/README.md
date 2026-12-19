# Parihara Backend (Java 21 + Spring Boot + PostgreSQL)

Backend REST API service for **PARIHARA – Direct Donor-Recipient Fundraising Information Platform**.  
**Owner:** Vijayakumar M

## Key Architecture Rules
- **Zero Payment Handling:** No payment gateway, UPI endpoints, money holding, payouts, refunds, or donation receipts.
- **No OTP:** Email and BCrypt-hashed password authentication using Spring Security + stateless JWT.
- **Triple-Gate Disclosure:** Recipient `contactInfo` and `bankDetails` are returned only when `(status is APPROVED/ACTIVE) AND (viewer is logged in) AND (consentShareDetails == true)`.
- **Strict Document Isolation:** `IDENTITY`, `MEDICAL`, and `FINANCIAL` files are strictly accessible only to the owning Recipient and `ADMIN`.

## 1. PostgreSQL Setup (`parihara_db` Ready)
Database `parihara_db` is already initialized on `localhost:5432` with all 9 tables (`database/schema.sql`) and 4 seeded categories (`database/seed.sql`), validated via `spring.jpa.hibernate.ddl-auto=validate`.

## 2. Configuration & Environment Variables
`application.properties` defaults to `jdbc:postgresql://localhost:5432/parihara_db`, user `postgres`, and server port `8085` (since port `8080` is occupied on this host). You can override any setting via environment variables:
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
