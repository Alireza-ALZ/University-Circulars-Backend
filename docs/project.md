# project — University Circular Management & Q&A System

## One-liner

A centralized backend API for managing, searching, and accessing university circulars (بخشنامه‌ها) with file attachments, role-based administration, and an interactive Q&A ticketing system for students and staff.

## Problem Statement

University official circulars, bylaws, and notifications are scattered across various departments and communication channels. Students, professors, and administrative staff struggle to locate relevant, up-to-date circulars, leading to confusion and repetitive inquiries.

## Goals

1. **Centralized Circular Repository:** Provide a structured, searchable catalog of all university circulars categorized by topic (academic, financial, student affairs, administrative, etc.).
2. **Public Access with Zero Friction:** Allow visitors and unregistered users to search, filter, view details, and download circular attachments without mandatory login.
3. **Interactive Q&A / Ticketing:** Enable authenticated users (students, professors, staff) to submit inquiries and questions regarding specific circulars or general university regulations, answered by authorized staff/admins.
4. **Granular Role-Based Access Control (RBAC):** Provide management capabilities for `ADMIN` (circular CRUD, categories, Q&A replies, pinning/favoriting) and `SUPER_ADMIN` (admin role & permission management, system-wide controls).
5. **Universal API Contract & Documentation:** Expose a fully documented Swagger/OpenAPI interface with a unified response envelope across all HTTP status codes for seamless web and mobile frontend integration.
6. **Future AI Readiness:** Design data models and architectural boundaries to easily integrate RAG (Retrieval-Augmented Generation) and MCP (Model Context Protocol) for automated AI circular Q&A.

## User Roles & Permissions

- **Guest / Visitor (Unauthenticated):**
  - Search and filter circulars (by title, circular number, category, tags, date range).
  - View circular details (summary, issue date, issuing authority).
  - Download official PDF/attachment files.
- **Authenticated User (`USER` — Students, Professors, Staff):**
  - All Guest capabilities.
  - Submit Q&A questions/tickets tied to specific circulars or general subjects.
  - Track their own submitted tickets and view answers.
- **Admin (`ADMIN`):**
  - All Authenticated User capabilities.
  - Create, update, archive, and delete circulars and categories.
  - Upload and manage circular attachment files.
  - Mark circulars as featured/favorite (highlighted on the home screen).
  - Review and answer user Q&A tickets.
- **Super Admin (`SUPER_ADMIN`):**
  - All Admin capabilities.
  - Manage admin accounts, roles, and granular permissions.
  - View system audit logs and overall platform statistics.

## User Stories

### Public / Visitor
- As a visitor, I can view the latest and featured/pinned circulars on the home feed.
- As a visitor, I can search circulars by keyword, title, reference number, or issuing authority.
- As a visitor, I can filter circulars by category (Educational, Financial, Student Affairs, etc.) and sort by issue date.
- As a visitor, I can download the official document/attachment for any circular.

### Authenticated User
- As a user, I can register and log in to my account.
- As a user, I can submit a question/ticket regarding a specific circular or general regulation.
- As a user, I can view my ticket history, ticket status (Pending, Answered, Closed), and admin replies.

### Admin
- As an admin, I can create a new circular with metadata (title, circular number, category, summary, issue date, issuer) and upload the PDF file.
- As an admin, I can edit or delete existing circulars.
- As an admin, I can mark circulars as featured/favorite so they appear prominently on web and mobile home screens.
- As an admin, I can view pending user tickets, provide official answers, or update ticket status.

### Super Admin
- As a super admin, I can create admin accounts and adjust their permission sets.
- As a super admin, I have full oversight and authority over all system resources.

## Non-goals (Explicitly out of scope for initial backend release)

- Frontend implementation (UI/UX for web and mobile is handled independently by the frontend engineer).
- Complex multi-tenant multi-university architecture (focused on single university deployment).
- Direct circular document editing inside the browser (circulars are uploaded and served as files).
- Real-time video/audio support.
- Immediate automated AI answer generation (scheduled for later milestone under RAG/MCP integration).

## Later Features (Phase 2 Roadmap)

1. **AI-Powered Circular Q&A:** Automated question answering using an LLM based on indexed circular text content.
2. **RAG & MCP Integration:** Semantic vector search (embeddings) and Model Context Protocol endpoints to allow external tools and AI agents to query circulars securely.
3. **Notification System:** Email or push notifications when new circulars in subscribed categories are published or when tickets receive answers.

## Done Means

- All REST endpoints are implemented, tested, and fully operational.
- Swagger UI (`/api/docs`) is running and documents every endpoint, parameter, and response payload.
- Every HTTP response adheres strictly to the unified envelope schema (`success`, `statusCode`, `message`, `data`, `error`).
- Role-based middleware correctly protects Admin and Super Admin endpoints.
- Unauthenticated users can search and download circulars; ticket submission strictly requires authentication.
- All code is written in clean, modular Node.js JavaScript with zero syntax or runtime errors.
