# Thandiza — Authentication & Demo Login Credentials

> **Demo data only.** These accounts exist so judges and testers can try every role.
> Change `DEMO_PASSWORD` in `src/lib/auth.ts` (and re-seed) before using Thandiza with real people.

## Sign-in page

- Local: <http://localhost:3000/login>
- Live: <https://thandiza.vercel.app/login>

The login page also has one-click buttons for the three main demo accounts.

## Shared demo password

```
Thandiza@2026
```

Every seeded account uses this password.

## All demo accounts

| # | Name | Email (username) | Password | Role | Department | Job title | What they can do |
|---|------|------------------|----------|------|------------|-----------|------------------|
| 1 | Mwila Banda | `mwila.banda@infratel.co.zm` | `Thandiza@2026` | **Employee** | Finance | Finance Analyst | Raise tickets, Ask Nzeru, track own tickets, rate & close |
| 2 | Chanda Mulenga | `chanda.mulenga@infratel.co.zm` | `Thandiza@2026` | **Employee** | HR | HR Officer | Same as above |
| 3 | Natasha Phiri | `natasha.phiri@infratel.co.zm` | `Thandiza@2026` | **Agent** | IT | Service Desk Engineer | Work the whole queue, AI co-pilot, raise changes & problems, reports |
| 4 | Joseph Tembo | `joseph.tembo@infratel.co.zm` | `Thandiza@2026` | **Agent** | IT | Network Engineer | Same as Natasha |
| 5 | Grace Zulu | `grace.zulu@infratel.co.zm` | `Thandiza@2026` | **Manager** | IT | Head of IT Operations | Everything agents can do **plus** approve/reject changes (CAB) and reset the demo data |
| 6 | Bwalya Mwansa | `bwalya.mwansa@infratel.co.zm` | `Thandiza@2026` | Employee | Customer Service | Customer Care Lead | Employee view |
| 7 | Kondwani Lungu | `kondwani.lungu@infratel.co.zm` | `Thandiza@2026` | Employee | Facilities | Facilities Coordinator | Employee view |
| 8 | Thandiwe Sakala | `thandiwe.sakala@infratel.co.zm` | `Thandiza@2026` | Agent | HR | HR Business Partner | Agent view (handles HR tickets) |
| 9 | Musonda Kapata | `musonda.kapata@infratel.co.zm` | `Thandiza@2026` | Employee | Sales | Account Manager | Employee view |

### Suggested demo script (5 minutes)

1. **Mwila (Employee)** — on a phone, *Raise ticket* → type "VPN keeps disconnecting at home" → watch Nzeru suggest category, priority and fixes → submit.
2. **Natasha (Agent)** — open the ticket → *Diagnose with Nzeru* → *Use this reply* → send → resolve.
3. **Mwila** — rate the ticket ★★★★★ and close it.
4. **Grace (Head of IT)** — Dashboard (SLA %, Nzeru briefing, pattern alert) → *Changes* → approve the firewall change → *Reports* → export CSV.

## How login works (security)

| Piece | How it is done |
|-------|----------------|
| Password storage | Never stored as text. Each password is stored as a **salted scrypt hash** (`scrypt:<salt>:<hash>`) in the `users.password_hash` column. |
| Checking a password | `POST /api/auth/login` re-hashes the typed password with the stored salt and compares in constant time (`timingSafeEqual`). |
| Session | On success the server sets an **httpOnly, SameSite=Lax cookie** `th_session` (Secure on Vercel) valid for 7 days. |
| Tamper-proofing | The cookie is `userId.expiry.signature`. The signature is an **HMAC-SHA256** made with the server-only `AUTH_SECRET`. Editing the cookie breaks the signature and the request is rejected. |
| Role-based access | Every API route looks up the user from the cookie and checks the role: employees only see their own tickets and never see internal notes; only agents/managers see dashboards and reports; only managers approve changes. |
| Sign out | `POST /api/auth/logout` clears the cookie. |

### Auth endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/auth/login` | Body `{ "email", "password" }` → user profile + session cookie |
| `POST` | `/api/auth/logout` | Clears the session cookie |
| `GET` | `/api/auth/me` | Returns the signed-in user, or `401` |

### Environment variables used by auth

| Name | Where | Notes |
|------|-------|-------|
| `AUTH_SECRET` | Vercel (Production, Preview, Development) + `.env.local` | Random 64-hex string used to sign sessions. Rotating it signs everyone out. |
| `DATABASE_URL` | Set automatically by the Neon ↔ Vercel integration | Where users and password hashes live. |

## Adding a real user

Run in the Neon SQL editor (or any Postgres client), after generating a hash with
`node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');console.log('scrypt:'+s+':'+c.scryptSync('NewPassword!',s,32).toString('hex'))"`:

```sql
INSERT INTO users (name, email, role, department, title, password_hash)
VALUES ('Jane Doe', 'jane.doe@infratel.co.zm', 'agent', 'IT', 'Engineer', 'scrypt:...:...');
```
