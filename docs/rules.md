# rules — Non-negotiable Engineering Rules

These rules apply to every backend change, pull request, and development session. If a rule must change, the docs are amended first.

## Process & Workflow Rules

1. **One task at a time.** Only work outlined in `docs/current-task.md` is in scope. New ideas or later requirements must be recorded in `docs/features.md`, not introduced prematurely into code.
2. **Plan before code.** Changes with architectural or schema impact require prior planning and specification.
3. **Docs move with code.** Every API change, data model update, or environment variable change must update `docs/architecture.md`, `docs/stack.md`, and Swagger definitions in the same commit.
4. **Bookkeeping on completion.** Finishing a feature requires: verification against the checklist → appending to `docs/done.md` → loading the next feature into `docs/current-task.md`.

---

## Architectural & API Rules

5. **Unified Response Envelope (Mandatory for ALL Status Codes):**
   Every single HTTP response from the backend (2xx, 4xx, 5xx) must strictly conform to the unified response contract:
   ```json
   {
     "success": true,        // boolean: true for 2xx, false for 4xx/5xx
     "statusCode": 200,      // integer: mirrors the HTTP status code
     "message": "Operation completed successfully", // human-readable summary
     "data": { ... },        // payload object/array, or null on error
     "error": null           // null on success; { code: string, details?: any } on error
   }
   ```
   No raw strings, bare arrays, or uncontrolled third-party exception dumps may be returned directly to the client.

6. **Swagger Documentation is Mandatory & Decoupled:**
   - Every single endpoint must be documented in Swagger (`/api/docs`).
   - Swagger JSDoc annotations are decoupled from Express route files and placed in dedicated files inside `src/swagger/` (e.g. `auth.swagger.js`, `health.swagger.js`).
   - Swagger must describe route paths, HTTP methods, required query parameters, request body schemas, authentication requirements, and sample response envelopes for both success and error cases.
   - An endpoint without Swagger coverage is considered incomplete.

7. **The Server is the Single Authority:**
   - Client-side validation is purely for user experience. The server must validate every payload, query, and parameter using schema validation (Joi).
   - Never trust input from the client (body, headers, or filenames).

8. **Public Access vs Protected Routes:**
   - **Public / Unauthenticated:** Browsing, searching, filtering, reading circular details, and downloading attached files must work without a token, restricted strictly to circulars in public categories (`Category.isPublic = true`, default `false`).
   - **Pending / Unassigned (`role: null`):** Newly registered users start with `role = null`. They may log in and call `GET /api/v1/auth/me` (so the frontend can display a pending-approval message), but must be blocked with `403` on protected circular, category-scoped, and Q&A/ticket endpoints until an admin assigns `USER` + subgroup(s).
   - **Protected / Authenticated:**
     - Assigned `USER` accounts can view/search/download circulars in categories assigned to their subgroup(s) (or all categories if any assigned subgroup has `canViewAllCategories = true`, plus public categories), and can submit Q&A tickets and view their personal ticket history.
     - `ADMIN` and `SUPER_ADMIN` can access all categories and circulars; administrative operations strictly require a valid JWT token, an authorized role, and (for `ADMIN`) non-revoked granular permissions.

9. **Role-Based Access Control (RBAC) & Dynamic Subgroups:**
   - Three base authority tiers stored as nullable `Role?` on `User`: `USER`, `ADMIN`, `SUPER_ADMIN` (newly registered users start with `role = null`).
   - **Dynamic User Subgroups (M:N):** `USER` accounts can be assigned to one or multiple dynamic subgroups (e.g., academic/research/financial/admin/all-purpose staff, department heads, students; supporting optional hierarchy). All subgroups operate at the `USER` authority level and govern category visibility.
   - **`ADMIN`:** Unless a specific permission is revoked by `SUPER_ADMIN` via `User.permissions`, `ADMIN` is permitted to manage circulars (Create, Edit, Delete), manage categories (including `isPublic`), mark circulars as favorite/pinned, answer user tickets, manage dynamic subgroups, configure subgroup-to-category visibility, and assign pending (`role: null`) users to `USER` + subgroup(s).
   - **`SUPER_ADMIN`:** Holds all `ADMIN` permissions plus exclusive authority to create/manage `ADMIN` accounts, promote/demote roles to/from `ADMIN`, and grant/revoke granular `ADMIN` permissions.
   - **Enforcement:** Role checks (`requireRole(...)`), granular admin permission checks (`requirePermission(...)`), and centralized visibility/access policies (`src/policies/`) must always be enforced on the server.

---

## Security & Data Rules

10. **Password Security:**
    - Passwords must be hashed using `bcrypt` (work factor ≥ 10). Plaintext passwords must never be logged, cached, or returned in any response.
    - Password complexity is strictly enforced: must be 6-100 characters, must contain English letters, numbers, and special characters, and cannot contain Persian letters.
    - Login errors must return generic messages ("Invalid credentials") to prevent user enumeration.

11. **File Upload & Storage Security:**
    - Circular attachments must be validated for allowed MIME types (e.g., `application/pdf`, `image/jpeg`, `image/png`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`).
    - File size limits must be strictly enforced (e.g., 25MB max).
    - File names must be generated using unique identifiers (UUIDs / timestamps) to prevent overwrites, special character bugs, and path traversal attacks (`../`).
    - Files must be served via controlled download endpoints or secure static routes.

12. **Clean, Idiomatic JavaScript & Layered Architecture:**
    - The backend follows a strict **Route → Controller → Service → Repository** pattern with a centralized **Policy** layer (`src/policies/`):
      - **Routes:** clean route definitions with attached middlewares and controller delegation (Swagger annotations are kept in `src/swagger/`).
      - **Controllers:** parse HTTP requests and return standard response envelopes. No direct DB queries or business logic.
      - **Services:** business logic, validations, hashing, token signing, and policy evaluation.
      - **Policies (`src/policies/`):** centralized category visibility, subgroup scoping, and resource authorization rules (reused across circulars, downloads, categories, tickets, and future RAG/MCP).
      - **Repositories:** pure database access using Prisma Client (`prisma.*`).
      - **Validations:** dedicated Joi schemas in `src/validations/`.
      - **Swagger:** dedicated OpenAPI definitions in `src/swagger/`.
    - Asynchronous operations must use `async`/`await` with proper `try/catch` or express async error wrappers. No unhandled promise rejections.

13. **Environment & Secrets:**
    - Secrets (`JWT_SECRET`, database credentials) live exclusively in `.env` (gitignored).
    - The application must fail to start immediately if required environment variables are absent.

14. **Time & Dates:**
    - All database timestamps and API date fields must be UTC ISO-8601 strings (`YYYY-MM-DDTHH:mm:ss.sssZ`).
    - Solar Hijri (Shamsi / Persian) conversion is a presentation-layer concern handled by the frontend.
