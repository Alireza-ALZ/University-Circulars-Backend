# current-task — The Single Active Task

**Task:** F3 — Dynamic Subgroups, Category Access & User Role Assignment  
**Status:** not started  
**Spec:** see `docs/features.md` → F3. Review `docs/stack.md`, `docs/rules.md`, and `docs/architecture.md` before implementation.

---

## Scope

- **Subgroups Layered Module (`src/`):**
  - `src/repositories/subgroup.repository.js`: CRUD for `UserSubgroup` (supporting optional `parentId` hierarchy, `canViewAllCategories`, `isActive`), parent/child & cycle checks, attached user/child guards before deletion, and M:N `SubgroupCategoryAccess` replacement (`replaceCategories(id, categoryIds)`).
  - `src/validations/subgroup.validation.js`: Joi schemas for create/update subgroup, `:id` param, query filters (`isActive`, `parentId`, `q`), and `categoryIds` array replacement.
  - `src/services/subgroup.service.js` & `src/controllers/subgroup.controller.js`:
    - `GET /api/v1/subgroups` (`ADMIN` with `CAN_MANAGE_SUBGROUPS` or `SUPER_ADMIN`)
    - `GET /api/v1/subgroups/:id` (`ADMIN` with `CAN_MANAGE_SUBGROUPS` or `SUPER_ADMIN`)
    - `POST /api/v1/subgroups` (`ADMIN` with `CAN_MANAGE_SUBGROUPS` or `SUPER_ADMIN`)
    - `PUT /api/v1/subgroups/:id` (`ADMIN` with `CAN_MANAGE_SUBGROUPS` or `SUPER_ADMIN`)
    - `PUT /api/v1/subgroups/:id/categories` (`ADMIN` with `CAN_MANAGE_SUBGROUPS` or `SUPER_ADMIN`)
    - `DELETE /api/v1/subgroups/:id` (`ADMIN` with `CAN_MANAGE_SUBGROUPS` or `SUPER_ADMIN`)
- **User Role & Subgroup Assignment Module (`src/`):**
  - Extend `src/repositories/user.repository.js` and add `src/validations/user.validation.js`, `src/services/user.service.js`, `src/controllers/user.controller.js`:
    - `GET /api/v1/users` (`ADMIN` with `CAN_ASSIGN_USER_ROLES` or `SUPER_ADMIN`; filterable by `status=pending|assigned`, `subgroupId`, `q`; excludes `ADMIN`/`SUPER_ADMIN`).
    - `GET /api/v1/users/:id` (`ADMIN` with `CAN_ASSIGN_USER_ROLES` or `SUPER_ADMIN`; rejects `ADMIN`/`SUPER_ADMIN` targets with `403`).
    - `PATCH /api/v1/users/:id/assignment` (`ADMIN` with `CAN_ASSIGN_USER_ROLES` or `SUPER_ADMIN`; assigns `role: "USER"` + active `subgroupIds`, rejects `ADMIN`/`SUPER_ADMIN` targets with `403`).
    - `PATCH /api/v1/users/:id/status` (`ADMIN` with `CAN_ASSIGN_USER_ROLES` or `SUPER_ADMIN`; activates/deactivates pending/normal accounts, rejects `ADMIN`/`SUPER_ADMIN` targets with `403`).
- **Centralized Policy & Swagger (`src/policies/access.policy.js`, `src/swagger/`):**
  - Extend `src/policies/access.policy.js` with circular/ticket visibility helpers (`buildCircularVisibilityWhere(user)`, `canAccessCircular(user, circular)`).
  - Document all `/subgroups` and `/users` endpoints in `src/swagger/subgroup.swagger.js` and `src/swagger/user.swagger.js`.
- **Unit & Integration Tests (`tests/`):**
  - Full unit & integration test coverage for subgroup CRUD, cycle prevention, category mapping, pending user role/subgroup assignment, privilege boundary (`ADMIN` cannot view/modify `ADMIN`/`SUPER_ADMIN` targets), and `requirePermission` enforcement.

---

## Out of Scope

- Circulars CRUD & file uploads (belongs to F4).
- Circulars browsing, search & download (belongs to F5).
- Ticketing and Q&A (belongs to F6).
- Super Admin admin/permission governance endpoints `/api/v1/admin/*` (belongs to F7).

---

## Verification Checklist

- [ ] `ADMIN` (with `CAN_MANAGE_SUBGROUPS`) and `SUPER_ADMIN` can CRUD subgroups, manage `parentId` hierarchy without cycles, toggle `canViewAllCategories`, and replace M:N `categoryIds`.
- [ ] Deleting a subgroup with attached users or child subgroups is safely rejected (`409`).
- [ ] `ADMIN` (with `CAN_ASSIGN_USER_ROLES`) and `SUPER_ADMIN` can list pending (`role: null`) users and assign `role: "USER"` + active `subgroupIds`.
- [ ] Any attempt via `/api/v1/users/*` to view, assign, or deactivate an `ADMIN`/`SUPER_ADMIN` account is rejected with `403`.
- [ ] Revoked-permission `ADMIN` receives `403 INSUFFICIENT_PERMISSION`.
- [ ] All routes are documented in Swagger UI (`/api/docs`).
- [ ] `npm test` and `npm run format:check` pass cleanly.

---

## On Completion

1. Verify all checklist items and run `npm test` and `npm run format:check`.
2. Append entry to `docs/done.md`.
3. Load `F4 — Circulars Management & File Upload (Admin)` into `docs/current-task.md`.
