# current-task — The Single Active Task

**Task:** F2 — Categories Management  
**Status:** not started  
**Spec:** see `docs/features.md` → F2. Review `docs/stack.md`, `docs/rules.md`, and `docs/architecture.md` before implementation.

---

## Scope

- MySQL `categories` table creation (`id`, `name`, `slug`, `description`, `created_at`, `updated_at`).
- `src/models/category.model.js` with functions for:
  - Table initialization / auto-migration.
  - List categories (with circular count).
  - Find category by `id` and by `slug`.
  - Create category.
  - Update category.
  - Delete category (verifying no circulars are attached before deletion).
- `src/controllers/category.controller.js`:
  - `GET /api/v1/categories` (Public: list all categories).
  - `POST /api/v1/categories` (Protected: `ADMIN`, `SUPER_ADMIN` only).
  - `PUT /api/v1/categories/:id` (Protected: `ADMIN`, `SUPER_ADMIN` only).
  - `DELETE /api/v1/categories/:id` (Protected: `ADMIN`, `SUPER_ADMIN` only).
- Input validation using Zod.
- Full OpenAPI / Swagger documentation for all category routes.

---

## Out of Scope

- Circular CRUD & PDF file uploads (belongs to F3).
- Circular public browsing and searching (belongs to F4).
- Ticketing and Q&A (belongs to F5).

---

## Verification Checklist

- [ ] `categories` table auto-creates in MySQL with unique constraints on `name` and `slug`.
- [ ] `GET /api/v1/categories` returns 200 OK publicly without authentication.
- [ ] Non-admin user calling `POST /api/v1/categories` returns 403 Forbidden.
- [ ] Admin / Super Admin can create, edit, and delete categories.
- [ ] All routes are documented in Swagger UI (`/api/docs`).

---

## On Completion

1. Verify all checklist items.
2. Append entry to `docs/done.md`.
3. Load `F3 — Circulars Management & File Upload (Admin)` into this file.
