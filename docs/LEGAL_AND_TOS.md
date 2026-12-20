# LifeLog · Private Family Care — Legal, Terms of Service, Privacy & Security Baseline

> **IMPORTANT LAUNCH GATE:** LifeLog is currently in **local demonstration / pre-release mode**. Before any public launch, App Store / Google Play distribution, or paid subscription billing, independent Australian legal counsel, clinical safety reviewers, and security penetration testers must review and sign off on these terms and technical controls.

## 1. Terms of Service (Summary)
- **Eligibility & Household Ownership:** Account holders must be 18+ (or legal guardians). A Workspace Owner controls family invitations, caregiver roles (`owner`, `editor`, `viewer`), per-child profile scoping, and member revocation.
- **Acceptable Use:** LifeLog is strictly for private personal family care logging. Caregivers must not upload unlawful content, attempt unauthorised access across households, or misrepresent LifeLog outputs as clinical diagnoses.
- **Subscriptions & Add-ons (Australian Consumer Law):** Paid tiers (`Family Plus`, `Pregnancy+ Premium Add-on`) shown in the local build are preview simulations. Production billing must comply with the **Australian Consumer Law (ACL)**, Apple App Store / Google Play billing rules, transparent renewal notices, and 1-click cancellation.

## 2. Privacy Policy & Australian Privacy Principles (Privacy Act 1988)
- **Data Minimisation & Zero Photo/Video Retention:** LifeLog never stores personal child photos or videos on its servers. Product/label scanning (`Tesseract.js` / `ZXing`) runs exclusively in browser memory and clears frames on completion, timeout, cancellation, or navigation.
- **No Ads, No Data Selling, No AI Model Training:** Family health logs, pregnancy journals, and assistant conversations are never sold, shared with advertisers, or used to train external AI models.
- **Encryption & Access Controls:**
  - Family records are encrypted at rest with authenticated **AES-256-GCM** storage.
  - Every API route enforces authenticated session cookies, **CSRF token verification**, strict **household isolation**, **per-profile scoping**, **rate limiting**, and **non-cacheable (`Cache-Control: no-store`)** responses.
  - Security-sensitive actions (key creation, revocation, backup export/restore, profile updates/deletions) are recorded in the **Security Audit Log**.
- **Access, Export & Deletion Rights:** Families can export an encrypted backup (`lifelog-encrypted-backup.json`), export doctor-ready PDFs, or delete child profiles and revoke caregiver keys at any time.

## 3. Clinical & Emergency Disclaimer (Non-Diagnostic)
- **Not a Medical Device:** LifeLog is **not** a TGA-approved medical device and does **not** provide medical diagnoses, dosing calculations, feeding prescriptions, or clinical triage.
- **Educational Guidance Only:** Growth charts do not compute clinical percentiles or corrected gestational age; 3D pregnancy models are educational visualisations.
- **Safety Flagging & Emergency Routing:** When dangerous symptoms, ingestions, or severe distress are detected in log entries, LifeLog surfaces immediate severity-matched authority links:
  - **Life-threatening emergency:** Triple Zero (**000** in Australia)
  - **Poisoning / ingestion:** Poisons Information Centre (**13 11 26**)
  - **24/7 Registered Nurse Advice:** healthdirect (**1800 022 222**)
  - **Perinatal & Family Support:** PANDA (**1300 726 306**), Lifeline (**13 11 14**), 1800RESPECT (**1800 737 732**)

## 4. Remaining Legal & Security Release Gates
1. Production identity verification (Sign in with Apple, Google OAuth, verified Email/Passkey) replacing local preview links.
2. Independent penetration test, KMS/HSM key separation, and encrypted off-device backup recovery.
3. Independent clinical safety review (aligned with RACGP / ACSQHC digital health guidance) and formal Privacy Impact Assessment (PIA).
