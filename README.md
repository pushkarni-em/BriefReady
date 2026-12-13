# BriefReady

BriefReady turns vague client project requests into clear, structured briefs. It sorts a client's message into **confirmed**, **unclear** and **missing** information, then drafts a project brief, a deliverables checklist and questions to send back.

**Core rule:** never invent requirements. A requirement is only shown as confirmed if the quote the AI gives as evidence is found in the client's message. Otherwise it is moved to "unclear" (see `BriefValidator.java`).

## Stack

- **Frontend:** React 19 (functional components and hooks), plain CSS, JavaScript ES6+, Fetch API, Vite
- **Backend:** Java 21, Spring Boot 3.x, Spring Web, Spring Validation (Jakarta Bean Validation), Jackson
- **AI:** Google Gemini, called only from the backend
- **Authentication:** Spring Security session authentication, BCrypt password hashing, PostgreSQL user accounts, CSRF protection
- **Storage:** PostgreSQL stores user accounts. Brief analysis content remains in the browser session for now.

## Run it locally

You need Java 21, Maven, Node 20+, PostgreSQL and a Gemini API key from Google AI Studio.

**1. Configure backend secrets**

On Windows, copy `backend/.env.example` to `backend/.env` (or run `copy .env.example .env` from inside `backend`), then fill in your own PostgreSQL password, Gemini API key, Gmail address, Google App Password, and frontend URL. Never replace or publish an existing real `.env` file. The `.env` file is ignored by Git. Run Maven from the `backend` directory so Spring Boot can load it.

**2. Backend** (port 8080)

```bash
cd backend
mvn spring-boot:run
```

The backend expects a PostgreSQL database named `briefReady` on `localhost:5432`, with username `postgres`. Change `spring.datasource.url` and `spring.datasource.username` in `application.properties` if your setup differs. Optional variables: `GEMINI_MODEL`, `CORS_ALLOWED_ORIGINS`, and `PORT`. Configure `MAIL_USERNAME`, `MAIL_PASSWORD`, and `FRONTEND_URL` for email verification and password recovery.

**3. Frontend** (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Create an account from the Sign up link, then log in. In development Vite forwards `/api` requests to the backend, so the browser never handles the Gemini API key.

Run the backend tests with `mvn test`.

## API

`POST /api/briefs/analyze`

```json
{ "clientRequest": "Hi! We need a website for our bakery..." }
```

Returns `summary`, `confirmedRequirements`, `unclearRequirements`, `missingInformation`, `projectBrief`, `deliverablesChecklist` and `clarificationQuestions`. Errors return `{ "message": "...", "fieldErrors": { ... } }` with status 400 (invalid input), 422, 429, 502, 503 or 504 (AI step).

`GET /api/health` returns `{ "status": "ok" }`. Authentication endpoints: `POST /api/auth/register`, `POST /api/auth/verify-email`, `POST /api/auth/resend-verification`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, and `POST /api/auth/logout`. Registration does not sign in automatically; email verification is required before login. Session cookies and CSRF tokens are used; passwords are BCrypt-hashed.

## How the AI output is protected

1. The prompt tells Gemini to quote the client verbatim and never fill gaps, and treats the client message as data, not instructions.
2. Gemini is asked for JSON (`responseMimeType: application/json`).
3. The backend parses the JSON and runs `BriefValidator`:
   - confirmed items and confirmed deliverables must have evidence found in the original message, or they are demoted
   - priorities and statuses are normalized, lists are capped
   - the brief's confirmed scope and open items are built from the validated lists, not taken from the model
   - an empty or unusable analysis returns a clear error instead of a blank page

## Project layout

```
backend/    Spring Boot API (controller, service, GeminiClient, validator, DTOs, tests)
frontend/   React app (pages, components, context, api client, styles)
```

## Deploying

- Build the frontend with `npm run build` and set `VITE_API_BASE_URL` to your backend's public URL.
- Set `CORS_ALLOWED_ORIGINS` on the backend to your frontend's origin.
- Keep `GEMINI_API_KEY` in your host's secret store. Never commit it.
- Before a public launch, add rate limiting in front of `/api/briefs/analyze` to control Gemini costs.

## Email verification and password recovery

BriefReady now sends email through Gmail SMTP. Copy `backend/.env.example` to `backend/.env` and set:

- `MAIL_USERNAME`: your Gmail address.
- `MAIL_PASSWORD`: a Google App Password (16 characters), not your normal Google password.
- `FRONTEND_URL`: the deployed frontend origin, with no trailing slash.

### Generate a Google App Password

1. Enable 2-Step Verification on the Google Account that will send BriefReady emails.
2. Open your Google Account security settings and search for **App passwords**.
3. Create an app password for BriefReady (Google may require you to sign in again).
4. Copy the generated 16-character password into `MAIL_PASSWORD`. Keep it private; do not commit `.env`. App passwords may be unavailable for some managed accounts or accounts using security configurations that prohibit them.

### Database update

The application uses `spring.jpa.hibernate.ddl-auto=update` and adds the `email_verified`, `verification_tokens`, and `password_reset_tokens` schema objects without dropping existing tables. Back up PostgreSQL before deploying schema changes. A safe, additive SQL migration is included at `backend/src/main/resources/db/manual/V1__email_auth.sql`; review it and apply it once to the existing `briefReady` database before starting the upgraded backend. It gives legacy accounts a verified status by default while new registrations explicitly initialize `email_verified` to `false`. Do not run destructive reset/drop commands.

Verification links expire after 24 hours; password-reset links expire after 30 minutes. Resend requests are throttled to one per account per minute. Public resend and forgot-password responses do not disclose account existence. Tokens are random, stored as SHA-256 hashes, and single-use.

**Operational note:** SMTP delivery requires valid Gmail credentials and network access. A password reset changes the stored password; deployments requiring immediate revocation of every already-issued session should add a persistent session registry (for example Spring Session backed by PostgreSQL/Redis). The current project uses servlet-local session management and does not maintain a cross-instance session index.

