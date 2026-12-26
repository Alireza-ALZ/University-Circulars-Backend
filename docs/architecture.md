# architecture — System Design, Data Model & API Contract

## System Overview

```
┌─────────────────────────┐          REST / JSON
│   Next.js Web Frontend  │ ───────────────────────────────┐
└─────────────────────────┘                                │
                                                           ▼
┌─────────────────────────┐          REST / JSON     ┌──────────────────────────────────┐
│ React Native Mobile App │ ───────────────────────► │   University Circular Backend    │
└─────────────────────────┘                          │   (Node.js + Express + JS)       │
                                                     │                                  │
┌─────────────────────────┐   OpenAPI / Swagger Spec │   - Unified Response Envelope    │
│   Swagger UI (/docs)    │ ◄─────────────────────── │   - JWT Auth, RBAC & Permissions │
└─────────────────────────┘                          │   - Policy Layer (src/policies)  │
                                                     │   - Request Validation (Joi)     │
                                                     │   - Multer File Processing       │
                                                     └────────┬──────────────┬──────────┘
                                                              │              │
                                           Database Driver/ORM│              │ Local / S3 Storage
                                                              ▼              ▼
                                                     ┌──────────────┐ ┌─────────────────┐
                                                     │   Database   │ │ Circular Files  │
                                                     │(MySQL/Prisma)│ │ (PDFs / Docs)   │
                                                     └──────────────┘ └─────────────────┘
                                                              │
                                                     (Future Phase)
                                                              ▼
                                                     ┌──────────────────────────────────┐
                                                     │   AI RAG Engine & MCP Server     │
                                                     │   (Embeddings & Vector Store)    │
                                                     └──────────────────────────────────┘
```

The system is a unified monolithic REST API designed to serve both the Next.js web application and the React Native mobile client through identical endpoints.

---

## Folder Layout

```
├── docs/                     # Specifications and architectural contracts
│   ├── architecture.md
│   ├── current-task.md
│   ├── done.md
│   ├── features.md
│   ├── project.md
│   ├── rules.md
│   └── stack.md
├── prisma/
│   └── schema.prisma         # Prisma schema definition for MySQL
├── uploads/                  # Uploaded circular files (gitignored except .gitkeep)
├── tests/                    # Unit and integration test suites
│   ├── helpers/              # Test fixtures, mock builders, DB cleanup, auth helpers
│   ├── unit/                 # Unit tests (validations, utils, services, controllers, middlewares)
│   └── integration/          # HTTP integration tests against isolated test database
├── src/
│   ├── config/
│   │   ├── env.js            # Validated environment configuration
│   │   ├── prisma.js         # PrismaClient singleton & connectivity check
│   │   └── swagger.js        # Swagger JSDoc / OpenAPI setup
│   ├── controllers/          # HTTP controllers (request parsing, response dispatch, class-based)
│   ├── services/             # Core business logic and service orchestration
│   ├── policies/             # Centralized visibility & authorization rules (access.policy.js)
│   ├── repositories/         # Database persistence layer using Prisma queries
│   ├── validations/          # Joi validation schemas
│   ├── middlewares/          # Auth, RBAC, granular permissions, error handling, validation, multer
│   ├── routes/               # Clean Express route definitions
│   ├── swagger/              # Decoupled OpenAPI / Swagger JSDoc specifications
│   ├── utils/                # Response helpers, hash & token utilities
│   ├── app.js                # Express app setup and middleware registration
│   └── server.js             # Server listener & database bootstrap
├── .prettierrc               # Prettier code formatting configuration
├── .prettierignore           # Prettier ignore file
├── package.json
├── .env.example
├── AGENTS.md
└── CLAUDE.md
```

---

## Data Model (Prisma / MySQL)

Defined in `prisma/schema.prisma`:

```prisma
enum Role {
  USER
  ADMIN
  SUPER_ADMIN
}

enum TicketStatus {
  PENDING
  ANSWERED
  CLOSED
}

model User {
  id           Int      @id @default(autoincrement())
  username     String   @unique @db.VarChar(50)
  mobile       String   @unique @db.VarChar(20)
  email        String   @unique @db.VarChar(100)
  firstName    String   @map("first_name") @db.VarChar(50)
  lastName     String   @map("last_name") @db.VarChar(50)
  passwordHash String   @map("password_hash") @db.VarChar(255)
  role         Role?
  permissions  Json?
  isActive     Boolean  @default(true) @map("is_active")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  subgroupAssignments UserSubgroupAssignment[]
  createdCirculars    Circular[]               @relation("CircularCreator")
  tickets             Ticket[]                 @relation("UserTickets")
  ticketReplies       TicketReply[]

  @@map("users")
}

model UserSubgroup {
  id                   Int      @id @default(autoincrement())
  name                 String   @unique @db.VarChar(100)
  slug                 String   @unique @db.VarChar(100)
  description          String?  @db.Text
  parentId             Int?     @map("parent_id")
  parent               UserSubgroup?  @relation("SubgroupHierarchy", fields: [parentId], references: [id], onDelete: SetNull)
  children             UserSubgroup[] @relation("SubgroupHierarchy")
  canViewAllCategories Boolean  @default(false) @map("can_view_all_categories")
  isActive             Boolean  @default(true) @map("is_active")
  createdAt            DateTime @default(now()) @map("created_at")
  updatedAt            DateTime @updatedAt @map("updated_at")

  userAssignments UserSubgroupAssignment[]
  categoryAccess  SubgroupCategoryAccess[]

  @@map("user_subgroups")
}

model UserSubgroupAssignment {
  userId     Int          @map("user_id")
  user       User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  subgroupId Int          @map("subgroup_id")
  subgroup   UserSubgroup @relation(fields: [subgroupId], references: [id], onDelete: Cascade)
  assignedAt DateTime     @default(now()) @map("assigned_at")

  @@id([userId, subgroupId])
  @@map("user_subgroup_assignments")
}

model Category {
  id          Int      @id @default(autoincrement())
  name        String   @unique @db.VarChar(100)
  slug        String   @unique @db.VarChar(100)
  description String?  @db.Text
  isPublic    Boolean  @default(false) @map("is_public")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  circulars      Circular[]
  subgroupAccess SubgroupCategoryAccess[]

  @@map("categories")
}

model SubgroupCategoryAccess {
  subgroupId Int          @map("subgroup_id")
  subgroup   UserSubgroup @relation(fields: [subgroupId], references: [id], onDelete: Cascade)
  categoryId Int          @map("category_id")
  category   Category     @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  createdAt  DateTime     @default(now()) @map("created_at")

  @@id([subgroupId, categoryId])
  @@map("subgroup_category_access")
}

model Circular {
  id               Int      @id @default(autoincrement())
  title            String   @db.VarChar(255)
  circularNumber   String   @unique @map("circular_number") @db.VarChar(100)
  issueDate        DateTime @map("issue_date")
  categoryId       Int      @map("category_id")
  category         Category @relation(fields: [categoryId], references: [id])
  summary          String   @db.Text
  description      String?  @db.LongText
  issuingAuthority String   @map("issuing_authority") @db.VarChar(150)
  isFeatured       Boolean  @default(false) @map("is_featured")

  fileUrl          String   @map("file_url") @db.VarChar(500)
  fileName         String   @map("file_name") @db.VarChar(255)
  fileSize         Int      @map("file_size")
  mimeType         String   @map("mime_type") @db.VarChar(100)

  createdById      Int      @map("created_by_id")
  createdBy        User     @relation("CircularCreator", fields: [createdById], references: [id])
  createdAt        DateTime @default(now()) @map("created_at")
  updatedAt        DateTime @updatedAt @map("updated_at")

  tickets          Ticket[]

  @@map("circulars")
}

model Ticket {
  id           Int          @id @default(autoincrement())
  userId       Int          @map("user_id")
  user         User         @relation("UserTickets", fields: [userId], references: [id])
  circularId   Int?         @map("circular_id")
  circular     Circular?    @relation(fields: [circularId], references: [id])
  subject      String       @db.VarChar(255)
  questionText String       @map("question_text") @db.Text
  status       TicketStatus @default(PENDING)
  createdAt    DateTime     @default(now()) @map("created_at")
  updatedAt    DateTime     @updatedAt @map("updated_at")

  replies      TicketReply[]

  @@map("tickets")
}

model TicketReply {
  id         Int      @id @default(autoincrement())
  ticketId   Int      @map("ticket_id")
  ticket     Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  userId     Int      @map("user_id")
  user       User     @relation(fields: [userId], references: [id])
  replyText  String   @map("reply_text") @db.Text
  isOfficial Boolean  @default(false) @map("is_official")
  createdAt  DateTime @default(now()) @map("created_at")

  @@map("ticket_replies")
}
```

---

## Unified API Response Contract

Every response sent by the API must use the same JSON wrapper.

### Response Envelope Specification (JavaScript / JSDoc)

```javascript
/**
 * @typedef {Object} ApiError
 * @property {string} code - Machine-readable error code (e.g. "VALIDATION_ERROR", "UNAUTHORIZED")
 * @property {any} [details] - Detailed error info, validation field messages, or null
 */

/**
 * @typedef {Object} ApiResponse
 * @property {boolean} success - true for 2xx status codes, false for 4xx/5xx
 * @property {number} statusCode - Mirrors HTTP status code (e.g., 200, 201, 400, 401, 403, 404, 500)
 * @property {string} message - Human-readable summary in Persian or English
 * @property {any|null} data - Payload object, list, or null on error
 * @property {ApiError|null} error - Error metadata or null on success
 */
```

### JSON Response Examples

#### 1. Success Response (200 OK)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "اطلاعات با موفقیت دریافت شد",
  "data": {
    "circulars": [
      {
        "id": 1,
        "title": "تقویم آموزشی نیم‌سال دوم",
        "circularNumber": "1403/102/EDU",
        "issueDate": "2024-09-15T00:00:00.000Z",
        "category": "آموزشی",
        "isFeatured": true
      }
    ],
    "pagination": {
      "total": 45,
      "page": 1,
      "limit": 10,
      "totalPages": 5
    }
  },
  "error": null
}
```

#### 2. Validation Error (400 Bad Request)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "اطلاعات ورودی نامعتبر است",
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "circularNumber", "message": "شماره بخشنامه الزامی است" },
      { "field": "file", "message": "فرمت فایل باید PDF باشد" }
    ]
  }
}
```

#### 3. Unauthorized Error (401 Unauthorized)
```json
{
  "success": false,
  "statusCode": 401,
  "message": "لطفاً ابتدا وارد حساب کاربری خود شوید",
  "data": null,
  "error": {
    "code": "UNAUTHORIZED",
    "details": null
  }
}
```

---

## API Endpoints & Access Control

Base URL: `/api/v1`

### Authentication (`/api/v1/auth`)

| Method | Endpoint | Access | Body Payload | Description |
|---|---|---|---|---|
| `POST` | `/auth/register` | Public | `{ username, mobile, email, firstName, lastName, password }` | Register new account with `role: null` and empty `subgroups: []`; returns JWT & profile |
| `POST` | `/auth/login` | Public | `{ identifier, password }` | Authenticate via username OR mobile + password (works for `role: null`); returns JWT & profile (`role`, `subgroups`, `permissions`) |
| `POST` | `/auth/reset-password` | Authenticated (incl. `role: null`) | `{ currentPassword, newPassword }` | Change password for current logged-in user |
| `POST` | `/auth/forgot-password` | Public | `{ identifier, newPassword }` | Reset forgotten password via username OR mobile |
| `GET` | `/auth/me` | Authenticated (incl. `role: null`) | — | Get profile of current user including `role` (`null` or role), `subgroups`, and `permissions` |

### Categories (`/api/v1/categories`)

| Method | Endpoint | Access | Body / Query | Description |
|---|---|---|---|---|
| `GET` | `/categories` | Public / Optional Auth | — | Guests & `role: null` see `isPublic: true` categories; `USER` sees `isPublic: true` + subgroup-authorized categories (or all if `canViewAllCategories`); `ADMIN`/`SUPER_ADMIN` see all |
| `POST` | `/categories` | `ADMIN` (`CAN_MANAGE_CATEGORIES`) / `SUPER_ADMIN` | `{ name, slug, description?, isPublic? }` | Create a circular category |
| `PUT` | `/categories/:id` | `ADMIN` (`CAN_MANAGE_CATEGORIES`) / `SUPER_ADMIN` | `{ name?, slug?, description?, isPublic? }` | Update category metadata or public visibility (`isPublic`) |
| `DELETE` | `/categories/:id` | `ADMIN` (`CAN_MANAGE_CATEGORIES`) / `SUPER_ADMIN` | — | Delete category (rejected if circulars are attached) |

### Subgroups & Subgroup-Category Access (`/api/v1/subgroups`)

| Method | Endpoint | Access | Body / Query | Description |
|---|---|---|---|---|
| `GET` | `/subgroups` | `ADMIN` (`CAN_MANAGE_SUBGROUPS`) / `SUPER_ADMIN` | `?isActive=&parentId=&q=` | List dynamic subgroups with hierarchy and category access metadata |
| `GET` | `/subgroups/:id` | `ADMIN` (`CAN_MANAGE_SUBGROUPS`) / `SUPER_ADMIN` | — | Get subgroup details, parent/children, and allowed categories |
| `POST` | `/subgroups` | `ADMIN` (`CAN_MANAGE_SUBGROUPS`) / `SUPER_ADMIN` | `{ name, slug, description?, parentId?, canViewAllCategories?, isActive? }` | Create a dynamic subgroup (e.g. `student`, `professor`, `staff -> educational`) |
| `PUT` | `/subgroups/:id` | `ADMIN` (`CAN_MANAGE_SUBGROUPS`) / `SUPER_ADMIN` | `{ name?, slug?, description?, parentId?, canViewAllCategories?, isActive? }` | Update subgroup attributes, hierarchy parent, or unrestricted flag |
| `DELETE` | `/subgroups/:id` | `ADMIN` (`CAN_MANAGE_SUBGROUPS`) / `SUPER_ADMIN` | — | Delete subgroup (cascades join assignments) |
| `PUT` | `/subgroups/:id/categories` | `ADMIN` (`CAN_MANAGE_SUBGROUPS`) / `SUPER_ADMIN` | `{ categoryIds: number[] }` | Replace allowed categories (`SubgroupCategoryAccess`) for a subgroup |

### User Role & Subgroup Assignment (`/api/v1/users`)

| Method | Endpoint | Access | Body / Query | Description |
|---|---|---|---|---|
| `GET` | `/users` | `ADMIN` (`CAN_ASSIGN_USER_ROLES`) / `SUPER_ADMIN` | `?status=pending\|assigned&role=&subgroupId=&q=` | List users (filterable for pending accounts where `role IS NULL`) |
| `GET` | `/users/:id` | `ADMIN` (`CAN_ASSIGN_USER_ROLES`) / `SUPER_ADMIN` | — | Get user details, current `role`, and assigned `subgroups` |
| `PATCH` | `/users/:id/assignment` | `ADMIN` (`CAN_ASSIGN_USER_ROLES`) / `SUPER_ADMIN` | `{ role: "USER", subgroupIds: number[] }` | Assign `USER` role to pending/normal account and set M:N `UserSubgroupAssignment` entries |
| `PATCH` | `/users/:id/status` | `ADMIN` (`CAN_ASSIGN_USER_ROLES`) / `SUPER_ADMIN` | `{ isActive: boolean }` | Activate or deactivate normal/pending user accounts |

### Super Admin Governance (`/api/v1/admin/users`)

| Method | Endpoint | Access | Body / Query | Description |
|---|---|---|---|---|
| `GET` | `/admin/users` | `SUPER_ADMIN` | `?role=&isActive=&q=` | List all accounts across all roles (`null`, `USER`, `ADMIN`, `SUPER_ADMIN`) |
| `POST` | `/admin/users` | `SUPER_ADMIN` | `{ username, mobile, email, firstName, lastName, password, permissions? }` | Provision a new `ADMIN` account with granular permissions |
| `PATCH` | `/admin/users/:id/role` | `SUPER_ADMIN` | `{ role: "USER" \| "ADMIN" \| "SUPER_ADMIN" \| null }` | Promote, demote, or clear any account's base role |
| `PATCH` | `/admin/users/:id/permissions` | `SUPER_ADMIN` | `{ permissions: { ... } }` | Grant or revoke granular `ADMIN` permissions (e.g. `CAN_MANAGE_SUBGROUPS`, `CAN_ASSIGN_USER_ROLES`, `CAN_MANAGE_CATEGORIES`, `CAN_MANAGE_CIRCULARS`, `CAN_DELETE_CIRCULARS`, `CAN_REPLY_TICKETS`) |
| `PATCH` | `/admin/users/:id/status` | `SUPER_ADMIN` | `{ isActive: boolean }` | Activate or deactivate any account |

---

### Session & Authorization Strategy

1. **State Management: JWT via `Authorization: Bearer <token>`**
   - The API is stateless; no server session storage is required.
   - Designed to seamlessly support both **Next.js Web** and **React Native Mobile**.
   - JWT tokens are signed using `JWT_SECRET` and expire per `JWT_EXPIRES_IN` (e.g. 7 days).
   - Token claims include `{ id, username, mobile, role }` (where `role` may be `null` for newly registered pending accounts).
   - On authenticated requests, `authenticateToken` loads the live user record (`role`, `permissions`, `isActive`, and active `subgroups`) from MySQL via `userRepository` so role assignments, subgroup updates, and revoked permissions take effect immediately.

2. **Pending Role Lifecycle & Middleware Enforcement (`requireRole` & `requirePermission`):**
   - **Registration & Pending State:** `POST /auth/register` always creates accounts with `role: null` and `subgroups: []`. Pending users can call `POST /auth/login`, `GET /auth/me`, and `POST /auth/reset-password` (returning `role: null`, `subgroups: []`, `permissions: null` so clients can display a pending-approval state).
   - **Role Gate (`requireRole(...)`):** Every protected endpoint requires an assigned role (`role !== null`). Unassigned users (`role === null`) calling any `requireRole`-protected route are rejected with `403 Forbidden` (`error.code = "ROLE_PENDING_ASSIGNMENT"`).
   - **Granular Admin Permissions (`requirePermission(...)`):** `SUPER_ADMIN` implicitly passes all permission checks. `ADMIN` accounts are further checked against their `permissions` JSON flags (controlled exclusively by `SUPER_ADMIN`), returning `403 Forbidden` (`error.code = "INSUFFICIENT_PERMISSION"`) if a capability has been revoked.
   - **Frontend vs Backend:** The backend is the single authority; frontend apps use `role`, `subgroups`, and `permissions` solely for UI conditional rendering and navigation guards.

3. **Centralized Visibility Policy Layer (`src/policies/access.policy.js`):**
   - All resource visibility and access checks live in `src/policies/` so services do not duplicate authorization logic across features (circulars, file downloads, categories, Q&A tickets, and future RAG/MCP tools):
     - **Guest / Unauthenticated (or `role: null` on public routes):** Can only view/search/download categories where `isPublic = true` and circulars inside those public categories.
     - **Assigned `USER`:** Can view/search/download categories where `isPublic = true`, OR categories explicitly mapped to any of their active assigned `UserSubgroup` records via `SubgroupCategoryAccess`, OR all categories if any active assigned subgroup has `canViewAllCategories = true`. Ticket creation/viewing against a `circularId` enforces the same circular visibility policy.
     - **`ADMIN` / `SUPER_ADMIN`:** Full read visibility across all categories and circulars regardless of `isPublic` or subgroup mappings.

---

## Future AI & RAG / MCP Architecture

To prepare for future AI Q&A and MCP features without redesigning the core:
1. **Document Ingestion Pipeline:** When an admin uploads a PDF, text extraction can be triggered asynchronously to populate an indexed `extractedText` field.
2. **Vector Embeddings:** A vector database / extension (such as pgvector, Chroma, or Pinecone) can store chunked circular content embeddings.
3. **MCP Server Integration & Policy Enforcement:** An MCP-compliant endpoint (`/mcp/...`) and RAG retrieval endpoints will reuse `src/policies/access.policy.js` to filter indexed circular chunks by category visibility (`isPublic` / user `subgroups`) before generating answers or exposing documents to LLM agents.
