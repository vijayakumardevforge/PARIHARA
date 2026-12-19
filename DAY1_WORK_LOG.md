# PARIHARA — Backend Engineering Work Log (Day 1 + Day 2 Completed Today)

**Owner:** Vijayakumar M (Backend Developer)  
**Frontend Counterpart:** Darshan Parameshwar Moger (`React.js` — untouched per instruction)  
**Completed Scope Today (Dec 19, 2026):** **Day 1** (PostgreSQL DB/Schema, Architecture & Spring Boot Setup) **+** **Day 2** (Full Backend APIs, JWT Security, Lifecycle, Moderation, Documents, Support Logs, Alerts & Audit)  
**Stack Built:** Java 21 · Spring Boot 3.5.14 · Spring Security · JWT (`jjwt 0.13.0`) · Spring Data JPA · PostgreSQL 18 (`parihara_db`) · Postman Collection  
**Hard Constraints Enforced:** No Cloud Storage (`PostgreSQL BYTEA`) · No OTP · No Payment Gateway / UPI / Payouts / Refunds

---

## 1. Completed Today (Verified)
- [x] Analyzed source documentation and prepared `PARIHARA_PROJECT_DOCUMENTATION.docx` (User Personas, 4-Day Timeline, page borders, no Cloud Storage).
- [x] Authored Day 1 plan & specs (`PARIHARA_DAY1_BACKEND_PLAN.docx`) and full Day 1+2 implementation doc (`PARIHARA_BACKEND_IMPLEMENTATION_DOC.docx`).
- [x] Created PostgreSQL database `parihara_db` on `localhost:5432` (PostgreSQL 18.3), applied `backend/database/schema.sql` (9 tables, 7 indexes) and `backend/database/seed.sql` (4 categories: `Education`, `Medical`, `Emergency`, `Disaster Relief`).
- [x] Bootstrapped Spring Boot 3.5.14 + Java 21 Maven project (`backend/pom.xml`, `application.properties`, `application-test.properties`).
- [x] Verified live Spring Boot startup against `parihara_db` with `spring.jpa.hibernate.ddl-auto=validate` and live HTTP `GET http://localhost:8085/api/categories` returning all 4 PostgreSQL rows (port configured to `8085` because `8080` is already in use on this machine).
- [x] Implemented `Spring Security` + `JWT` stateless auth (`BCrypt`, no OTP, single-account dual `DONOR + RECIPIENT` roles, `ADMIN` self-assignment blocked, account deactivation & PII anonymization).
- [x] Implemented all 9 JPA entities, 8 repositories, 5 DTO modules, 9 services, 9 REST controllers, global exception handler, and `CampaignExpiryScheduler`.
- [x] Enforced 11-state campaign lifecycle + major post-approval edit re-review, triple-gate contact/bank disclosure, Owner+Admin document access, donor PII masking, complaints/suspension, in-app notifications, and append-only `audit_logs`.
- [x] Created Postman collection (`backend/postman/Parihara_API.postman_collection.json`, `baseUrl = http://localhost:8085`) and backend run guide (`backend/README.md`).
- [x] Verified full build & integration tests (`mvn test` using `test` profile): **3 tests run, 0 failures, 0 errors, 0 skipped (BUILD SUCCESS)**.
- [x] Executed exhaustive **91-case live PostgreSQL 18 API & edge-case suite** (`http://127.0.0.1:8085` against `parihara_db`), fixed all 8 Spring MVC `4xx` exception mappings in `GlobalExceptionHandler.java`, and re-verified **`91/91` passed, `0` failed** in `BACKEND_TEST_REPORT.txt` (database restored to clean seeded state: `4` categories, `0` test rows).

---

## 2. Remaining Steps (For Day 3 Integration & Day 4 Testing)
- [ ] Start local backend whenever ready via IntelliJ IDEA (`PariharaBackendApplication`) or `mvn spring-boot:run` (optionally set `ADMIN_SEED_PASSWORD` to create an admin login) and import `backend/postman/Parihara_API.postman_collection.json`.
- [ ] Initialize Git repo / push `D:\PARIHARA\backend` to GitHub when ready to coordinate with Darshan for Day 3 frontend integration (set/override `DB_PASSWORD` via environment variable rather than committing local credentials).
- [ ] Run Day 4 manual API verification tests in Postman.

---

## 3. Session Notes
- **Date:** 2026-12-19
- **Local PostgreSQL Notes:** `parihara_db` created and verified under PostgreSQL 18.3 (`postgres` user). Tomcat port set to `8085` (`${SERVER_PORT:8085}`) because port `8080` is occupied on the local machine.
- **Bug Fixed During Testing:** Fixed `AuthAndUserService.updateRoles(...)` so unchanged roles are retained in-place rather than removed/re-inserted within one Hibernate flush (`UNIQUE(user_id, role)` constraint safety), and added `WebConfig` (`VIA_DTO` paged serialization) + `@DirtiesContext` per integration test.
