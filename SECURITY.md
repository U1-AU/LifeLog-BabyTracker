# Security Policy

## Security-First Design Principles

**LifeLog · Private Family Care** is engineered as a local-first, privacy-first family care workspace:

- **Authenticated Encryption at Rest:** Family profiles, care timelines, linked doctors, reminders, caregiver names and caregiver profile scopes are sealed in SQLite using **AES-256-GCM** with authenticated associated data. Session and access-key tokens are stored as hashes. Roles, session expiry and CSRF values are stored as SQLite metadata. Passphrase-protected family backups use **scrypt** key derivation (N=2^17 for new files) + AES-256-GCM.
- **No Child Photo or Video Retention:** The backend rejects embedded base64/data URIs and unexpected media fields. Built-in illustrated avatars are used for all profiles and caregivers. The assistant’s optional preview uses an in-memory browser object URL for the selected file. It revokes the URL when replaced, cleared, hidden or closed. There is no media upload endpoint or clinical media assessment.
- **On-Device Visual Scanning Only:** When enabled (`LIFELOG_DEMO_CAMERA=1` on loopback/HTTPS), formula label OCR (`tesseract.js`) and barcode decoding (`@zxing/browser`) execute in browser memory only. Camera streams, video frames, and extracted label text are never transmitted to the server.
- **Zero Tracking or Advertising:** No analytics SDKs, advertising beacons, third-party fonts loaded over CDNs, or training on family records.
- **Strict Session & Transport Controls:**
  - `HttpOnly; SameSite=Strict` cookies backed by SHA-256 hashed credentials and sliding 1-hour idle / 24-hour absolute session expiry.
  - CSRF tokens on authenticated writes, `Origin` / `Sec-Fetch-Site` validation, strict `Content-Security-Policy`, `Cache-Control: no-store`, and `X-Frame-Options: SAMEORIGIN` for the built-in device previews.
  - Owner-key rotation revokes prior owner sessions and issues a fresh session to the device that requested the change.
  - Per-profile caregiver scoping (`owner`, `editor`, `viewer`) enforced server-side.
  - Optional private LAN transport (`npm run start:trusted`) enforces mutual TLS client certificates, IP allowlisting, and private IPv4 binding.
- **Offline Drafts:** Pending entries live in the unlocked tab’s memory. Sync them before leaving or locking the workspace. The static service worker caches the app shell and excludes all API responses.
- **Backups:** Encrypted backup files include family records but exclude caregiver accounts, approval settings and the audit log. Restore verifies the passphrase, envelope, record structure, field types and profile links before replacing family records. The replaced records stay encrypted in the database for up to 24 hours so an owner can undo a mistaken restore, then are removed at the next undo request or restart. Deleting a profile removes that copy at once. Older `lifelog-backup-v1` files still restore.
- **Record Key:** LifeLog refuses to start if the record key is missing or does not fit the database. It never replaces a key while family records exist. Keep a copy of the key (`record.key`, or the file at `LIFELOG_KEY_PATH`) apart from the database, because a copied database cannot be opened without it.
- **Lost Owner Key:** `npm run recover` lists the families stored on this computer. Running it again with a family's number (`npm run recover -- 1`) issues a new owner key, signs out that owner's devices and adds an audit entry. It needs the record key and database files, which already give full access to the records.
- **Safe External Directories:** Doctor/clinic finder and Australian retail search links intentionally omit child names, ages, and personal health logs, transmitting only explicit public clinic/product search terms when clicked. Saved doctor websites require `https://` URLs.

## Current Prototype Scope & Release Gates

This repository is a standalone development build using fictional demonstration records only. It is **not** cleared for public multi-tenant hosting or clinical deployment without:

1. Separating encryption key custody (HSM / KMS / OS keychain) from the SQLite database directory.
2. Independent penetration testing and threat modelling of authentication, recovery, backup lifecycle, and LAN TLS enrollment.
3. Independent clinical and privacy governance sign-off for gestational illustrations, reference ranges, and caregiver permissions.

See [`docs/release-validation.md`](docs/release-validation.md) for the complete release gate checklist.

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories (`Security > Advisories > Report a vulnerability`) rather than opening a public issue. Include reproduction steps, affected component, and potential impact.
