# current-task — The Single Active Task

**Task:** F1 — Authentication & Identity (JWT + RBAC)  
**Status:** not started  
**Spec:** see `docs/features.md` → F1. Review `docs/stack.md`, `docs/rules.md`, and `docs/architecture.md` before implementation.

---

## Scope

- Database table creation for `users` in MySQL (with `USER`, `ADMIN`, `SUPER_ADMIN` roles).
- `src/models/user.model.js` with queries for user creation, lookup by email, and ID lookup.
- Seed script to bootstrap the initial `SUPER_ADMIN` account using environment variables (`SUPER_ADMIN_INITIAL_EMAIL`, `SUPER_ADMIN_INITIAL_PASSWORD`).
- `POST /api/v1/auth/register` (Validation: email format, password min length, full name; bcrypt password hashing).
- `POST /api/v1/auth/login` (Authentication, returns JWT signed token and sanitized user profile).
- `authMiddleware` to verify JWT and attach authenticated user to `req.user`.
- `requireRole(...)` middleware to restrict routes by role (`USER`, `ADMIN`, `SUPER_ADMIN`).
- `GET /api/v1/auth/me` (Protected: returns authenticated user's profile).
- Full Swagger OpenAPI 3.0 documentation for all authentication endpoints.

---

## Out of Scope

- Circular CRUD and file uploads (belongs to F3).
- Category management (belongs to F2).
- Ticket submission (belongs to F5).
- Admin role management panel endpoints (belongs to F6).

---

## Verification Checklist

- [ ] Users table exists in MySQL with proper schema and indexes.
- [ ] `POST /api/v1/auth/register` registers a new user with bcrypt-hashed password and returns 201 with token and user object.
- [ ] Attempting to register an existing email returns standardized 409 Conflict error envelope.
- [ ] `POST /api/v1/auth/login` validates credentials and returns standardized 200 envelope with JWT.
- [ ] Bad credentials on login return standardized 401 error envelope with generic message.
- [ ] `GET /api/v1/auth/me` without Bearer token returns 401 Unauthorized error envelope.
- [ ] `GET /api/v1/auth/me` with valid Bearer token returns 200 OK with authenticated user profile.
- [ ] All auth routes are accessible and interactive in Swagger UI (`/api/docs`).

---

## On Completion

1. Verify all checklist items.
2. Append entry to `docs/done.md`.
3. Load `F2 — Categories Management` into this file.
4. Commit changes with a descriptive message.
