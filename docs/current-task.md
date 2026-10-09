# current-task — The Single Active Task

**Task:** F0 — Scaffolding & Core Architecture  
**Status:** not started  
**Spec:** see `docs/features.md` → F0. Review `docs/stack.md`, `docs/rules.md`, and `docs/architecture.md` before implementation.

---

## Scope

- Node.js + JavaScript (ES Modules) Express backend skeleton (`package.json`, `"type": "module"`).
- Environment variable configuration (`.env.example`, `.env`, validation).
- Database setup and connectivity (MySQL or MongoDB).
- Global Unified Response Envelope utility (`apiResponse`) for consistent HTTP responses.
- Global error handling middleware (catches operational and unhandled errors, maps them to standard JSON envelope).
- Swagger / OpenAPI 3.0 configuration (`/api/docs` and `/api/docs.json`).
- Health check route: `GET /api/v1/health` verifying server uptime and database connectivity.
- Setup directory structure (`src/controllers`, `src/routes`, `src/middlewares`, `src/services`, `src/models`, `src/utils`, `uploads/`).

---

## Out of Scope

- User authentication logic, signup, login (belongs to F1).
- Category and Circular CRUD routes (belongs to F2, F3).
- Ticket submission logic (belongs to F5).
- Frontend coordination beyond Swagger contract definition.

---

## Verification Checklist

- [ ] `npm run dev` starts the Express server without errors.
- [ ] `curl http://localhost:5000/api/v1/health` returns `200` with the unified response envelope (`{"success": true, "statusCode": 200, ...}`).
- [ ] Database connection verifies successfully upon server boot.
- [ ] Accessing `http://localhost:5000/api/docs` renders the interactive Swagger UI.
- [ ] Intentional unhandled error or 404 route returns the unified error envelope (`{"success": false, "statusCode": 404, ...}`).
- [ ] Server runs cleanly with zero syntax or runtime errors.

---

## On Completion

1. Verify all checklist items.
2. Append entry to `docs/done.md`.
3. Load `F1 — Authentication & Identity (JWT + RBAC)` into this file.
4. Commit changes with a descriptive message.
