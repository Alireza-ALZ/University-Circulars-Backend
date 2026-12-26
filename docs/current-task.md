# current-task — The Single Active Task

**Task:** F2 — Categories Management  
**Status:** not started  
**Spec:** see `docs/features.md` → F2. Review `docs/stack.md`, `docs/rules.md`, and `docs/architecture.md` before implementation.

---

## Scope

- **Repository Layer (`src/repositories/category.repository.js`):**
  - List categories with visibility filtering (`isPublic: true` only vs `isPublic: true` + `categoryIds` vs all) and associated circular counts.
  - Find category by `id` and by `slug` / `name`.
  - Create category (`name`, `slug`, `description?`, `isPublic`).
  - Update category metadata and `isPublic` flag.
  - Delete category (with safety check preventing deletion if circulars are attached).
- **Validation Layer (`src/validations/category.validation.js`):**
  - Joi schemas for create/update category payloads (`name`, `slug`, `description`, `isPublic`) and `:id` route params.
- **Service & Controller Layers (`src/services/category.service.js`, `src/controllers/category.controller.js`):**
  - `GET /api/v1/categories` (Optional auth, visibility-scoped: guests/`role: null` see `isPublic: true`; `USER` sees `isPublic: true` + subgroup-authorized categories or all if `canViewAllCategories`; `ADMIN`/`SUPER_ADMIN` see all).
  - `POST /api/v1/categories` (`ADMIN` with `CAN_MANAGE_CATEGORIES`, or `SUPER_ADMIN`).
  - `PUT /api/v1/categories/:id` (`ADMIN` with `CAN_MANAGE_CATEGORIES`, or `SUPER_ADMIN`).
  - `DELETE /api/v1/categories/:id` (`ADMIN` with `CAN_MANAGE_CATEGORIES`, or `SUPER_ADMIN`).
- **Routes & Swagger (`src/routes/category.routes.js`, `src/routes/index.js`, `src/swagger/category.swagger.js`):**
  - Register `/api/v1/categories` routes and decouple OpenAPI 3.0 documentation into `src/swagger/category.swagger.js`.
- **Middleware (`src/middlewares/auth.middleware.js`):**
  - Add `optionalAuth` (attaches `req.user` if valid Bearer token is present; proceeds with `req.user = null` otherwise) and `requirePermission(permission)` (fail-closed check for `ADMIN` `permissions` flags; `SUPER_ADMIN` passes unconditionally).
- **Unit & Integration Tests (`tests/`):**
  - Full unit & integration test coverage for category repository, service, controller, validations, and visibility-scoped endpoints.

---

## Out of Scope

- Dynamic user subgroups CRUD, subgroup-to-category mapping endpoints, pending user listing/role assignment, and `src/policies/access.policy.js` full module (belongs to F3; basic category visibility helper may be placed cleanly so F3 extends it).
- Circulars CRUD & PDF file uploads (belongs to F4).
- Circulars browsing, search & download (belongs to F5).
- Ticketing and Q&A (belongs to F6).
- Super Admin admin/permission governance endpoints (belongs to F7).

---

## Verification Checklist

- [ ] `GET /api/v1/categories` returns only `isPublic: true` categories for unauthenticated guests and `role: null` users.
- [ ] `GET /api/v1/categories` returns `isPublic: true` + subgroup-authorized categories for `USER` (or all when `canViewAllCategories = true`), and all categories for `ADMIN` / `SUPER_ADMIN`.
- [ ] `POST`, `PUT`, `DELETE /api/v1/categories` require `ADMIN` (with `CAN_MANAGE_CATEGORIES`) or `SUPER_ADMIN`; `role: null`, `USER`, and revoked-permission `ADMIN` receive `403`.
- [ ] Deleting a category with attached circulars is rejected safely.
- [ ] All routes are documented in `src/swagger/category.swagger.js` and visible at `/api/docs`.
- [ ] `npm test` and `npm run format:check` pass cleanly.

---

## On Completion

1. Verify all checklist items and run `npm test` and `npm run format:check`.
2. Append entry to `docs/done.md`.
3. Load `F3 — Dynamic Subgroups, Category Access & User Role Assignment` into `docs/current-task.md`.
