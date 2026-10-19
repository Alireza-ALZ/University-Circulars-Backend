# stack — Technologies and Tooling

Monolithic Node.js REST API with Express, modern JavaScript (ES Modules), and Swagger. No TypeScript.

## Core Technologies

| Tech | Role | Why |
|---|---|---|
| Node.js (v20+ LTS) | Runtime | Robust, fast, cross-platform JavaScript runtime with native watch mode and ES module support |
| JavaScript (ESM) | Programming Language | Modern JavaScript (`"type": "module"` in `package.json`), straightforward execution without compilation overhead |
| Express.js | Web Framework | Lightweight, mature, standard REST routing engine |
| Database & ORM | Database Layer | MySQL or MongoDB (relational or document storage for circulars, categories, tickets, and accounts) |
| Swagger (`swagger-ui-express`, `swagger-jsdoc` / OpenAPI 3.0) | API Documentation | Interactive documentation required for web & mobile frontend coordination |
| Multer | File Upload | Handling multipart/form-data for circular attachments (PDFs, docs) |
| JSON Web Tokens (`jsonwebtoken`) | Authentication | Stateless authentication for Web and Mobile clients |
| bcryptjs | Password Hashing | Secure one-way hashing for user and admin passwords |
| Joi / Zod | Schema Validation | Runtime request body, query, and param validation |
| Cors | Middleware | Cross-origin resource sharing configuration for web client |

## Project Structure

```
├── docs/                     # Documentation & specification contracts
├── src/
│   ├── config/               # Environment variables, Swagger config, constants
│   ├── controllers/          # Request handling and HTTP response mapping
│   ├── middlewares/          # Auth, RBAC, error handler, validation, multer
│   ├── models/               # Database models / schemas
│   ├── routes/               # Express route definitions with Swagger annotations
│   ├── services/             # Core business logic and database queries
│   ├── utils/                # Response helpers, logger, file storage utilities
│   ├── app.js                # Express app setup and middleware registration
│   └── server.js             # Server entry point and port listener
├── uploads/                  # Local storage directory for uploaded circular files
├── package.json
├── .env.example
└── CLAUDE.md
```

## Development Commands

| Task | Command | Description |
|---|---|---|
| Install dependencies | `npm install` | Installs all required packages |
| Run dev server | `npm run dev` | Starts server with hot-reload (`node --watch src/server.js` or `nodemon`) |
| Start production | `npm start` | Runs server directly via `node src/server.js` |
| Lint / Syntax check | `npm run lint` | Checks code formatting and syntax |
| Swagger documentation | Open `http://localhost:5000/api/docs` | Access live Swagger UI |

## Environment Variables

| Variable | Required | Description | Example / Default |
|---|---|---|---|
| `PORT` | Optional | Port for the backend server | `5000` |
| `NODE_ENV` | Optional | Runtime environment | `development` |
| `DATABASE_URL` | **Yes** | Connection string for database | `mysql://user:pass@localhost:3306/circular_db` or `mongodb://localhost:27017/circular_db` |
| `JWT_SECRET` | **Yes** | Secret key for signing JWT tokens | `super-secret-jwt-key-min-32-chars` |
| `JWT_EXPIRES_IN` | Optional | JWT expiration duration | `7d` |
| `UPLOAD_DIR` | Optional | Path to circular storage folder | `./uploads/circulars` |
| `MAX_FILE_SIZE_MB` | Optional | Maximum allowed circular file size | `25` |
| `CORS_ORIGIN` | Optional | Allowed frontend origins (comma-separated) | `http://localhost:3000,http://localhost:8081` |
| `SUPER_ADMIN_INITIAL_USERNAME` | Optional | Seed username for first-time super admin | `superadmin` |
| `SUPER_ADMIN_INITIAL_MOBILE`   | Optional | Seed mobile for first-time super admin | `09120000000` |
| `SUPER_ADMIN_INITIAL_PASSWORD` | Optional | Seed password for first-time super admin | `Admin@123456` |

> `.env` is strictly gitignored. All developers must maintain `.env.example` with current configuration variables.
