# features — Specs in Build Order

Features are implemented strictly in this order. Each feature represents a vertical slice that is completely tested, documented in Swagger, and verified before progressing to the next.

NOTE: Some phases need to modify before starting implementation.

---

## F0 — Scaffolding & Core Architecture

Project skeleton, tooling, database connection, unified error handling, and Swagger setup.

- Express + JavaScript (ES Modules) setup (`package.json`, dev/start scripts with native `node --watch` or `nodemon`).
- Environment configuration with validation (`dotenv`, validation).
- Database setup and client connection (MySQL or MongoDB).
- Global Unified Response Envelope utility (`apiResponse`) for consistent formatting.
- Global error-handling middleware that intercepts unhandled exceptions and formats them into the standard error envelope.
- Swagger / OpenAPI 3.0 configuration (`/api/docs`).
- `GET /api/v1/health` endpoint returning server uptime and database connectivity status.

**Acceptance:**
- `npm run dev` starts without errors.
- `GET /api/v1/health` returns status 200 with standard response envelope.
- `GET /api/docs` opens interactive Swagger UI.
- Triggering an intentional error returns a formatted 500 error envelope rather than an unhandled stack dump.
- Server boots cleanly with zero syntax or runtime errors.

---

## F1 — Authentication & Identity (JWT + RBAC)

Stateless authentication, password hashing, and user profile management.

- `users` MySQL table with roles (`USER`, `ADMIN`, `SUPER_ADMIN`), unique `username`, unique `mobile`, unique `email`, `firstName` (Persian), `lastName` (Persian), and `password_hash`.
- Seed routine to bootstrap an initial `SUPER_ADMIN` account from environment variables if not present.
- `POST /api/v1/auth/register`:
  - Request body: `{ username, mobile, email, firstName, lastName, password }`.
  - Validates username format, mobile number format, valid email, Persian-only first/last names, and password minimum length.
  - Returns 201 Created with JWT and user profile.
- `POST /api/v1/auth/login`:
  - Request body: `{ identifier, password }` (where identifier is `username` OR `mobile`).
  - Returns 200 OK with JWT and user profile.
- `POST /api/v1/auth/reset-password`:
  - Protected endpoint requiring Bearer JWT.
  - Request body: `{ currentPassword, newPassword }`.
  - Verifies current password and updates password hash.
- `POST /api/v1/auth/forgot-password`:
  - Public recovery endpoint.
  - Request body: `{ identifier, newPassword }` (identifier = `username` OR `mobile`).
  - Updates password hash for the matched account.
- `GET /api/v1/auth/me`:
  - Protected endpoint requiring Bearer JWT.
  - Returns sanitized profile of the current authenticated user.
- `authMiddleware` to verify JWT and attach user payload to `req.user`.
- `requireRole(...)` middleware to restrict routes by role.

**Acceptance:**
- A user can register with username, mobile, email, Persian firstName, Persian lastName, and password. Duplicate username, mobile, or email receives a standardized 409 Conflict response.
- Attempting to register non-Persian first/last names fails with 400 validation error.
- Users can log in using either their username or their mobile number; bad credentials receive a standardized 401 response with a generic error message.
- Authenticated user can reset their password by providing current and new password.
- User can recover/change forgotten password via username or mobile.
- Passwords are encrypted with bcrypt; plaintext is never stored or returned.
- `GET /api/v1/auth/me` returns 401 when no token is provided, and 200 with user data when authenticated.
- All auth endpoints are fully documented in Swagger.

---

## F2 — Categories Management

Classification taxonomy for circulars.

- `Category` model (`id`, `name`, `slug`, `description`).
- `GET /api/v1/categories` (Public: lists all categories with associated circular count).
- `POST /api/v1/categories` (Admin only: create category).
- `PUT /api/v1/categories/:id` (Admin only: update category).
- `DELETE /api/v1/categories/:id` (Admin only: delete category with safety check preventing deletion if circulars are attached).

**Acceptance:**
- Visitors can view categories without authentication.
- Non-admin users attempting to create or edit categories receive a 403 Forbidden response.
- Admin can create, edit, and delete categories.
- Documented in Swagger with request/response schemas.

---

## F3 — Circulars Management & File Upload (Admin)

Full lifecycle management for university circulars and official document attachments.

- `Circular` model with metadata (title, circular number, issue date, category, summary, description, issuer, isFeatured, file metadata).
- Secure file upload middleware (`Multer`) saving to `/uploads/circulars`:
  - Allowed types: PDF, DOCX, images (JPEG, PNG).
  - Max size: 25MB.
  - Sanitized unique file names (UUID + extension).
- `POST /api/v1/circulars` (`ADMIN`, `SUPER_ADMIN`): Multipart form upload creating circular record and saving attachment.
- `PUT /api/v1/circulars/:id` (`ADMIN`, `SUPER_ADMIN`): Update metadata or replace attachment (cleans up old file).
- `PATCH /api/v1/circulars/:id/featured` (`ADMIN`, `SUPER_ADMIN`): Toggle favorite / featured status.
- `DELETE /api/v1/circulars/:id` (`ADMIN`, `SUPER_ADMIN`): Remove database entry and delete physical file from disk.

**Acceptance:**
- Admin can upload a circular with a PDF; file lands securely on disk and record is saved in DB.
- Invalid file types or oversized files are rejected with a standardized 400 error.
- Deleting a circular deletes both the DB record and the associated physical file.
- All operations are restricted to `ADMIN` and `SUPER_ADMIN`.
- Fully documented in Swagger with multipart/form-data support.

---

## F4 — Public Circulars Browsing, Search & Download

High-performance access for web and mobile visitors without authentication.

- `GET /api/v1/circulars`:
  - Query filters: `q` (search title, number, summary), `categoryId`, `issuingAuthority`, `startDate`, `endDate`.
  - Pagination: `page`, `limit` (defaults: page 1, limit 10).
  - Sorting: `issueDate` desc, etc.
- `GET /api/v1/circulars/featured`: Returns pinned/favorite circulars for home screen carousels/banners.
- `GET /api/v1/circulars/:id`: Returns full details of a specific circular.
- `GET /api/v1/circulars/:id/download`: Streams the official document file with proper `Content-Disposition` headers and download count tracking.

**Acceptance:**
- Any unauthenticated client can search, filter, paginate, and download circulars.
- Search correctly matches Persian keywords and circular numbers.
- File streaming works across browsers and mobile download managers.
- Documented in Swagger.

---

## F5 — Q&A / Ticketing System

Interactive inquiry system connecting authenticated users with university administrative staff.

- `Ticket` and `TicketReply` models.
- `POST /api/v1/tickets` (Authenticated users): Create inquiry, optionally referencing a `circularId`.
- `GET /api/v1/tickets/my` (Authenticated users): View user's submitted tickets and their statuses.
- `GET /api/v1/tickets/:id` (Ticket owner or Admin): View full thread and replies.
- `POST /api/v1/tickets/:id/replies` (Ticket owner or Admin): Add message to ticket thread.
- `GET /api/v1/tickets` (`ADMIN`, `SUPER_ADMIN`): View all user inquiries with filters (`status`, `circularId`, `date`).
- `PATCH /api/v1/tickets/:id/status` (`ADMIN`, `SUPER_ADMIN`): Update status (`PENDING`, `ANSWERED`, `CLOSED`).

**Acceptance:**
- Unauthenticated users cannot submit tickets (returns 401).
- Normal users can only view their own tickets; admins can view all tickets.
- Admin answers are tagged as official (`isOfficial = true`).
- Status transitions function correctly.
- Documented in Swagger.

---

## F6 — Super Admin & Permission Governance

Centralized administration and granular access management.

- `GET /api/v1/admin/users` (`SUPER_ADMIN` only): List all accounts with role filter.
- `POST /api/v1/admin/users` (`SUPER_ADMIN` only): Provision new admin accounts.
- `PATCH /api/v1/admin/users/:id/role` (`SUPER_ADMIN` only): Promote/demote user roles.
- `PATCH /api/v1/admin/users/:id/permissions` (`SUPER_ADMIN` only): Grant or revoke specific permissions (e.g. `CAN_DELETE_CIRCULARS`, `CAN_MANAGE_CATEGORIES`).
- `PATCH /api/v1/admin/users/:id/status` (`SUPER_ADMIN` only): Activate or deactivate accounts.

**Acceptance:**
- Non-super admins attempting to call `/api/v1/admin/*` receive 403 Forbidden.
- Super admin can modify admin roles and granular permission flags.
- Documented in Swagger.

---

## F7 — AI Q&A Engine & RAG / MCP Integration (Phase 2 Roadmap)

Advanced intelligent assistant capabilities.

- PDF text extraction pipeline upon circular upload.
- Text chunking and vector embeddings generation.
- Semantic search endpoint over circular content.
- LLM Q&A endpoint delivering grounded answers with circular citations.
- Model Context Protocol (MCP) tool exposure for external agents.
