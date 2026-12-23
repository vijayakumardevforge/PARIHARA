-- Parihara PostgreSQL Database Schema (9 Core Entities)
-- Zero-Payment Information Platform | No Cloud Storage | No OTP

CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    phone           VARCHAR(30),
    account_status  VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                    CHECK (account_status IN ('ACTIVE', 'DEACTIVATED', 'DELETED')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_roles (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role        VARCHAR(20) NOT NULL CHECK (role IN ('DONOR', 'RECIPIENT', 'ADMIN')),
    UNIQUE (user_id, role)
);

CREATE TABLE IF NOT EXISTS categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(300),
    is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS campaigns (
    id                       BIGSERIAL PRIMARY KEY,
    unique_ref               VARCHAR(40) NOT NULL UNIQUE,
    recipient_id             BIGINT NOT NULL REFERENCES users(id),
    category_id              BIGINT NOT NULL REFERENCES categories(id),
    title                    VARCHAR(200) NOT NULL,
    purpose                  VARCHAR(250) NOT NULL,
    description              TEXT NOT NULL,
    target_amount            NUMERIC(14, 2) NOT NULL CHECK (target_amount > 0),
    reported_received_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (reported_received_amount >= 0),
    deadline                 DATE NOT NULL,
    status                   VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
                             CHECK (status IN (
                                 'DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW',
                                 'CHANGES_REQUESTED', 'APPROVED', 'ACTIVE',
                                 'COMPLETED', 'EXPIRED', 'REJECTED',
                                 'SUSPENDED', 'CANCELLED'
                             )),
    consent_share_details    BOOLEAN NOT NULL DEFAULT FALSE,
    public_share_enabled     BOOLEAN NOT NULL DEFAULT FALSE,
    contact_phone            VARCHAR(30),
    contact_email            VARCHAR(180),
    bank_account_holder      VARCHAR(150),
    bank_account_number      VARCHAR(50),
    bank_ifsc                VARCHAR(20),
    bank_name                VARCHAR(150),
    upi_id                   VARCHAR(100),
    admin_remarks            TEXT,
    created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_documents (
    id              BIGSERIAL PRIMARY KEY,
    campaign_id     BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    uploaded_by     BIGINT NOT NULL REFERENCES users(id),
    doc_type        VARCHAR(20) NOT NULL CHECK (doc_type IN ('IMAGE', 'IDENTITY', 'MEDICAL', 'FINANCIAL', 'UPI_QR')),
    file_name       VARCHAR(255) NOT NULL,
    content_type    VARCHAR(100) NOT NULL,
    file_size       BIGINT NOT NULL,
    file_data       BYTEA NOT NULL,
    uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_updates (
    id                    BIGSERIAL PRIMARY KEY,
    unique_ref            VARCHAR(40) NOT NULL UNIQUE,
    campaign_id           BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    user_id               BIGINT NOT NULL REFERENCES users(id),
    entered_by_role       VARCHAR(20) NOT NULL CHECK (entered_by_role IN ('DONOR', 'RECIPIENT')),
    amount                NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    acknowledgement_note  VARCHAR(500),
    is_verified           BOOLEAN NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
    id            BIGSERIAL PRIMARY KEY,
    campaign_id   BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    reporter_id   BIGINT NOT NULL REFERENCES users(id),
    reason        VARCHAR(150) NOT NULL,
    details       TEXT NOT NULL,
    status        VARCHAR(20) NOT NULL DEFAULT 'OPEN'
                  CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED', 'DISMISSED')),
    admin_notes   TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS notifications (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type          VARCHAR(40) NOT NULL,
    title         VARCHAR(150) NOT NULL,
    message       VARCHAR(500) NOT NULL,
    reference_id  BIGINT,
    is_read       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    actor_id        BIGINT REFERENCES users(id),
    entity_type     VARCHAR(50) NOT NULL,
    entity_id       BIGINT NOT NULL,
    action          VARCHAR(60) NOT NULL,
    previous_state  VARCHAR(50),
    new_state       VARCHAR(50),
    remarks         VARCHAR(500),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_status_category ON campaigns(status, category_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_recipient ON campaigns(recipient_id);
CREATE INDEX IF NOT EXISTS idx_campaign_docs_campaign ON campaign_documents(campaign_id);
CREATE INDEX IF NOT EXISTS idx_support_updates_campaign ON support_updates(campaign_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
