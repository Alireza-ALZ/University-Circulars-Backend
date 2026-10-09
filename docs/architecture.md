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
├── uploads/                  # Uploaded circular files (gitignored except .gitkeep)
├── src/
│   ├── config/
│   │   ├── env.js            # Validated environment configuration
│   │   ├── database.js       # Database connection & client setup
│   │   └── swagger.js        # Swagger JSDoc / OpenAPI setup
│   ├── controllers/          # HTTP controllers (request parsing, response dispatch)
│   │   ├── auth.controller.js
│   │   ├── circular.controller.js
│   │   ├── category.controller.js
│   │   ├── ticket.controller.js
│   │   └── admin.controller.js
│   ├── middlewares/
│   │   ├── auth.middleware.js       # JWT token verification
│   │   ├── rbac.middleware.js       # Role & permission enforcement
│   │   ├── validate.middleware.js   # Request validation middleware
│   │   ├── upload.middleware.js     # Multer file upload & security checks
│   │   └── error.middleware.js      # Global error catch & unified response
│   ├── models/                      # Database models / schemas
│   │   ├── user.model.js
│   │   ├── category.model.js
│   │   ├── circular.model.js
│   │   └── ticket.model.js
│   ├── services/                    # Business logic and database operations
│   │   ├── auth.service.js
│   │   ├── circular.service.js
│   │   ├── category.service.js
│   │   ├── ticket.service.js
│   │   └── admin.service.js
│   ├── utils/
│   │   ├── response.util.js         # Response builders (success, error)
│   │   └── file.util.js             # File naming, path sanitation, deletion
│   ├── routes/                      # Route definitions with Swagger JSDoc
│   │   ├── auth.routes.js
│   │   ├── circular.routes.js
│   │   ├── category.routes.js
│   │   ├── ticket.routes.js
│   │   ├── admin.routes.js
│   │   └── index.js                 # Master router mounting /api/v1
│   ├── app.js                       # Express application configuration
│   └── server.js                    # Server listener & bootstrap
├── package.json
├── .env.example
└── CLAUDE.md
```

---

## Data Model

```prisma
// Example Schema Representation

enum Role {
  USER          // Students, Professors, Staff, Visitors with accounts
  ADMIN         // Department managers, circular administrators
  SUPER_ADMIN   // Central site administrator
}

enum TicketStatus {
  PENDING       // Submitted, awaiting admin response
  ANSWERED      // Answered by admin
  CLOSED        // Resolved and archived
}

model User {
  id            Int          @id @default(autoincrement())
  email         String       @unique
  passwordHash  String
  fullName      String
  role          Role         @default(USER)
  permissions   String?      // JSON or comma-separated permissions for fine-grained ADMIN controls
  isActive      Boolean      @default(true)
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  createdCirculars Circular[] @relation("CircularCreator")
  tickets          Ticket[]   @relation("UserTickets")
  ticketReplies    TicketReply[]
}

model Category {
  id          Int        @id @default(autoincrement())
  name        String     @unique
  slug        String     @unique
  description String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  circulars   Circular[]
}

model Circular {
  id              Int       @id @default(autoincrement())
  title           String
  circularNumber  String    @unique // Official administrative reference code
  issueDate       DateTime  // Official circular issuance date
  categoryId      Int
  category        Category  @relation(fields: [categoryId], references: [id])
  summary         String    @db.Text
  description     String?   @db.LongText
  issuingAuthority String   // e.g. "معاونت آموزشی", "معاونت دانشجویی"
  isFeatured      Boolean   @default(false) // Selected/favorite for homepage banner
  
  // File metadata
  fileUrl         String
  fileName        String
  fileSize        Int       // in bytes
  mimeType        String
  
  createdById     Int
  createdBy       User      @relation("CircularCreator", fields: [createdById], references: [id])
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

Base URL: `/api/v1` --> Determines later

## Future AI & RAG / MCP Architecture

To prepare for future AI Q&A and MCP features without redesigning the core:
1. **Document Ingestion Pipeline:** When an admin uploads a PDF, text extraction can be triggered asynchronously to populate an indexed `extractedText` field.
2. **Vector Embeddings:** A vector database / extension (such as pgvector, Chroma, or Pinecone) can store chunked circular content embeddings.
3. **MCP Server Integration:** An MCP-compliant endpoint (`/mcp/...`) can expose circular search tools to Claude Code or external LLM agents.
