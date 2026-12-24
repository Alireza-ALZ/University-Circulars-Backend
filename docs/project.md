# project — University Circular Management & Q&A System

## One-liner

A centralized backend API for managing, searching, and accessing university circulars (بخشنامه‌ها) with file attachments, role-based administration, and an interactive Q&A ticketing system for students and staff.

## Problem Statement

University official circulars, bylaws, and notifications are scattered across various departments and communication channels. Students, professors, and administrative staff struggle to locate relevant, up-to-date circulars, leading to confusion and repetitive inquiries.

## Goals

1. **Centralized Circular Repository:** Provide a structured, searchable catalog of all university circulars categorized by topic (academic, financial, student affairs, administrative, etc.).
2. **Public Access for Public Categories:** Allow visitors and unregistered users to search, filter, view details, and download attachments for circulars in public categories (`isPublic = true`) without mandatory login.
3. **Interactive Q&A / Ticketing:** Enable approved authenticated users (`USER`) to submit inquiries and questions regarding accessible circulars or general university regulations, answered by authorized staff/admins.
4. **Granular Role-Based & Subgroup Access Control (RBAC):** Support pending registration (`role: null`), dynamic M:N `USER` subgroups controlling category visibility, `ADMIN` operational capabilities (circular CRUD, categories, subgroup & category-access management, pending user assignment, Q&A replies, pinning/favoriting — subject to granular permissions), and `SUPER_ADMIN` exclusive governance over `ADMIN` accounts and permissions.
5. **Universal API Contract & Documentation:** Expose a fully documented Swagger/OpenAPI interface with a unified response envelope across all HTTP status codes for seamless web and mobile frontend integration.
6. **Future AI Readiness:** Design data models and centralized policy boundaries to easily integrate RAG (Retrieval-Augmented Generation) and MCP (Model Context Protocol) for automated AI circular Q&A while preserving visibility rules.

## User Roles & Permissions

- **Guest / Visitor (Unauthenticated):**
  - Search and filter circulars in public categories (`isPublic = true`) by title, circular number, category, tags, or date range.
  - View circular details (summary, issue date, issuing authority) for circulars in public categories.
  - Download official PDF/attachment files for circulars in public categories.
- **Pending User (`role: null` — Newly Registered, Unassigned):**
  - Newly registered accounts start with `role = null` (unassigned).
  - Can log in and call `GET /api/v1/auth/me` so the frontend can display a pending-approval status.
  - Blocked (`403`) from protected circular, category-scoped, and Q&A/ticket endpoints until an `ADMIN` (with permission) or `SUPER_ADMIN` assigns `USER` + subgroup(s).
- **Authenticated User (`USER` + Dynamic Subgroups — e.g., Academic, Research, Financial, Administrative, All-Purpose Staff, Department Heads, Students):**
  - Assigned to one or multiple dynamic subgroups (M:N); all subgroups operate at the `USER` authority level.
  - View, search, filter, and download circulars in categories assigned to their subgroup(s) (or all categories if any assigned subgroup has `canViewAllCategories = true`, plus public categories).
  - Submit Q&A questions/tickets tied to accessible circulars or general subjects.
  - Track their own submitted tickets and view answers.
- **Admin (`ADMIN`):**
  - Access all categories and circulars (regardless of `isPublic` or subgroup assignments).
  - Unless a specific permission is revoked by `SUPER_ADMIN` (via `User.permissions`):
    - Create, update, archive, and delete circulars and categories (including configuring `isPublic`).
    - Upload and manage circular attachment files.
    - Mark circulars as featured/favorite (highlighted on the home screen).
    - Review and answer user Q&A tickets.
    - Create and manage dynamic user subgroups and configure subgroup-to-category visibility (`canViewAllCategories` and allowed categories).
    - Approve pending (`role: null`) users by assigning `USER` role and one or more subgroup(s).
- **Super Admin (`SUPER_ADMIN`):**
  - Holds all `ADMIN` capabilities without restriction.
  - Exclusive authority to create and manage `ADMIN` accounts, promote/demote roles to/from `ADMIN`, and grant/revoke granular `ADMIN` permissions.
  - View system audit logs and overall platform statistics.

## User Stories

### Public / Visitor
- As a visitor, I can view the latest and featured/pinned circulars from public categories (`isPublic = true`) on the home feed.
- As a visitor, I can search circulars in public categories by keyword, title, reference number, or issuing authority.
- As a visitor, I can filter public circulars by public category and sort by issue date.
- As a visitor, I can download the official document/attachment for any circular in a public category.

### Pending & Authenticated User
- As a newly registered user (`role: null`), I can log in and call `GET /api/v1/auth/me` so the UI informs me that my account is awaiting admin role and subgroup assignment.
- As an approved `USER`, I can view, search, and download circulars in categories assigned to my subgroup(s) (or all categories if any subgroup grants `canViewAllCategories = true`) as well as public categories.
- As an approved `USER`, I can submit a question/ticket regarding an accessible circular or general regulation.
- As an approved `USER`, I can view my ticket history, ticket status (Pending, Answered, Closed), and admin replies.

### Admin
- As an admin, I can create a new circular with metadata (title, circular number, category, summary, issue date, issuer) and upload the PDF file.
- As an admin, I can edit or delete existing circulars and categories (including toggling `isPublic`).
- As an admin, I can mark circulars as featured/favorite so they appear prominently on web and mobile home screens.
- As an admin, I can view pending user tickets, provide official answers, or update ticket status.
- As an admin, I can create and manage dynamic subgroups, map subgroups to visible categories, and assign pending (`role: null`) users to `USER` + subgroup(s) (unless restricted by `SUPER_ADMIN`).

### Super Admin
- As a super admin, I can create and manage `ADMIN` accounts, promote/demote roles to/from `ADMIN`, and grant or revoke granular `ADMIN` permissions.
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
- Role-based, permission-based, and policy-based access control correctly protects pending users (`403` on protected circular/ticket routes), subgroup-scoped `USER` routes, `ADMIN` endpoints (with granular permissions), and `SUPER_ADMIN` exclusive governance endpoints.
- Unauthenticated users can search and download circulars only in public categories (`isPublic = true`); protected circular and ticket operations strictly require authentication and an assigned role.
- All code is written in clean, modular Node.js JavaScript with zero syntax or runtime errors.
