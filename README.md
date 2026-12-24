# MERIDIAN — Online Examination Management System

MERIDIAN is a role-based university examination management system built with **Next.js 16 (App Router)**, **TypeScript**, **Prisma 7**, **SQLite (`better-sqlite3`)**, **Tailwind CSS v4**, and **Vitest**.

It provides isolated portals for **Institutional Admins** (`/admin`), **Faculty Examiners** (`/faculty`), and **Students** (`/student`), featuring server-authoritative exam timers, dynamic rule versioning, objective auto-scoring, rubric-based manual evaluation, gradebook exports, re-evaluation workflows, and simulated proctoring telemetry.

---

## Prerequisites

- **Node.js** 20+
- **npm**

---

## 1. Clone & Install

```bash
git clone <your-repository-url>
cd "Online Examination Management System"
npm install
```

---

## 2. Environment Configuration

Copy `.env.example` to `.env` if you want to store local variables in a file (`.env` is excluded by `.gitignore`):

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `DEMO_USER_PASSWORD` | Only for `npm run db:seed` | Password (minimum 8 characters) assigned to local seeded demo accounts. You must choose your own value; there is no default password. |

`NODE_ENV` is managed automatically by Next.js (`next dev` / `next start` / `next build`).

---

## 3. Database Setup & Schema Push

Prisma is configured via `prisma.config.ts` to use a local SQLite database at `prisma/dev.db` (excluded from Git):

```bash
npm run db:generate
npm run db:push
```

---

## 4. Create Local Demo Accounts

To populate courses, sample exams, questions, rules, and demonstration user accounts, set `DEMO_USER_PASSWORD` to a password of your choice (at least 8 characters) and run the idempotent seed script:

**PowerShell:**
```powershell
$env:DEMO_USER_PASSWORD="your-chosen-local-password"
npm run db:seed
```

**macOS / Linux (bash/zsh):**
```bash
DEMO_USER_PASSWORD="your-chosen-local-password" npm run db:seed
```

### Seeded Demonstration Accounts

All seeded accounts use the `DEMO_USER_PASSWORD` you provided:

| Role | Email | Portal |
| :--- | :--- | :--- |
| Admin | `admin@meridian.edu` | `/admin` |
| Faculty | `faculty@meridian.edu`, `morris@meridian.edu` | `/faculty` |
| Student | `student@meridian.edu`, `student2@meridian.edu`, `marcus@meridian.edu`, `aarav.shah@meridian.edu`, `isha.patel@meridian.edu`, `rohan.mehta@meridian.edu`, `ananya.rao@meridian.edu` | `/student` |

### Creating a Custom Local Account

You can also create your own user directly in SQLite using `tsx` and the project's `hashPassword` helper (`src/lib/auth.ts`), setting `email`, `fullName`, `role` (`"ADMIN"`, `"FACULTY"`, or `"STUDENT"`), and a bcrypt-hashed `passwordHash`.

---

## 5. Run the Application & Sign In

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000/login` in your browser and sign in with any seeded email and the `DEMO_USER_PASSWORD` you configured. Authenticated sessions use `httpOnly` cookies and redirect automatically to `/admin`, `/faculty`, or `/student` based on the user's role.

---

## 6. Verification & Build

Run the Vitest suite and production build:

```bash
npm test
npm run build
```
