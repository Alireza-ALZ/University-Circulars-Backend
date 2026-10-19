# current-task — The Single Active Task

**Task:** F1 — Authentication & Identity (JWT + RBAC)  
**Status:** ready for implementation  
**Spec:** see `docs/features.md` → F1. Review `docs/stack.md`, `docs/rules.md`, and `docs/architecture.md` before implementation.

---

## Scope

- MySQL `users` table creation (columns: `id`, `username`, `mobile`, `password_hash`, `role`, `permissions`, `is_active`, `created_at`, `updated_at`).
- `src/models/user.model.js` with functions for:
  - Table initialization / auto-migration.
  - User creation (`username`, `mobile`, `passwordHash`, `role`).
  - User lookup by `id`.
  - User lookup by `username` OR `mobile` (`findUserByIdentifier`).
  - Password update (`updateUserPassword`).
  - Super admin initial seed from environment variables.
- Password hashing helper using `bcryptjs` (`src/utils/hash.util.js`).
- Token utility using `jsonwebtoken` (`src/utils/token.util.js`).
- Middleware:
  - `authenticateToken`: extracts Bearer token, verifies JWT, checks `is_active`, attaches `req.user`.
  - `requireRole(allowedRoles)`: enforces RBAC for route access.
- Controller & Service endpoints (`src/controllers/auth.controller.js`, `src/routes/auth.routes.js`):
  - `POST /api/v1/auth/register` (Fields: `username`, `password`, `mobile`).
  - `POST /api/v1/auth/login` (Fields: `identifier` [username or mobile], `password`).
  - `POST /api/v1/auth/reset-password` (Protected: `currentPassword`, `newPassword`).
  - `POST /api/v1/auth/forgot-password` (Public: `identifier` [username or mobile], `newPassword`).
  - `GET /api/v1/auth/me` (Protected: returns profile).
- Complete OpenAPI / Swagger JSDoc documentation for all authentication routes.

---

## Out of Scope

- Circular CRUD & file attachments (belongs to F3).
- Category management (belongs to F2).
- Ticket submission (belongs to F5).
- Admin role promotion / demotion panels (belongs to F6).

---

## Verification Checklist

- [ ] `users` table auto-creates in MySQL with unique indexes on `username` and `mobile`.
- [ ] `POST /api/v1/auth/register` validates inputs, hashes password, saves user, and returns 201 with JWT token.
- [ ] Attempting duplicate `username` or `mobile` returns 409 Conflict error envelope.
- [ ] `POST /api/v1/auth/login` succeeds with either `username` or `mobile` + `password`, returning 200 with JWT token.
- [ ] Bad credentials on login return standardized 401 Unauthorized envelope.
- [ ] `POST /api/v1/auth/reset-password` without Bearer token returns 401 Unauthorized.
- [ ] `POST /api/v1/auth/reset-password` with valid token verifies current password and updates to new password.
- [ ] `POST /api/v1/auth/forgot-password` resets password given valid identifier (username/mobile) and new password.
- [ ] `GET /api/v1/auth/me` returns current user profile when authenticated.
- [ ] All 4 auth routes + me route are documented and testable in Swagger UI (`/api/docs`).

---

## On Completion

1. Verify all checklist items.
2. Append entry to `docs/done.md`.
3. Load `F2 — Categories Management` into this file.
