# stack — Technologies and Tooling

Monolithic Node.js REST API with Express, modern JavaScript (ES Modules), Prisma ORM (MySQL), and Swagger.

## Core Technologies

| Tech | Role | Why |
|---|---|---|
| Node.js (v20+ LTS) | Runtime | Robust, fast, cross-platform JavaScript runtime with native watch mode and ES module support |
| JavaScript (ESM) | Programming Language | Modern JavaScript (`"type": "module"` in `package.json`), straightforward execution without compilation overhead |
| Express.js | Web Framework | Lightweight, mature, standard REST routing engine |
| Prisma ORM | Database ORM | Schema management, migrations, relations, and type-safe query generation for MySQL |
| MySQL | Relational Database | ACID transactions and relational integrity for circulars, categories, tickets, and accounts |
| Swagger (`swagger-ui-express`, `swagger-jsdoc` / OpenAPI 3.0) | API Documentation | Interactive documentation required for web & mobile frontend coordination |
| Multer | File Upload | Handling multipart/form-data for circular attachments (PDFs, docs) |
| JSON Web Tokens (`jsonwebtoken`) | Authentication | Stateless authentication for Web and Mobile clients |
| bcryptjs | Password Hashing | Secure one-way hashing for user and admin passwords |
| Joi | Schema Validation | Declarative runtime request body, query, param, and environment variable validation |
| Cors | Middleware | Cross-origin resource sharing configuration for web client |

## Layered Architecture Pattern

The codebase strictly follows the **Route → Controller → Service → Repository** pattern, backed by a centralized **Policy Layer** (`src/policies/`):
- **Routes (`src/routes/`)**: Map HTTP routes, attach middleware (`validateBody`, `authenticateToken`, `optionalAuth`, `requireRole`, `requirePermission`), and dispatch to controllers.
- **Controllers (`src/controllers/`)**: Parse HTTP requests (`req.body`, `req.user`, `req.params`), invoke services, and return standardized response envelopes.
- **Services (`src/services/`)**: Implement business logic, orchestration, validation rules, token generation, and error handling.
- **Policies (`src/policies/`)**: Centralize visibility and authorization rules (e.g. `access.policy.js` for `Category.isPublic`, `UserSubgroup` / `SubgroupCategoryAccess` scoping, and circular/download/ticket/RAG/MCP access checks) so services never duplicate access logic.
- **Repositories (`src/repositories/`)**: Abstract database persistence using Prisma Client (`prisma.*`).
- **Validations (`src/validations/`)**: Dedicated Joi schemas for request validation.

## Project Structure

```
├── docs/                     # Documentation & specification contracts
├── prisma/
│   └── schema.prisma         # Prisma schema definition for MySQL
├── src/
│   ├── config/               # Environment variables, Swagger config, Prisma client
│   │   ├── env.js
│   │   ├── prisma.js
│   │   └── swagger.js
│   ├── controllers/          # HTTP request handlers (class-based)
│   ├── services/             # Core business logic
│   ├── policies/             # Centralized visibility & authorization rules (access.policy.js)
│   ├── repositories/         # Database persistence layer (Prisma queries)
│   ├── validations/          # Joi validation schemas
│   ├── middlewares/          # Auth, RBAC, granular permissions, error handling, validation, multer
│   ├── routes/               # Clean Express route definitions
│   ├── swagger/              # Decoupled OpenAPI / Swagger JSDoc specifications
│   ├── utils/                # Response helpers, hash and token utilities
│   ├── app.js                # Express app setup and middleware registration
│   └── server.js             # Server entry point and database bootstrap
├── uploads/                  # Local storage directory for uploaded circular files
├── .prettierrc               # Prettier code formatting configuration
├── .prettierignore           # Prettier ignore file
├── package.json
├── .env.example
├── AGENTS.md
└── CLAUDE.md
```

## Development Commands

| Task | Command | Description |
|---|---|---|
| Install dependencies | `npm install` | Installs all required packages |
| Run dev server | `npm run dev` | Starts server with hot-reload via `nodemon` |
| Start production | `npm start` | Runs server directly via `node src/server.js` |
| Format code | `npm run format` | Formats all source and test files using Prettier |
| Check formatting | `npm run format:check` | Checks code formatting against Prettier config |
| Sync DB schema | `npx prisma db push` | Pushes Prisma schema changes to MySQL and generates client |
| Prisma Studio | `npx prisma studio` | Interactive web GUI to browse and edit database tables |
| Generate Prisma | `npx prisma generate` | Regenerates Prisma Client |
| Run all tests | `npm test` | Runs unit & integration test suites |
| Run unit tests | `npm run test:unit` | Runs isolated unit tests |
| Run integration tests | `npm run test:integration` | Runs full HTTP integration tests with test DB |
| Test coverage | `npm run test:coverage` | Generates test coverage report |
| Swagger documentation | Open `http://localhost:5000/api/docs` | Access live Swagger UI |

## Environment Variables

| Variable | Required | Description | Example / Default |
|---|---|---|---|
| `PORT` | Optional | Port for the backend server | `5000` |
| `NODE_ENV` | Optional | Runtime environment | `development` |
| `DATABASE_URL` | **Yes** | MySQL connection URL for Prisma | `mysql://root:root@localhost:3306/university_circular_db` |
| `JWT_SECRET` | **Yes** | Secret key for signing JWT tokens | `super-secret-jwt-key-min-32-chars` |
| `JWT_EXPIRES_IN` | Optional | JWT expiration duration | `7d` |
| `UPLOAD_DIR` | Optional | Path to circular storage folder | `./uploads/circulars` |
| `MAX_FILE_SIZE_MB` | Optional | Maximum allowed circular file size | `25` |
| `CORS_ORIGIN` | Optional | Allowed frontend origins (comma-separated) | `http://localhost:3000,http://localhost:8081` |
| `SUPER_ADMIN_INITIAL_USERNAME` | **Yes** | Seed username for first-time super admin | `superadmin` |
| `SUPER_ADMIN_INITIAL_MOBILE`   | **Yes** | Seed mobile for first-time super admin | `09120000000` |
| `SUPER_ADMIN_INITIAL_EMAIL`    | **Yes** | Seed email for first-time super admin | `superadmin@university.ac.ir` |
| `SUPER_ADMIN_INITIAL_PASSWORD` | **Yes** | Seed password for first-time super admin | `Admin@123456` |

> `.env` is strictly gitignored. All developers must maintain `.env.example` with current configuration variables.
