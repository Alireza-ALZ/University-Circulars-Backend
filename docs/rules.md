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
   - Public / Unauthenticated: Browsing, searching, filtering, reading circular details, and downloading attached files must work without a token.
   - Protected / Authenticated: Submitting Q&A tickets, viewing personal ticket history, and all admin operations strictly require a valid JWT token.

9. **Role-Based Access Control (RBAC):**
   - Three distinct authority tiers: `USER`, `ADMIN`, `SUPER_ADMIN`.
   - `ADMIN` is permitted to manage circulars (Create, Edit, Delete), manage categories, mark circulars as favorite/pinned, and answer user tickets.
   - `SUPER_ADMIN` holds all `ADMIN` permissions plus exclusive rights to manage admin accounts and configure admin permissions.
   - Role checks must always be enforced at the middleware layer (`requireRole(['ADMIN', 'SUPER_ADMIN'])`).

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
    - The backend follows a strict **Route → Controller → Service → Repository** pattern:
      - **Routes:** clean route definitions with attached middlewares and controller delegation (Swagger annotations are kept in `src/swagger/`).
      - **Controllers:** parse HTTP requests and return standard response envelopes. No direct DB queries or business logic.
      - **Services:** business logic, validations, hashing, token signing.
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
