# University Circular Management & Q&A System — Backend API

Backend REST API for university circulars management, document attachments, role-based administration, and user Q&A/ticketing.

This guide provides everything needed to run, test, and integrate with the backend API from the frontend (Web / Mobile).

---

## Quick Start for Frontend Developers

### 1. Prerequisites
- **Node.js**: v20 or higher (`node -v`)
- **npm**: v10 or higher (`npm -v`)
- **MySQL Server**: running locally or via Docker on port `3306`

### 2. Clone & Install Dependencies
```bash
git clone <repository-url>
cd "University-Circulars-Backend"
npm install
```

### 3. Environment Configuration
Copy `.env.example` to create your local `.env`:
```bash
cp .env.example .env
```

Review/update your `.env` settings if needed (defaults work out of the box):
```env
PORT=5000
NODE_ENV=development

# MySQL Database credentials
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=university_circular_db

# Security & CORS
JWT_SECRET=super-secret-jwt-key-min-32-chars-long
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
```

> **Note on CORS:** `CORS_ORIGIN=*` is enabled by default in development, meaning your frontend (Next.js on `localhost:3000` or React Native dev server) can make requests without cross-origin blocks.

### 4. Create the MySQL Database
Ensure a database named `university_circular_db` exists in MySQL:
```sql
CREATE DATABASE IF NOT EXISTS university_circular_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. Start the Server
```bash
# Start with auto-reload (nodemon):
npm run dev

# Or start in standard mode:
npm start
```

When running, you should see:
```
Successfully connected to MySQL database.
Server running in development mode on http://localhost:5000
Swagger documentation available at http://localhost:5000/api/docs
Health check endpoint at http://localhost:5000/api/v1/health
```

---

## Interactive API Documentation (Swagger)

All available endpoints, request bodies, query parameters, and example responses are documented interactively in Swagger UI:

- **Swagger UI:** [http://localhost:5000/api/docs](http://localhost:5000/api/docs)
- **OpenAPI 3.0 JSON:** [http://localhost:5000/api/docs.json](http://localhost:5000/api/docs.json)

You can test requests, inspect schemas, and view auth requirements directly inside the Swagger interface.

---

## Testing

The test suite is built with **Jest** and consists of two separate projects:

| Command | Description |
|---|---|
| `npm test` | Run the full suite (unit + integration) |
| `npm run test:unit` | Unit tests only — no database needed |
| `npm run test:integration` | Full HTTP tests against a real, dedicated MySQL test database |
| `npm run test:coverage` | Generate a test coverage report |
| `npm run test:watch` | Watch mode — affected tests re-run automatically on save |

### One-time Setup for Integration Tests

Integration tests connect to a **real MySQL database** named `university_circular_db_test`, configured in the `.env.test` file.
Since this file is git-ignored and won't come with a fresh clone, create it once:

```bash
cp .env.example .env.test
```

Then point the database values in `.env.test` at the test database:

```env
DATABASE_URL="mysql://root:your_mysql_password@localhost:3306/university_circular_db_test"
DB_NAME=university_circular_db_test
```

And create the test database in MySQL:

```sql
CREATE DATABASE IF NOT EXISTS university_circular_db_test
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

> **Note:** The test database schema is synced automatically with `prisma db push` before the test run — no manual migration needed.
>
> **Safety guard:** The test suite refuses to clean or sync any database whose connection URL does not contain `test`, protecting the dev database from being accidentally wiped.

---

## API Contract & Standards

### Base URL
All API v1 routes are mounted under:
```
http://localhost:5000/api/v1
```

### Unified Response Envelope
**Every response from this backend (success or error, all status codes) adheres strictly to the exact same JSON wrapper:**

#### 1. Success Format (2xx)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation completed successfully",
  "data": { ... },
  "error": null
}
```

#### 2. Error Format (4xx / 5xx)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation error or error description",
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "email", "message": "Invalid email address" }
    ]
  }
}
```

### Available Endpoints (Authentication & System)

| Method | Endpoint | Access | Body Payload | Description |
|---|---|---|---|---|
| `GET` | `/api/v1/health` | Public | — | Check system uptime and MySQL connection |
| `POST` | `/api/v1/auth/register` | Public | `{ username, mobile, email, firstName, lastName, password }` | Register new user account (`USER` role, Persian first/last names) |
| `POST` | `/api/v1/auth/login` | Public | `{ identifier, password }` | Authenticate using username OR mobile + password |
| `POST` | `/api/v1/auth/reset-password` | Authenticated | `{ currentPassword, newPassword }` | Change password for currently logged-in user |
| `POST` | `/api/v1/auth/forgot-password` | Public | `{ identifier, newPassword }` | Reset password using username OR mobile |
| `GET` | `/api/v1/auth/me` | Authenticated | — | Retrieve current authenticated user profile |

---

## Project Structure Overview
```
├── src/
│   ├── config/         # Environment, MySQL database pool, Swagger settings
│   ├── controllers/    # Request handlers & response formatting
│   ├── middlewares/    # Auth, RBAC, error handling, upload handling
│   ├── models/         # Database models & queries
│   ├── routes/         # Express routes with Swagger JSDoc annotations
│   ├── services/       # Business logic
│   ├── utils/          # Standard response helper (successResponse, errorResponse)
│   ├── app.js          # Express app configuration & middleware
│   └── server.js       # App entry point & database connection check
├── uploads/            # Circular file attachment storage
├── docs/               # System architecture & feature specifications
├── .env.example        # Environment variable template
├── package.json
└── README.md
```
