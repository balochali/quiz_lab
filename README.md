# QuizLab

QuizLab is a local Next.js and SQLite application for university lab assessments.

## Set up

Use Node.js 22 or later. In PowerShell, from the project folder:

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

If SESSION_SECRET in .env is blank, fill it with the generated value. Then initialize the database and create a lecturer account:

```powershell
npx prisma generate
npx prisma migrate deploy
$env:ADMIN_EMAIL = Read-Host 'Lecturer email'
$quizPassword = Read-Host 'Lecturer password (at least 12 characters)' -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $quizPassword).Password
node --env-file=.env scripts/create-admin.mjs
Remove-Item Env:ADMIN_PASSWORD
npm run dev
```

Open http://localhost:3000/admin/login. Add a subject, create a quiz, set its total to the sum of the question marks, publish it, and share the student link. To use it across a lab network, run on a reachable host and share its network URL instead of localhost. Use HTTPS with production mode, which sets Secure cookies.

## Platform administration

A SUPER_ADMIN account can access /admin/platform after signing in. It can list lecturers and their subjects and quiz counts, inspect every quiz and attempt, and view students. Lecturer controls support suspension and separate permissions for creating quizzes, publishing, CSV export, and regrading. Suspension blocks lecturer authentication and new student starts. Students already taking an exam retain their attempt timer.

Provision the platform administrator with the existing create-admin script using ADMIN_ROLE=SUPER_ADMIN, ADMIN_EMAIL, and ADMIN_PASSWORD. Pass secrets through the environment or an ignored local file. On Vercel, set these three variables before deploying to provision the account during the build, then remove ADMIN_PASSWORD and ADMIN_ROLE after successful provisioning so subsequent builds do not reset the password. The role cannot be selected during public signup.

## Lecturer signup and subjects

Self-service signup at /admin/signup requires these settings in .env:

- APP_URL is the base URL lecturers can reach. Use HTTPS for a shared installation.
- SMTP_URL is the SMTP connection URL from your email provider, including credentials if required. Percent-encode special characters in credentials. Use a TLS connection for a shared installation.
- SMTP_FROM is a sender address authorized by your email provider.

Restart QuizLab after changing .env. The confirmation link is single use and expires after one hour. The lecturer sets a password after opening that link. For local development, use a local SMTP capture server to inspect messages without delivering them to real inboxes. The create-admin script above can still provision a verified account when SMTP is unavailable.

Each lecturer manages their own subjects under Subjects. Choose a subject in the quiz wizard and filter the quiz library by subject. Existing lecturer accounts, default lab subjects, and quizzes are retained by the migration.

Use Delete in the quiz library and confirm to remove a quiz and its attempts, results, and student link.

## Schedule quizzes and release scores

Pick a lab subject in Quiz information. In Publish, leave the opening time blank for immediate access or set a date and time in Pakistan time. The published link shows a countdown until then, and the server blocks early attempts. You can also set an optional link expiration in Pakistan time. To stop new attempts immediately, go to Quizzes → Link & leaderboard → Close link now. Students who have already started can finish within their original attempt time.

In Settings, choose immediate scores after each attempt or manual release. Open the quiz’s Leaderboard from the quiz library to rank finalized attempts and release held scores. Students who keep their result page open see their individual score when it is released. The leaderboard is available only to the lecturer.

## Existing live data during upgrades

The question-format migration keeps existing questions as MCQs. Saved option IDs, attempt scores, quiz totals, statuses, and timestamps are preserved. Production upgrades use Prisma migrate deploy and the PostgreSQL migration history. Back up the live database and export the existing results before deploying a schema upgrade. scripts/migration-preservation-test.mjs verifies a historical MCQ dataset through the local migration and audits the production SQL. Live PostgreSQL migration has to be verified against your hosted database or a restored staging copy.

Repeated Vercel admin-bootstrap runs preserve an already-verified platform admin account, including its password and suspension state.

If the production administrator password does not work, set `ADMIN_ROLE=SUPER_ADMIN`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the Vercel Production environment. Also set `ADMIN_RESET_PASSWORD=1` for one deployment. Redeploy the version containing this reset option. It creates the account if absent or replaces the password of an existing verified super admin without changing its suspension state or permissions. Remove `ADMIN_RESET_PASSWORD` after the successful deployment so later deployments preserve the password. Quiz, student, and attempt data are not modified by password provisioning. Sign in at `/admin/login`.

## Question formats

The quiz-information step lets you choose a question count and MCQ, fill-in-the-blank, theory, or mixed format. Prepare the cards there or continue to the Questions step, then enter the question content. Mixed quizzes let you choose a format per question. Reducing the prepared count requires confirmation before unsaved cards are removed.

MCQs use four options and one correct answer. Fill-in-the-blank questions accept one or more complete answer variants, one per line, compared on the server after ignoring case and extra spaces. Written/theory questions are graded by the lecturer under Results → individual attempt. Award whole-number marks up to each question maximum. Final scores remain hidden until all submitted written answers are graded and the quiz's release policy permits display. Pending grades are excluded from leaderboards and shown as pending in results/CSV.

Student text answers are autosaved after typing pauses and when the field loses focus. Save answer can also be used explicitly. Existing MCQ quizzes and answer selections are retained by the migration.

## Student accounts

Students sign in at /student/login with their roll number. Set STUDENT_DEFAULT_PASSWORD (at least 8 characters) to open student sign in. It works only until a student chooses their own password, which is required on first sign in. Restart or redeploy after changing it.

Accounts are created from existing students by the migration and when a new student starts a quiz. Spaces, dashes, and letter case in roll numbers are ignored. Records with any other difference, such as an extra digit, get no account and show Check roll number in Results. Use Edit there to move the attempt to the correct student.

Students can change their name, picture, and password, but not their roll number. Marks appear once released. The question review also waits until the quiz link closes, and does not reveal the correct answer. A platform administrator can reset a forgotten password under Students.

## Correct marks after submissions

For a mistaken question mark allocation, open Quizzes → View quiz → Correct question marks. First close the student link through Link & leaderboard and wait for active attempts to finish. Select the question, enter the corrected marks, and confirm regrading. The quiz total and all saved attempt scores are updated together, including leaderboard and CSV results.

## Examination behavior

Fullscreen is requested before the browser starts a new attempt when required. The server owns the deadline, attempt cookie, scoring, and final status. A reload retains saved answers and does not reset the timer. The browser reports tab visibility and fullscreen changes. Blur is logged as an informational signal. These browser signals cannot provide OS lockdown or independently prove that the student remained in fullscreen.

The automatic submission setting controls whether the browser proactively requests a result at zero. In all cases, the server stops accepting answers at the deadline and finalizes expired attempts on the next attempt or lecturer results request. Content and policy are locked once a quiz has attempts to preserve the basis for grading.

## Checks

```powershell
npx tsc --noEmit
npm run lint
npm run build
```


With the development server running and the schema initialized, run the API smoke test:

```powershell
node --env-file=.env scripts/smoke-test.mjs
```

The smoke test creates and removes its own quiz and attempts. For browser QA, publish a disposable quiz and use different roll numbers to test a normal submission, switching tabs, leaving fullscreen, and refreshing while an attempt is active.


## Vercel deployment

Set the project Root Directory to quiz-platform if the Git repository includes its parent folder. The included vercel.json runs npm run vercel-build.

Create a hosted PostgreSQL database (for example through Vercel's database integrations). Set DATABASE_URL to its PostgreSQL connection URL in Vercel's environment settings. The app also recognizes QUIZ_LAB_POSTGRES_URL (or QUIZ_LAB_PRISMA_DATABASE_URL) injected by the Prisma Postgres integration, during both installation and runtime. Use a URL that supports migrations as well as Prisma queries. The build generates the PostgreSQL Prisma client and applies migrations from prisma/postgresql/migrations. Keep preview deployments connected to a separate preview database.

Also set SESSION_SECRET, SMTP_URL, SMTP_FROM, and APP_URL. APP_URL must be the public HTTPS origin, such as https://quizlab-e269.vercel.app. Vercel does not load your computer's .env file. Redeploy after changing these settings.

Local development continues to use the SQLite schema and migrations under prisma/. The PostgreSQL schema is derived by scripts/prisma-setup.mjs. When changing models, add matching PostgreSQL migrations as well as SQLite migrations. Existing local records are not copied to the hosted database automatically.

Signup records a sanitized database error code in server logs. If signup fails after deployment, check Vercel's function logs for "Signup database operation failed". Email delivery also needs a reachable SMTP server with valid credentials.
