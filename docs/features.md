# features — Specs in Build Order

Features are implemented strictly in this order. Each feature represents a vertical slice that is completely tested, documented in Swagger, and verified before progressing to the next.

NOTE: Some phases need to modify before starting implementation.
> **Architecture & Stack Standard:** All features follow the layered **Route → Controller → Service → Repository** pattern using **Prisma (MySQL)**, **Joi** validation (`src/validations/`), centralized policy checks (`src/policies/access.policy.js` from F3 onward), unified response envelopes (`src/utils/response.util.js`), and decoupled OpenAPI 3.0 JSDoc definitions (`src/swagger/`).

---

## F0 — Scaffolding & Core Architecture *(Completed)*

Project skeleton, tooling, database connection, unified error handling, and Swagger setup.

- Express + JavaScript (ES Modules) setup (`package.json`, `nodemon` dev script, Prettier formatting).
- Environment configuration with Joi validation (`src/config/env.js`).
- MySQL database setup and Prisma client connection (`src/config/prisma.js`).
- Global Unified Response Envelope utility (`src/utils/response.util.js`) for consistent formatting across all 2xx/4xx/5xx responses.
- Global 404 and error-handling middleware (`src/middlewares/error.middleware.js`) that intercepts unhandled exceptions and formats them into the standard error envelope.
- Decoupled Swagger / OpenAPI 3.0 configuration (`src/config/swagger.js` + `src/swagger/`).
- `GET /api/v1/health` endpoint returning server uptime and database connectivity status.

**Acceptance:**
- `npm run dev` starts without errors.
- `GET /api/v1/health` returns status 200 with standard response envelope.
- `GET /api/docs` opens interactive Swagger UI.
- Triggering an intentional error returns a formatted 500 error envelope rather than an unhandled stack dump.
- Server boots cleanly with zero syntax or runtime errors.

---

## F1 — Authentication & Identity (JWT + RBAC) *(Completed; Pending-Role Update Scheduled Next)*

Stateless authentication, password hashing, and user profile management.

> **Historical Note & Pending-Role Update Spec:** F1 originally shipped (`2026-10-21`) with `users.role` defaulting to `USER` on self-registration, and was subsequently refactored to Prisma ORM, Joi validation, and decoupled Swagger (`src/swagger/auth.swagger.js`). Before F2 begins, F1 is updated by the active **Schema Migration & F1 Pending-Role Auth Update** task (`docs/current-task.md`) as follows:
> - `users.role` becomes nullable (`Role?`, no `@default(USER)`).
> - `POST /api/v1/auth/register` creates users with `role: null` and `subgroups: []` (pending admin approval/assignment).
> - `POST /api/v1/auth/login` and `GET /api/v1/auth/me` continue to work for `role: null` users and return `role` (`null` or assigned role), `subgroups`, and `permissions`.
> - Protected routes guarded by `requireRole(...)` reject unassigned (`role: null`) users with `403 Forbidden` and error code `ROLE_PENDING_ASSIGNMENT`.

- `users` MySQL table (`prisma/schema.prisma`) with roles (`USER`, `ADMIN`, `SUPER_ADMIN`, nullable on registration), unique `username`, unique `mobile`, unique `email`, `firstName` (Persian), `lastName` (Persian), `passwordHash`, `permissions` (`Json?`), and `isActive`.
- Seed routine (`authService.seedInitialSuperAdmin`) to bootstrap an initial `SUPER_ADMIN` account from required environment variables if not present.
- `POST /api/v1/auth/register`:
  - Request body: `{ username, mobile, email, firstName, lastName, password }`.
  - Validates username format, mobile number format, valid email, Persian-only first/last names, and strict password complexity via Joi (`src/validations/auth.validation.js`).
  - Creates account with `role: null` and returns `201 Created` with JWT and user profile (`role: null`, `subgroups: []`).
- `POST /api/v1/auth/login`:
  - Request body: `{ identifier, password }` (where identifier is `username` OR `mobile`).
  - Works for both assigned users and pending (`role: null`) users; returns `200 OK` with JWT and user profile (`role`, `subgroups`, `permissions`).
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
  - Works for both assigned users and pending (`role: null`) users; returns sanitized profile including `role`, `subgroups`, and `permissions`.
- `authenticateToken` middleware (`src/middlewares/auth.middleware.js`) to verify JWT, load active user + subgroup/permission context, and attach payload to `req.user`.
- `requireRole(...)` middleware (`src/middlewares/auth.middleware.js`) to restrict protected routes by role, returning `403` (`ROLE_PENDING_ASSIGNMENT`) when `req.user.role === null` and `403` (`FORBIDDEN`) when the assigned role is unauthorized.

**Acceptance:**
- A user can register with username, mobile, email, Persian `firstName`, Persian `lastName`, and password; account is created with `role: null` and `subgroups: []`. Duplicate username, mobile, or email receives a standardized `409 Conflict` response.
- Attempting to register non-Persian first/last names or weak passwords fails with `400` validation error.
- Users (including `role: null` pending users) can log in using either their `username` or `mobile` number; bad credentials receive a standardized `401` response with a generic error message.
- Authenticated user can reset their password by providing current and new password.
- User can recover/change forgotten password via username or mobile.
- Passwords are encrypted with bcrypt; plaintext is never stored or returned.
- `GET /api/v1/auth/me` returns `401` when no token is provided, and `200` with user data (`role`, `subgroups`, `permissions`) when authenticated—even when `role` is `null`.
- Protected routes enforcing `requireRole(...)` reject `role: null` users with `403` (`ROLE_PENDING_ASSIGNMENT`).
- All auth endpoints are fully documented in `src/swagger/auth.swagger.js`.

---

## F2 — Categories Management

Classification taxonomy and visibility scoping for circulars.

- `Category` Prisma model (`id`, `name`, `slug`, `description`, `isPublic` boolean defaulting to `false`, `createdAt`, `updatedAt`).
- Layered implementation: `src/repositories/category.repository.js`, `src/services/category.service.js`, `src/controllers/category.controller.js`, `src/validations/category.validation.js` (Joi), `src/routes/category.routes.js`, and decoupled Swagger in `src/swagger/category.swagger.js`.
- `GET /api/v1/categories` (Optional auth, visibility-scoped):
  - Unauthenticated guests (and unassigned `role: null` users): returns only public categories (`isPublic = true`) with accessible circular counts.
  - Authenticated `USER`: returns public categories plus categories authorized via any of the user's active `UserSubgroup` assignments (`SubgroupCategoryAccess`), or all categories if at least one assigned active subgroup has `canViewAllCategories = true`.
  - `ADMIN` / `SUPER_ADMIN`: returns all categories (with `isPublic` flag and circular counts).
- `POST /api/v1/categories` (`ADMIN` with `CAN_MANAGE_CATEGORIES`, or `SUPER_ADMIN`): Create category (including `isPublic`).
- `PUT /api/v1/categories/:id` (`ADMIN` with `CAN_MANAGE_CATEGORIES`, or `SUPER_ADMIN`): Update category metadata and `isPublic` visibility.
- `DELETE /api/v1/categories/:id` (`ADMIN` with `CAN_MANAGE_CATEGORIES`, or `SUPER_ADMIN`): Delete category with safety check preventing deletion if circulars are attached.

**Acceptance:**
- Guests can call `GET /api/v1/categories` without authentication and receive only `isPublic: true` categories.
- Authenticated `USER` receives `isPublic: true` + subgroup-authorized categories (or all categories when belonging to a `canViewAllCategories` subgroup).
- `ADMIN` and `SUPER_ADMIN` receive all categories.
- Unassigned (`role: null`) or non-admin users attempting to create, edit, or delete categories receive `403 Forbidden` (`ROLE_PENDING_ASSIGNMENT` or `FORBIDDEN`).
- An `ADMIN` whose `CAN_MANAGE_CATEGORIES` permission was revoked by `SUPER_ADMIN` receives `403 Forbidden`.
- Fully documented in `src/swagger/category.swagger.js`.

---

## F3 — Dynamic Subgroups, Category Access & User Role Assignment

Dynamic user subgroup hierarchy, M:N subgroup-to-category permissions, pending user onboarding, and centralized access policy enforcement.

- Prisma Data Models (`prisma/schema.prisma`):
  - `UserSubgroup`: `id`, `name` (unique), `slug` (unique), `description` (optional Text), `parentId` (optional self-relation for subgroup hierarchy, e.g., staff → educational / financial), `canViewAllCategories` (boolean, default `false`), `isActive` (boolean, default `true`), `createdAt`, `updatedAt`.
  - `UserSubgroupAssignment`: M:N join table between `User` and `UserSubgroup` (`userId`, `subgroupId`, `assignedAt`) with cascade deletes.
  - `SubgroupCategoryAccess`: M:N join table between `UserSubgroup` and `Category` (`subgroupId`, `categoryId`, `createdAt`) with cascade deletes.
- Centralized Access Policy & Permission Middleware:
  - `src/policies/access.policy.js`: Single source of truth for resolving effective user category visibility (`isPublic` categories for guests/unassigned users, union of active subgroup `SubgroupCategoryAccess` categories or all categories if `canViewAllCategories` for `USER`, full access for `ADMIN`/`SUPER_ADMIN`), reused across Categories, Circulars, Downloads, Tickets, and future RAG/MCP.
  - `requirePermission(permission)` middleware (`src/middlewares/auth.middleware.js`): Allows `SUPER_ADMIN` unconditionally and enforces granular `permissions` flags for `ADMIN` (rejecting revoked permissions with `403 Forbidden`, `INSUFFICIENT_PERMISSION`).
- Subgroup Management Endpoints (`ADMIN` with `CAN_MANAGE_SUBGROUPS`, or `SUPER_ADMIN`):
  - `GET /api/v1/subgroups`: List subgroups (with optional hierarchy/status filters `?isActive=&parentId=&q=`, parent/child structure, and assigned category IDs).
  - `GET /api/v1/subgroups/:id`: Get subgroup details, parent/children, and authorized categories.
  - `POST /api/v1/subgroups`: Create subgroup (validating optional `parentId`, `canViewAllCategories`, `isActive`, and preventing invalid/circular parent links).
  - `PUT /api/v1/subgroups/:id`: Update subgroup (`name`, `slug`, `description`, `parentId`, `canViewAllCategories`, `isActive`; preventing self-parenting or cycles).
  - `PUT /api/v1/subgroups/:id/categories`: Replace allowed `categoryIds` (`SubgroupCategoryAccess`) for a subgroup.
  - `DELETE /api/v1/subgroups/:id`: Delete subgroup cleanly (cascade-cleaning join assignments or rejecting if active children exist).
- User Role & Subgroup Assignment Endpoints (`ADMIN` with `CAN_ASSIGN_USER_ROLES`, or `SUPER_ADMIN`):
  - `GET /api/v1/users`: List pending (`role: null`) and assigned (`role: "USER"`) normal users with search, `status` (`pending` | `assigned`), `subgroupId`, and pagination filters (never exposing or modifying `ADMIN`/`SUPER_ADMIN` accounts).
  - `GET /api/v1/users/:id`: Get user details, current `role`, and assigned `subgroups`.
  - `PATCH /api/v1/users/:id/assignment`: Assign `role: "USER"` and `subgroupIds` (`UserSubgroupAssignment` M:N replacement) to a pending or existing normal user account (validating all `subgroupIds` exist and are active; preventing role escalation or modification of `ADMIN`/`SUPER_ADMIN` targets).
  - `PATCH /api/v1/users/:id/status`: Activate or deactivate normal/pending user accounts (`isActive`).
- Layered implementation using Prisma repositories, Joi validations (`src/validations/`), services, controllers, routes, `src/policies/access.policy.js`, and decoupled Swagger (`src/swagger/`).

**Acceptance:**
- `ADMIN` (with permissions intact) and `SUPER_ADMIN` can CRUD dynamic subgroups, build parent-child subgroup trees, toggle `canViewAllCategories`, and configure M:N `categoryIds` per subgroup.
- `ADMIN` (with `CAN_ASSIGN_USER_ROLES`) and `SUPER_ADMIN` can list pending (`role: null`) users and assign `role: "USER"` along with one or more `subgroupIds`.
- Attempting to assign `ADMIN` or `SUPER_ADMIN` roles, or modify an `ADMIN`/`SUPER_ADMIN` account via `/api/v1/users/*`, is rejected with `403 Forbidden`.
- An `ADMIN` with `CAN_MANAGE_SUBGROUPS` or `CAN_ASSIGN_USER_ROLES` revoked by `SUPER_ADMIN` receives `403 Forbidden`.
- All endpoints are documented in Swagger (`src/swagger/`).

---

## F4 — Circulars Management & File Upload (Admin)

Full lifecycle management for university circulars and official document attachments.

- `Circular` Prisma model with metadata (`title`, `circularNumber`, `issueDate`, `categoryId`, `summary`, `description`, `issuingAuthority`, `isFeatured`, `createdById`, file metadata `fileUrl`, `fileName`, `fileSize`, `mimeType`).
- Secure file upload middleware (`Multer`) saving to `/uploads/circulars`:
  - Allowed types: PDF, DOCX, images (JPEG, PNG).
  - Max size: 25MB.
  - Sanitized unique file names (UUID + extension).
- `POST /api/v1/circulars` (`ADMIN` with `CAN_MANAGE_CIRCULARS`, or `SUPER_ADMIN`): Multipart form upload creating circular record and saving attachment.
- `PUT /api/v1/circulars/:id` (`ADMIN` with `CAN_MANAGE_CIRCULARS`, or `SUPER_ADMIN`): Update metadata or replace attachment (cleans up old file).
- `PATCH /api/v1/circulars/:id/featured` (`ADMIN` with `CAN_MANAGE_CIRCULARS`, or `SUPER_ADMIN`): Toggle favorite / featured status.
- `DELETE /api/v1/circulars/:id` (`ADMIN` with `CAN_DELETE_CIRCULARS`, or `SUPER_ADMIN`): Remove database entry and delete physical file from disk.
- Uses Prisma repository, Joi validation, service, controller, and decoupled Swagger (`src/swagger/circular.swagger.js`).

**Acceptance:**
- Admin can upload a circular with a PDF; file lands securely on disk and record is saved in DB.
- Invalid file types or oversized files are rejected with a standardized `400` error.
- Deleting a circular deletes both the DB record and the associated physical file.
- Operations enforce role (`ADMIN`/`SUPER_ADMIN`) and `requirePermission(...)` checks.
- Fully documented in `src/swagger/circular.swagger.js` with `multipart/form-data` support.

---

## F5 — Circulars Browsing, Search & Download

Visibility-scoped access to circulars for public visitors and subgroup-assigned users.

- Visibility enforcement via `src/policies/access.policy.js`:
  - Unauthenticated guests (and unassigned `role: null` users): can only browse, search, view, and download circulars in `isPublic = true` categories.
  - Authenticated `USER`: can browse, search, view, and download circulars in `isPublic = true` categories plus categories authorized by their active `UserSubgroup` memberships (or all categories if a subgroup has `canViewAllCategories = true`).
  - `ADMIN` and `SUPER_ADMIN`: full visibility across all circulars.
- `GET /api/v1/circulars`:
  - Query filters (validated with Joi): `q` (search title, number, summary), `categoryId`, `issuingAuthority`, `startDate`, `endDate`.
  - Pagination: `page`, `limit` (defaults: page 1, limit 10).
  - Sorting: `issueDate` desc, etc.
- `GET /api/v1/circulars/featured`: Returns pinned/favorite circulars within the caller's visibility scope for home screen carousels/banners.
- `GET /api/v1/circulars/:id`: Returns full details of a specific circular if visible to the caller (otherwise `403 Forbidden` / `404 Not Found` per policy).
- `GET /api/v1/circulars/:id/download`: Streams the official document file with proper `Content-Disposition` headers if the caller is authorized to view the circular's category.

**Acceptance:**
- Unauthenticated visitors can search, filter, paginate, view, and download circulars in `isPublic: true` categories, and cannot access restricted-category circulars.
- Authenticated `USER` sees `isPublic` + subgroup-authorized circulars only; attempting to fetch or download an unauthorized circular returns `403 Forbidden`.
- Search correctly matches Persian keywords and circular numbers.
- File streaming works across browsers and mobile download managers.
- Fully documented in `src/swagger/circular.swagger.js`.

---

## F6 — Q&A / Ticketing System

Interactive inquiry system connecting authenticated users with university administrative staff.

- `Ticket` and `TicketReply` Prisma models.
- Strictly requires an assigned role (`role !== null`); pending `role: null` users receive `403` (`ROLE_PENDING_ASSIGNMENT`).
- Circular visibility enforcement via `src/policies/access.policy.js`: when a `USER` creates a ticket referencing a `circularId` (or views a ticket tied to a `circularId`), the policy verifies that the circular's category is accessible to that user.
- `POST /api/v1/tickets` (`USER`, `ADMIN`, `SUPER_ADMIN`): Create inquiry, optionally referencing an accessible `circularId`.
- `GET /api/v1/tickets/my` (`USER`, `ADMIN`, `SUPER_ADMIN`): View user's submitted tickets and their statuses.
- `GET /api/v1/tickets/:id` (Ticket owner with circular access, or `ADMIN` with `CAN_REPLY_TICKETS` / `SUPER_ADMIN`): View full thread and replies.
- `POST /api/v1/tickets/:id/replies` (Ticket owner or `ADMIN` with `CAN_REPLY_TICKETS` / `SUPER_ADMIN`): Add message to ticket thread.
- `GET /api/v1/tickets` (`ADMIN` with `CAN_REPLY_TICKETS`, or `SUPER_ADMIN`): View all user inquiries with filters (`status`, `circularId`, `date`).
- `PATCH /api/v1/tickets/:id/status` (`ADMIN` with `CAN_REPLY_TICKETS`, or `SUPER_ADMIN`): Update status (`PENDING`, `ANSWERED`, `CLOSED`).
- Uses Prisma repository, Joi validation, service, controller, and decoupled Swagger (`src/swagger/ticket.swagger.js`).

**Acceptance:**
- Unauthenticated users cannot submit tickets (returns `401`), and pending `role: null` users receive `403` (`ROLE_PENDING_ASSIGNMENT`).
- `USER` cannot attach a `circularId` from a restricted category they do not have access to (`403 Forbidden`).
- Normal users can only view their own tickets; admins can view all tickets.
- Admin answers are tagged as official (`isOfficial = true`).
- Status transitions function correctly.
- Fully documented in `src/swagger/ticket.swagger.js`.

---

## F7 — Super Admin & Admin Permission Governance

Centralized administration and granular `ADMIN` capability governance reserved exclusively for `SUPER_ADMIN`.

- `GET /api/v1/admin/users` (`SUPER_ADMIN` only): List all accounts (`USER`, `ADMIN`, `SUPER_ADMIN`, and pending `role: null`) with role/status filters.
- `POST /api/v1/admin/users` (`SUPER_ADMIN` only): Provision new `ADMIN` (or `USER`) accounts with initial granular `permissions`.
- `PATCH /api/v1/admin/users/:id/role` (`SUPER_ADMIN` only): Promote/demote user roles (`USER` ↔ `ADMIN`, or assign initial role).
- `PATCH /api/v1/admin/users/:id/permissions` (`SUPER_ADMIN` only): Grant or revoke granular `ADMIN` permission flags in `User.permissions` (e.g., `CAN_MANAGE_SUBGROUPS`, `CAN_ASSIGN_USER_ROLES`, `CAN_MANAGE_CATEGORIES`, `CAN_MANAGE_CIRCULARS`, `CAN_DELETE_CIRCULARS`, `CAN_REPLY_TICKETS`).
- `PATCH /api/v1/admin/users/:id/status` (`SUPER_ADMIN` only): Activate or deactivate accounts (`isActive`).
- Uses Prisma repository, Joi validation, service, controller, and decoupled Swagger (`src/swagger/admin.swagger.js`).

**Acceptance:**
- Non-super admins (including `ADMIN`, `USER`, and pending `role: null`) attempting to call `/api/v1/admin/*` receive `403 Forbidden`.
- `SUPER_ADMIN` can provision admins, modify roles, toggle account status, and grant/revoke granular `ADMIN` permission flags.
- Revoking a permission on an `ADMIN` immediately blocks that capability via `requirePermission(...)`.
- Fully documented in `src/swagger/admin.swagger.js`.

---

## F8 — AI Q&A Engine & RAG / MCP Integration (Phase 2 Roadmap)

Advanced intelligent assistant capabilities strictly respecting circular visibility policies.

- PDF text extraction pipeline upon circular upload.
- Text chunking and vector embeddings generation (tagged with `categoryId`).
- Semantic search endpoint over circular content, filtered via `src/policies/access.policy.js` so guests only search `isPublic` circulars and authenticated `USER`s only search `isPublic` + subgroup-authorized circulars.
- LLM Q&A endpoint delivering grounded answers with circular citations within the caller's visibility scope.
- Model Context Protocol (MCP) tool exposure for external agents enforcing the same `access.policy.js` authorization boundaries.
