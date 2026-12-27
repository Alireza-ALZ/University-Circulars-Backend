# done — Completed Work Log

Append-only. One entry per finished feature, newest at the top. Format:

```
## YYYY-MM-DD — F# Feature name
- What shipped (1-3 bullets)
- Deviations from the spec, if any, and where the docs were updated
```

---

## 2026-12-27 — F2 Categories Management
- Added `PERMISSIONS` constants (`src/constants/permissions.js`), `optionalAuth` (strict `401` on invalid/expired token) & fail-closed `requirePermission` (`src/middlewares/auth.middleware.js`), `validateParams` (`src/middlewares/validate.middleware.js`), and `accessPolicy.getCategoryVisibilityFilter` (`src/policies/access.policy.js`).
- Implemented layered Categories module (`category.repository.js`, `category.validation.js`, `category.service.js`, `category.controller.js`, `category.routes.js`, mounted at `/api/v1/categories`) with `isPublic` visibility scoping, duplicate `name`/`slug` conflict guards, and `CATEGORY_HAS_CIRCULARS` delete protection.
- Documented all category endpoints in `src/swagger/category.swagger.js` and added unit + integration tests (`20/20` suites, `269/269` tests passing).

## 2026-12-26 — Schema Migration & F1 Pending-Role Auth Update
- Updated `prisma/schema.prisma` to make `User.role` nullable (`Role?`), added `UserSubgroup` (with optional `parentId` hierarchy and `canViewAllCategories`), M:N join tables `UserSubgroupAssignment` and `SubgroupCategoryAccess`, and `Category.isPublic`; synced dev & test MySQL databases via `npx prisma db push && npx prisma generate`.
- Updated `user.repository.js`, `auth.service.js`, and `auth.middleware.js` so `register` assigns `role: null` and `subgroups: []`, `login` and `GET /api/v1/auth/me` work for `role: null` users returning `role`, `subgroups`, and `permissions`, and `requireRole(...)` rejects `role: null` with `403 ROLE_PENDING_ASSIGNMENT`.
- Updated `src/swagger/auth.swagger.js` and unit/integration test suites (`15/15` suites, `188/188` tests passing).
- Note: Synchronized schema using `npx prisma db push && npx prisma generate` (consistent with `docs/stack.md` and `tests/integration/global-setup.js`) rather than `npx prisma migrate dev`.

## 2026-10-29 — Refactoring (Swagger Decoupling & Prettier Configuration)
- Decoupled OpenAPI / Swagger JSDoc documentation from Express route files into dedicated files in `src/swagger/` (`auth.swagger.js`, `health.swagger.js`) and updated `src/config/swagger.js`.
- Configured Prettier with `.prettierrc` and `.prettierignore` in the project root, and added npm scripts `"format"` and `"format:check"`.
- Cleaned Express route files (`src/routes/auth.routes.js`, `src/routes/health.routes.js`) to focus purely on routing, middlewares, and controller delegation.

## 2026-10-26 — Refactoring (Joi Validation & Strict Super Admin Env)
- Migrated schema validation from `zod` to `joi` across request body validation and environment variable parsing.
- Enforced strict password complexity rules: passwords must be 6-100 characters and contain English letters, numbers, and special characters, while strictly disallowing Persian letters.
- Made all `SUPER_ADMIN` environment variables (`SUPER_ADMIN_INITIAL_USERNAME`, `SUPER_ADMIN_INITIAL_MOBILE`, `SUPER_ADMIN_INITIAL_EMAIL`, `SUPER_ADMIN_INITIAL_PASSWORD`) strictly required, terminating the server on startup if any is missing or empty.
- Updated all test suites, fixtures, and documentation with 100% test pass rate (183 passing tests).

## 2026-10-23 — Testing Suite (Unit & Integration Tests for Authentication)
- Configured Jest with native ES Modules support, custom setup/teardown, and dedicated MySQL test database synchronization.
- Implemented comprehensive Unit Tests covering validations (Zod schemas), utilities (bcrypt, JWT, unified response), services, controllers, and middlewares (auth, RBAC, validate, error handling) with 133 tests.
- Implemented end-to-end Integration Tests covering all 5 authentication endpoints (`register`, `login`, `reset-password`, `forgot-password`, `me`), unified envelope verification, RBAC, and error edge cases with 57 tests.
- Reached 190 passing tests with 100% test pass rate and high code coverage across core authentication modules.

## 2026-10-21 — F1 Authentication & Identity (JWT + RBAC)
- Implemented `users` MySQL table with unique indexes on `username` and `mobile`, roles (`USER`, `ADMIN`, `SUPER_ADMIN`), and auto-seeding for initial `SUPER_ADMIN`.
- Implemented authentication routes with Zod validation, bcrypt password hashing, and stateless JWT tokens:
  - `POST /api/v1/auth/register` (Username, Password, Mobile)
  - `POST /api/v1/auth/login` (Username OR Mobile, Password)
  - `POST /api/v1/auth/reset-password` (Protected: Current Password, New Password)
  - `POST /api/v1/auth/forgot-password` (Public: Username OR Mobile, New Password)
  - `GET /api/v1/auth/me` (Protected: Profile inspection)
- Created `authenticateToken` and `requireRole` middleware enforcing RBAC on the backend.
- Fully documented all auth routes with interactive Swagger UI schemas at `/api/docs`.

## 2026-10-18 — F0 Scaffolding & Core Architecture
- Initialized Node.js project using ES Modules with Express, `mysql2/promise` connection pool, CORS, and Zod environment parsing.
- Implemented standard Unified Response Envelope utility (`successResponse`, `errorResponse`) and global error/404 handling middleware.
- Configured OpenAPI 3.0 Swagger documentation at `/api/docs` and `/api/docs.json`.
- Implemented `GET /api/v1/health` endpoint returning system uptime and MySQL connectivity status.
- Configured nodemon watcher (`npm run dev`) and environment configuration (`.env.example`, `.env`).

## 2026-10-09 — Documentation Suite & Architecture Design
- Comprehensive system documentation defined for University Circular Management & Q&A System.
- Created `project.md`, `stack.md`, `rules.md`, `architecture.md`, `features.md`, and `current-task.md`.
- Stack aligned strictly to Node.js + Express with pure modern JavaScript (ES Modules, no TypeScript).
- Established non-negotiable rules: Unified API response envelope for all status codes, mandatory Swagger documentation, public circular browsing/download without login, role-based access control (`USER`, `ADMIN`, `SUPER_ADMIN`), and roadmap for future AI/RAG/MCP integration.
