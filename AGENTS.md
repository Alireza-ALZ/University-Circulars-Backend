# University Circular Management & Q&A System — Backend

Backend REST API for managing university official circulars (بخشنامه‌ها), document attachments, and user Q&A/ticketing with full Swagger documentation and role-based administration.

## Development Workflow

This repository follows a strict **Documentation-Driven Development** process:

1. **Active Task Source of Truth:**
   Always inspect `docs/current-task.md` before starting any work. Only the task specified in `current-task.md` is in scope.
2. **Reviewing Rules:**
   Adhere to all engineering and architectural constraints in `docs/rules.md`.
3. **Docs Move with Code:**
   If an API signature, database schema, or configuration variable changes, update `docs/architecture.md` and `docs/stack.md` in the exact same commit.
4. **Task Completion Checklist:**
   Upon finishing the active task:
   - Run verification checks and test endpoints.
   - Append completion summary to `docs/done.md`.
   - Update `docs/current-task.md` with the next task from `docs/features.md`.

---

## Critical Project Constraints

- **Scope:** Backend development only (Node.js + Express using JavaScript, no TypeScript). The frontend is built separately; API contracts must be rigorously documented in Swagger (`/api/docs`) to ensure smooth collaboration.
- **Unified Response Envelope:** Every single API response (success or failure, 2xx, 4xx, 5xx) must follow the exact unified structure:
  ```json
  {
    "success": boolean,
    "statusCode": number,
    "message": string,
    "data": any | null,
    "error": any | null
  }
  ```
- **Swagger Documentation:** Every route must be documented in Swagger OpenAPI 3.0 (`swagger-ui-express`). No endpoint is complete without Swagger metadata.
- **Public vs Protected Access:**
  - Visitors (unauthenticated) can search, filter, view details, and download circular documents.
  - Submitting questions, creating tickets, and viewing personal ticket history requires authentication.
- **Role-Based Access Control (RBAC):**
  - `USER`: Students, professors, and university staff.
  - `ADMIN`: Manage circulars (CRUD), upload PDFs, manage categories, mark circulars as featured/favorite, and reply to user tickets.
  - `SUPER_ADMIN`: All Admin permissions plus admin account creation and permission management.
- **Later Roadmap (Phase 2):**
  - AI-driven circular Q&A.
  - Retrieval-Augmented Generation (RAG) and Model Context Protocol (MCP) tool integration.

---

## Essential Commands

| Task | Command |
|---|---|
| Run dev server | `npm run dev` |
| Start production | `npm start` |
| Run all tests | `npm test` |
| Run unit tests | `npm run test:unit` |
| Run integration tests | `npm run test:integration` |
| Test coverage | `npm run test:coverage` |
| Swagger documentation | Visit `http://localhost:5000/api/docs` |

---

## Documentation Index

- `docs/project.md` — Project definition, goals, user roles, user stories, and acceptance criteria.
- `docs/stack.md` — Technology choices, dependencies, folder structure, commands, and environment variables.
- `docs/rules.md` — Non-negotiable engineering rules, security guidelines, and coding standards.
- `docs/architecture.md` — System architecture, database schema, unified response contract, and API endpoints.
- `docs/features.md` — Vertical feature slices in strict implementation order.
- `docs/current-task.md` — The single active task currently being implemented.
- `docs/done.md` — Append-only log of finished tasks.
