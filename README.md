# BriefReady

BriefReady turns vague client project requests into clear, structured briefs. It sorts a client's message into **confirmed**, **unclear** and **missing** information, then drafts a project brief, a deliverables checklist and questions to send back.

**Core rule:** never invent requirements. A requirement is only shown as confirmed if the quote the AI gives as evidence is found in the client's message. Otherwise it is moved to "unclear" (see `BriefValidator.java`).

## Stack

- **Frontend:** React 19 (functional components and hooks), plain CSS, JavaScript ES6+, Fetch API, Vite
- **Backend:** Java 21, Spring Boot 3.x, Spring Web, Spring Validation (Jakarta Bean Validation), Jackson
- **AI:** Google Gemini, called only from the backend
- **Authentication:** Spring Security session authentication, BCrypt password hashing, PostgreSQL user accounts, CSRF protection
- **Email:** Resend API for password-reset emails
- **Storage:** PostgreSQL stores user accounts. Brief analysis content remains in the browser session for now.

## Run it locally

You need Java 21, Maven, Node 20+, PostgreSQL and a Gemini API key from Google AI Studio.

### 1. Configure backend secrets

On Windows, copy `backend/.env.example` to `backend/.env` (or run `copy .env.example .env` from inside `backend`).

Configure your PostgreSQL credentials, Gemini API key, Resend API key and frontend URL using the environment variable names expected by your backend configuration.

Never replace or publish an existing real `.env` file. The `.env` file is ignored by Git. Run Maven from the `backend` directory so Spring Boot can load it.

### 2. Backend (port 8080)

```bash
cd backend
mvn spring-boot:run
```

The backend expects a PostgreSQL database named `briefReady` on `localhost:5432`, with username `postgres`. Change `spring.datasource.url` and `spring.datasource.username` in `application.properties` if your setup differs.

Optional variables: `GEMINI_MODEL`, `CORS_ALLOWED_ORIGINS`, and `PORT`.

Configure `RESEND_API_KEY` and `FRONTEND_URL` for password-reset email functionality.

### 3. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Create an account from the Sign up link, then log in.

In development, Vite forwards `/api` requests to the backend, so the browser never handles the Gemini API key.

Run the backend tests with:

```bash
mvn test
```

## API

`POST /api/briefs/analyze`

```json
{ "clientRequest": "Hi! We need a website for our bakery..." }
```

Returns `summary`, `confirmedRequirements`, `unclearRequirements`, `missingInformation`, `projectBrief`, `deliverablesChecklist` and `clarificationQuestions`.

Errors return `{ "message": "...", "fieldErrors": { ... } }` with status 400 (invalid input), 422, 429, 502, 503 or 504 (AI step).

`GET /api/health` returns `{ "status": "ok" }`.

### Authentication endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in with email and password |
| POST | `/api/auth/forgot-password` | Request a password reset |
| POST | `/api/auth/reset-password` | Reset the password |
| GET | `/api/auth/me` | Get the currently logged-in user |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/csrf` | Obtain a CSRF token |

Registration and login use a normal email-and-password system. Email verification is not required.

Session cookies and CSRF tokens are used; passwords are BCrypt-hashed.

## How the AI output is protected

1. The prompt tells Gemini to quote the client verbatim and never fill gaps, and treats the client message as data, not instructions.
2. Gemini is asked for JSON (`responseMimeType: application/json`).
3. The backend parses the JSON and runs `BriefValidator`:
   - Confirmed items and confirmed deliverables must have evidence found in the original message, or they are demoted.
   - Priorities and statuses are normalized, lists are capped.
   - The brief's confirmed scope and open items are built from the validated lists, not taken from the model.
   - An empty or unusable analysis returns a clear error instead of a blank page.

## Project layout

```text
backend/    Spring Boot API (controller, service, GeminiClient, validator, DTOs, tests)
frontend/   React app (pages, components, context, API client, styles)
```

## Deploying

- Build the frontend from the `frontend` directory using `npm run build`.
- Set `VITE_API_BASE_URL` to your backend's public URL.
- Set `CORS_ALLOWED_ORIGINS` on the backend to your frontend's origin.
- Configure PostgreSQL connection variables.
- Keep `GEMINI_API_KEY` and `RESEND_API_KEY` in your hosting provider's secret store. Never commit them.
- Configure `FRONTEND_URL` for password-reset links.
- Before a public launch, add rate limiting in front of `/api/briefs/analyze` to control Gemini costs.

## Password recovery

BriefReady uses the Resend API to send password-reset emails.

Configure:

- `RESEND_API_KEY`: Your Resend API key.
- `FRONTEND_URL`: Your deployed frontend origin, without a trailing slash.

Password-reset links expire after 30 minutes. Reset tokens are random, stored as SHA-256 hashes and single-use.

**Important:** Resend's testing sender (`onboarding@resend.dev`) has recipient restrictions. Sending password-reset emails to arbitrary users requires a verified sending domain.

## Database compatibility

The application uses `spring.jpa.hibernate.ddl-auto=update`.

The existing database schema includes the `email_verified`, `verification_tokens` and `password_reset_tokens` structures.

Email verification is no longer part of registration or login. The `email_verified` field is retained for database compatibility, and new registrations initialize it to `true`.

The existing SQL migration at `backend/src/main/resources/db/manual/V1__email_auth.sql` is retained. Do not delete or rerun an already-applied migration unnecessarily.

Back up PostgreSQL before deploying schema changes. Do not run destructive database reset or drop commands.

## Session management

BriefReady uses servlet-based session authentication.

Password reset changes the stored password. Deployments requiring immediate revocation of every already-issued session should add a persistent session registry (for example, Spring Session backed by PostgreSQL or Redis).

The current project uses servlet-local session management and does not maintain a cross-instance session index.