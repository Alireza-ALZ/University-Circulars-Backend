# current-task — The Single Active Task

**Task:** Schema Migration & F1 Pending-Role Auth Update  
**Status:** not started  
**Spec:** see `docs/features.md` → F1 (Pending-Role Update Spec) & F2/F3 schema foundations. Review `docs/stack.md`, `docs/rules.md`, and `docs/architecture.md` before implementation.

---

## Scope

- **Prisma Schema & Migration (`prisma/schema.prisma`):**
  - Update `User.role` from `Role @default(USER)` to nullable `Role?` (no default value).
  - Add `UserSubgroup` model (`id`, `name` unique, `slug` unique, `description` optional Text, `parentId` optional self-relation for subgroup hierarchy, `canViewAllCategories` Boolean `@default(false)`, `isActive` Boolean `@default(true)`, `createdAt`, `updatedAt`).
  - Add `UserSubgroupAssignment` M:N join table between `User` and `UserSubgroup` (`userId`, `subgroupId`, `assignedAt`) with cascade deletes.
  - Add `isPublic Boolean @default(false) @map("is_public")` to `Category`.
  - Add `SubgroupCategoryAccess` M:N join table between `UserSubgroup` and `Category` (`subgroupId`, `categoryId`, `createdAt`) with cascade deletes.
  - Generate and apply Prisma migration (`npx prisma migrate dev`) and regenerate Prisma Client (`npx prisma generate`), keeping the test database synchronized.
- **Repository Layer (`src/repositories/user.repository.js`):**
  - Update `create()` so `role` defaults to `null` when omitted (explicit `role` remains supported for `seedInitialSuperAdmin` and future admin provisioning).
  - Update `findById()` and `findByIdentifier()` (or profile selection helpers) to include the user's active assigned subgroups via `UserSubgroupAssignment` → `UserSubgroup` (`id`, `name`, `slug`, `canViewAllCategories`, `isActive`).
- **Service Layer (`src/services/auth.service.js`):**
  - Update `register()` to create users with `role: null` (instead of `"USER"`), sign JWT with `role: null`, and return `{ token, user }` containing `role: null` and `subgroups: []`.
  - Ensure `login()` and `getProfile()` (`GET /api/v1/auth/me`) work seamlessly for `role: null` users and return `role`, `subgroups`, and `permissions`.
  - Keep `seedInitialSuperAdmin()` creating `SUPER_ADMIN` with `role: "SUPER_ADMIN"`.
- **Middleware Layer (`src/middlewares/auth.middleware.js`):**
  - Update `authenticateToken` to attach `role`, `subgroups`, and `permissions` on `req.user` (allowing `role: null` users through authentication for `/auth/me` and `/auth/reset-password`).
  - Update `requireRole(allowedRoles)` to explicitly reject users with `req.user.role === null` using `403 Forbidden` and error code `ROLE_PENDING_ASSIGNMENT` (distinct from `403 FORBIDDEN` for an assigned role not in `allowedRoles`).
- **Swagger Documentation (`src/swagger/auth.swagger.js`):**
  - Update OpenAPI schemas and endpoint descriptions for `/auth/register`, `/auth/login`, and `/auth/me` to reflect nullable `role` (`null | "USER" | "ADMIN" | "SUPER_ADMIN"`), `subgroups` array, `permissions`, and `403 ROLE_PENDING_ASSIGNMENT` behavior.
- **Unit & Integration Tests (`tests/`):**
  - Update `tests/helpers/` (`fixtures.js`, `mock-builders.js`, `auth-helpers.js`) and F1 unit/integration test suites (`tests/unit/` and `tests/integration/auth/`) to expect `role: null` and `subgroups: []` on registration.
  - Add unit and integration test coverage verifying:
    - `POST /api/v1/auth/register` creates a user with `role: null` and `subgroups: []`.
    - `POST /api/v1/auth/login` and `GET /api/v1/auth/me` succeed (`200 OK`) for `role: null` users.
    - `requireRole(...)` rejects `role: null` users with `403` and `error.code === "ROLE_PENDING_ASSIGNMENT"`.

---

## Out of Scope

- Categories CRUD endpoints and public/subgroup-scoped `GET /api/v1/categories` (belongs to F2).
- Subgroup CRUD, category access assignment, pending user listing/assignment endpoints, `src/policies/access.policy.js`, and `requirePermission` middleware (belongs to F3).
- Circulars CRUD & file uploads (belongs to F4).
- Circulars browsing, search & download (belongs to F5).
- Ticketing and Q&A (belongs to F6).
- Super Admin admin/permission governance endpoints (belongs to F7).

---

## Verification Checklist

- [ ] `prisma/schema.prisma` contains nullable `User.role`, `UserSubgroup` (with optional `parentId` and `canViewAllCategories`), `UserSubgroupAssignment`, `Category.isPublic`, and `SubgroupCategoryAccess`.
- [ ] Prisma migration runs cleanly on both development and test MySQL databases.
- [ ] `POST /api/v1/auth/register` persists `role: null` and returns `201 Created` with `user.role === null` and `user.subgroups` (`[]`).
- [ ] `POST /api/v1/auth/login` and `GET /api/v1/auth/me` return `200 OK` for `role: null` users with `role`, `subgroups`, and `permissions`.
- [ ] `requireRole(...)` returns `403 Forbidden` with `error.code === "ROLE_PENDING_ASSIGNMENT"` when `req.user.role === null`.
- [ ] `src/swagger/auth.swagger.js` accurately documents the updated auth responses and pending-role behavior at `/api/docs`.
- [ ] All unit and integration tests (`npm test`) pass with 100% pass rate and `npm run format:check` passes cleanly.

---

## On Completion

1. Verify all checklist items and run `npm test` and `npm run format:check`.
2. Append entry to `docs/done.md`.
3. Load `F2 — Categories Management` into `docs/current-task.md`.
