# HealthCopilot — Real-World Production Readiness Checklist

## Already Built Into This Codebase
- Email OTP verification, Google Sign-In/Sign-Up, Forgot/Reset Password, and strict account deletion (`DELETE /api/profile` clears documents, files on disk, chats, meds, visits, timeline, profiles, and consents).
- **Data Portability Export:** `GET /api/profile/export` and **Download My Data** button in Profile Settings (JSON download stripping passwords, OTP hashes, tokens, and server file paths).
- **Family Profile Isolation:** Separate records, trends, meds, appointments, timeline events, and AI chat history per family member profile.
- **Strict CORS & Security Headers:** No `*.vercel.app` wildcard in `backend/src/app.js`; configurable via `CORS_ALLOWED_ORIGINS`. Includes `helmet`, `Referrer-Policy`, `Permissions-Policy`, rate limiting, and `no-store` cache headers for SPA HTML in `frontend/nginx.conf`.
- **Single-Pass Gemini Vision + Fast Neural TTS:** Accurate table/report reading and progressive sentence-chunked voice playback.
- **Graceful Shutdown:** `SIGTERM` / `SIGINT` handlers in `backend/src/server.js` stop the scheduler and HTTP server cleanly.
- **Route Code-Splitting & Print Summary:** Lazy-loaded pages (`279 kB` initial bundle) + printable `/visit-summary` Doctor Visit Summary.

## External Steps Required Before Public Patient Launch
These require your own cloud accounts, custom domain, and legal/clinical review:

1. **HTTPS, Domain & Hosting**
   - Put frontend and backend behind TLS/HTTPS on a real domain.
   - Set `NODE_ENV=production`, `CLIENT_URL=https://yourdomain.com`, and `CORS_ALLOWED_ORIGINS=https://yourdomain.com`.
2. **Database & File Storage**
   - Migrate MongoDB to a managed cluster (e.g., MongoDB Atlas) with encryption at rest, point-in-time backups, and private network access.
   - Replace the local `uploads/` Docker volume with encrypted private cloud object storage (S3, GCS, or Cloudflare R2) accessed only via short-lived signed URLs.
3. **Transactional Email**
   - Replace personal Gmail SMTP with a verified domain on Resend, Brevo, or SendGrid and configure `SPF`, `DKIM`, and `DMARC` DNS records.
4. **Secrets & Credential Rotation**
   - Store `JWT_SECRET`, `AI_API_KEY`, `SMTP_PASS`, and `MONGODB_URI` in a cloud secrets manager (never commit `.env`).
   - Rotate any API key or app password that was ever pasted into code or shared externally.
5. **Legal & Healthcare Compliance**
   - Obtain lawyer-reviewed Privacy Policy, Terms of Service, and explicit patient consent logs aligned with applicable laws (e.g., **India DPDP Act 2023**, or **HIPAA** with a signed BAA for US users).
   - Upgrade AI API usage to an enterprise tier with zero-data-retention / non-training guarantees before processing real patient health records.
   - Have licensed clinicians review medical phrasing, lab reference ranges, and emergency/crisis escalation behavior.
6. **Observability, Durable Jobs & Testing**
   - Add error monitoring (e.g., Sentry) and uptime alerts configured to scrub patient health text from logs.
   - Move medication reminders to a durable queue/cron worker with real push/SMS/email delivery.
   - Run automated browser E2E tests (Playwright) across desktop & mobile widths (English & Telugu), plus keyboard/screen-reader accessibility checks.
