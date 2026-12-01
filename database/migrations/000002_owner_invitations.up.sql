-- ====================================================================
-- VILLARÉ — VILLA RENTAL & MANAGEMENT SYSTEM
-- PostgreSQL Database Migration: 000002_owner_invitations.up.sql
-- Description: Strict Owner Invitation System & Security Governance
-- ====================================================================

-- 1. Owner Invitations Table
CREATE TABLE IF NOT EXISTS owner_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(150) NOT NULL,
    token_hash VARCHAR(128) NOT NULL UNIQUE, -- SHA-256 hex string (64 chars)
    allowed_role VARCHAR(20) NOT NULL DEFAULT 'OWNER',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, ACCEPTED, REVOKED, EXPIRED
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    used_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    notes TEXT
);

CREATE INDEX idx_owner_invitations_email ON owner_invitations(email);
CREATE INDEX idx_owner_invitations_token_hash ON owner_invitations(token_hash);
CREATE INDEX idx_owner_invitations_status ON owner_invitations(status);
CREATE INDEX idx_owner_invitations_expires_at ON owner_invitations(expires_at);

-- 2. Enhance Audit Logs with Indexing and IP/User tracking
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
