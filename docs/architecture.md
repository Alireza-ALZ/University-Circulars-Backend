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
│   Swagger UI (/docs)    │ ◄─────────────────────── │   - JWT Authentication & RBAC    │
└─────────────────────────┘                          │   - Request Validation           │
                                                     │   - Multer File Processing       │
                                                     └────────┬──────────────┬──────────┘
                                                              │              │
                                           Database Driver/ORM│              │ Local / S3 Storage
                                                              ▼              ▼
                                                     ┌──────────────┐ ┌─────────────────┐
                                                     │   Database   │ │ Circular Files  │
                                                     │(MySQL/MongoDB│ │ (PDFs / Docs)   │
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
│   ├── repositories/         # Database persistence layer using Prisma queries
│   ├── validations/          # Joi validation schemas
│   ├── middlewares/          # Auth, RBAC, error handling, validation, multer
│   ├── routes/               # Clean Express route definitions
│   ├── swagger/              # Decoupled OpenAPI / Swagger JSDoc specifications
│   ├── utils/                # Response helpers, hash & token utilities
│   ├── app.js                # Express app setup and middleware registration
│   └── server.js             # Server listener & database bootstrap
├── uploads/                  # Uploaded circular files (gitignored except .gitkeep)
├── .prettierrc               # Prettier code formatting configuration
├── .prettierignore           # Prettier ignore file
├── package.json
├── .env.example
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
  role         Role     @default(USER)
  permissions  Json?
  isActive     Boolean  @default(true) @map("is_active")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  createdCirculars Circular[]    @relation("CircularCreator")
  tickets          Ticket[]      @relation("UserTickets")
  ticketReplies    TicketReply[]

  @@map("users")
}

model Category {
  id          Int      @id @default(autoincrement())
  name        String   @unique @db.VarChar(100)
  slug        String   @unique @db.VarChar(100)
  description String?  @db.Text
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  circulars   Circular[]

  @@map("categories")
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
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  tickets         Ticket[]
}

model Ticket {
  id            Int          @id @default(autoincrement())
  userId        Int
  user          User         @relation("UserTickets", fields: [userId], references: [id])
  circularId    Int?         // Nullable: questions can be tied to a specific circular or general
  circular      Circular?    @relation(fields: [circularId], references: [id])
  subject       String
  questionText  String       @db.Text
  status        TicketStatus @default(PENDING)
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  replies       TicketReply[]
}

model TicketReply {
  id          Int      @id @default(autoincrement())
  ticketId    Int
  ticket      Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  userId      Int      // Author of the reply (Admin or User)
  user        User     @relation(fields: [userId], references: [id])
  replyText   String   @db.Text
  isOfficial  Boolean  @default(false) // True if provided by an ADMIN / authority
  createdAt   DateTime @default(now())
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
| `POST` | `/auth/register` | Public | `{ username, mobile, email, firstName, lastName, password }` | Register new user account (`USER` role, Persian names required) |
| `POST` | `/auth/login` | Public | `{ identifier, password }` | Authenticate with username OR mobile + password; returns JWT & user profile |
| `POST` | `/auth/reset-password` | Authenticated | `{ currentPassword, newPassword }` | Change password for current logged-in user |
| `POST` | `/auth/forgot-password` | Public | `{ identifier, newPassword }` | Reset forgotten password via username OR mobile |
| `GET` | `/auth/me` | Authenticated | — | Get profile of currently authenticated user |

---

### Session & Authorization Strategy

1. **State Management: JWT via `Authorization: Bearer <token>`**
   - The API is stateless; no server session storage is required.
   - Designed to seamlessly support both **Next.js Web** and **React Native Mobile**.
   - JWT tokens are signed using `JWT_SECRET` and expire per `JWT_EXPIRES_IN` (e.g. 7 days).
   - Payload contains: `{ id, username, mobile, role }`.

2. **Authorization Enforcement (Backend vs Frontend):**
   - **Backend:** The single and absolute authority. All private endpoints and role restrictions (`requireRole(['ADMIN', 'SUPER_ADMIN'])`) are enforced by Express middleware. Requests with missing, invalid, or unauthorized tokens receive standardized `401 Unauthorized` or `403 Forbidden` JSON envelopes.
   - **Frontend:** Reflects authorization purely for User Experience (conditional rendering, hiding buttons, navigation guards, redirecting to `/login`).

---

## Future AI & RAG / MCP Architecture

To prepare for future AI Q&A and MCP features without redesigning the core:
1. **Document Ingestion Pipeline:** When an admin uploads a PDF, text extraction can be triggered asynchronously to populate an indexed `extractedText` field.
2. **Vector Embeddings:** A vector database / extension (such as pgvector, Chroma, or Pinecone) can store chunked circular content embeddings.
3. **MCP Server Integration:** An MCP-compliant endpoint (`/mcp/...`) can expose circular search tools to Claude Code or external LLM agents.
