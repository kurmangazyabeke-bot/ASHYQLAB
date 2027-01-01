# Accounts and Vercel deployment

The Vercel project `ashyqlab` is connected to the **Neon PostgreSQL** Marketplace resource `ashyqlab-accounts`, on the free plan in Frankfurt. `DATABASE_URL` is provided by that integration. Production and local APIs share the same implementation.

## Data

- `ashyq_users`: email, profile and salted server-side scrypt password hash. Google identities are accepted only after Google ID-token verification and only if `GOOGLE_CLIENT_ID` is configured.
- `ashyq_sessions`: hashes of random session tokens, with expiration. Browser sessions use an HttpOnly, SameSite=Lax cookie and Secure on Vercel. A localStorage object is never accepted as authentication.
- `ashyq_works`: owner, kind, title and the complete JSON payload of a document, presentation or game. Presentation slide data is retained. List responses contain metadata; opening a work retrieves its full payload.
- `ashyq_records`: per-account laboratory progress, measurements, favorites and supported settings.
- `ashyq_classes`, `ashyq_class_members`, `ashyq_assignments`: a class belongs to the account that created it, students join with a six-character code, and an assignment points to a laboratory ID with an optional deadline and note. See below.
- `ashyq_limits`: bounded authentication and generation request counters.

Read, save and delete operations use the user from the verified session. Client-supplied `userId` is ignored. A game is private until its owner explicitly creates a share link; a random share token is required for anonymous access. Document HTML is sanitized before storage.

Generation buttons require sign-in. Requests to the AI provider run through `/api/generate`, which also requires a valid session. The provider key is a server environment variable. All former embedded API credentials and the public test REST-store fallback were removed.

Existing browser-local accounts are not copied as trusted identities. Users register with a real password. The account library has an explicit import action for legacy browser document/presentation drafts; browser-local drafts remain available to import. New saves are acknowledged only after a successful database response. Editing a saved presentation or document queues a server save. The game editor has an account-save button and saves changes to existing works.

## Classes and assignments

There is no separate teacher role: whoever creates a class is its teacher, and the same account can be a student elsewhere. The account page has a "Classes" tab, and every laboratory page links to it with the experiment preselected.

Progress is not stored twice. `/api/classes` reads the student's own `lab:<id>` record: the assignment is completed once `verified_at` is set (later edits do not undo it, and work finished before the assignment counts), and started once the record holds real input. A teacher sees only the names and the status of assigned laboratories, never emails, notes or other records. 
When a lab is saved as finished, `server/lab-check.js` repeats every requirement instead of trusting the browser: both notes, three different measurements whose values match the lab's own model, and the three comprehension answers. Work that fails is stored as unfinished. Labs finished before this check have `first_completed_at` without `verified_at` and appear as "not confirmed" until the student finishes them again. The check cannot tell who did the work: a student can still copy correct answers, and the equations are in the public page code.

The tables are created by the same additive schema as the others, on the first API request after deployment.

## Local development

1. Install dependencies with `npm ci`.
2. Connect the existing Vercel project and pull production environment variables to ignored `.env.vercel.local`: `vercel env pull .env.vercel.local --environment=production`.
3. Put the server AI key in ignored `.env.local` if necessary; `.env.example` lists the variable names.
4. `npm run migrate` creates the account tables without deleting existing data.
5. `npm start` serves the static platform and APIs at localhost:3000.

The database is required. If it is unavailable, the server reports an error; it does not pretend to save to a temporary cache or public demo service. Google sign-in is optional and remains hidden until the real OAuth client ID is configured. Email/password registration is independently supported.

## Publishing and tests

`npm run build` creates `dist/` from allowed public files. Environment files, server source, node_modules, tests, caches and Git metadata are excluded from static hosting. Vercel builds the twelve `api/*.js` handlers separately with the Node runtime.

- `npm test`: numerical laboratories and historical atlas checks.
- `npm run test:accounts`: real Postgres registration/login, owner isolation, complete presentation content, sharing, records, CSRF and session revocation.
- `npm run test:classes` and `npm run test:classes:browser`: class ownership, join codes, deadlines, completion status, and the whole teacher and student flow including a finished laboratory.
- `npm run test:accounts:browser`: generator gates, account UI, registration, saving a game, a second-browser sign-in, full presentation restoration, anonymous play through an explicit share link and opening a document's game preview after its database save.

Account tests use uniquely named `@example.test` users and delete only their own created test accounts afterward. The production AI configuration was checked with one short authenticated generation request.
