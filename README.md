# TeamBrain

A multi-tenant SaaS for company documents and team knowledge. Each company gets its own isolated workspace with documents, folders, a knowledge base, team management and an activity log.

No AI services are used. Search is plain MongoDB queries.

**Stack**
- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Redux Toolkit, Axios, Lucide React
- **Backend:** Node.js, Express 5, MongoDB/Mongoose, JWT, bcrypt.js, Multer, Helmet, express-rate-limit, express-validator

---

## 1. Project structure

```
TeamBrain/
├── backend/
│   ├── src/
│   │   ├── config/        env, db connection, constants (roles, file types, activity actions)
│   │   ├── models/        User, Workspace, WorkspaceMember, Invitation, Document, Folder, KnowledgeArticle, Activity
│   │   ├── middleware/    auth (JWT + workspace), RBAC, uploads, validation, rate limits, errors
│   │   ├── validators/    express-validator rule sets per module
│   │   ├── controllers/   request handlers per module
│   │   ├── services/      tokens, activity logging, file storage
│   │   ├── routes/        Express routers, mounted under /api
│   │   ├── utils/         ApiError, helpers (regex escaping, pagination, tokens)
│   │   ├── app.js         Express app (security, routes, static files)
│   │   └── server.js      entry point
│   ├── tests/             API tests (node:test + supertest)
│   └── uploads/           stored files (git-ignored)
└── frontend/
    └── src/
        ├── components/    ui/ (Button, Modal, Input...), common/, documents/, folders/
        ├── layouts/       AuthLayout, DashboardLayout, Sidebar, Topbar, GlobalSearch
        ├── pages/         auth/, knowledge/, Dashboard, Documents, Folders, Team, Activity, Settings
        ├── redux/         store + auth and ui slices
        ├── services/      Axios instance + one service per API module
        ├── hooks/         useAuth, useFetch, useDebounce, useToast, useDocumentActions
        ├── routes/        ProtectedRoute, GuestRoute, RoleRoute
        └── utils/         formatting, constants, validation, token storage
```

## 2. Installation

Requirements: **Node.js 20+** and **MongoDB 6+** (local or Atlas).

```bash
# Backend
cd backend
npm install
cp .env.example .env        # then set JWT_SECRET (see below)

# Frontend
cd ../frontend
npm install
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Backend environment (`backend/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `production` hides error details and serves `frontend/dist` |
| `PORT` | `5000` | API port |
| `MONGO_URI` | – | MongoDB connection string (required) |
| `JWT_SECRET` | – | Token signing secret (required, 32+ chars in production) |
| `JWT_EXPIRES_IN` | `1d` | Session length without "Remember me" |
| `JWT_REMEMBER_EXPIRES_IN` | `30d` | Session length with "Remember me" |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s), comma separated. The first one is used in reset and invite links |
| `MAX_FILE_SIZE_MB` | `10` | Maximum document size |

### Frontend environment (`frontend/.env`, optional)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API origin when hosted separately, e.g. `https://api.example.com`. Leave empty in development or when the API serves the frontend |
| `VITE_PROXY_TARGET` | Where the dev server proxies `/api` and `/uploads` (default `http://localhost:5000`) |

## 3. Running locally

Start MongoDB, then use two terminals:

```bash
cd backend  && npm run dev     # http://localhost:5000  (nodemon)
cd frontend && npm run dev     # http://localhost:5173
```

Open http://localhost:5173 and click **Create a workspace**.

## 4. Roles and permissions

| Action | Admin | Manager | Employee |
|---|:-:|:-:|:-:|
| View dashboard, documents, folders, team, activity | ✅ | ✅ | ✅ |
| Upload, view and download documents | ✅ | ✅ | ✅ |
| Rename, move or delete **any** document | ✅ | ✅ | own uploads only |
| Create, rename or delete folders | ✅ | ✅ | ❌ |
| Read published articles | ✅ | ✅ | ✅ |
| See drafts; create, edit, publish or delete articles | ✅ | ✅ | ❌ |
| Invite or add members, change roles, activate/deactivate, remove | ✅ | ❌ | ❌ |
| Update workspace name, logo and description | ✅ | ❌ | ❌ |

These rules are enforced on the server. The UI only hides actions a user can't take.

The workspace owner (the person who signed up) can't be demoted, deactivated or removed, and admins can't do these things to their own account.

**Workspace isolation.** The workspace ID comes from the verified JWT and the user's membership record, never from request input. Every query on workspace data filters by it, so a document ID from another company returns 404.

## 5. API reference

Base URL: `/api`. Protected routes need `Authorization: Bearer <token>`.

Responses look like `{ success, data, message?, pagination? }`. Errors look like `{ success: false, message, errors?: [{ field, message }] }`.

### Auth
| Method | Endpoint | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/signup` | public | `name, companyName, email, password, confirmPassword`. Creates the user, the workspace and an admin membership |
| POST | `/auth/login` | public | `email, password, remember?` |
| GET | `/auth/me` | auth | Current user, workspace and role |
| POST | `/auth/forgot-password` | public | `email`. Creates a 1-hour reset link (see note below) |
| POST | `/auth/reset-password/:token` | public | `password, confirmPassword` |
| GET | `/auth/invitations/:token` | public | Invitation details |
| POST | `/auth/invitations/:token/accept` | public | `name, password, confirmPassword` |

### Workspace and profile
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/workspace` | auth | |
| PATCH | `/workspace` | admin | `name?, description?` |
| PUT / DELETE | `/workspace/logo` | admin | multipart field `logo` (PNG/JPG/WEBP, ≤ 2 MB) |
| PATCH | `/profile` | auth | `name` |
| PUT / DELETE | `/profile/avatar` | auth | multipart field `avatar` |
| PUT | `/profile/password` | auth | `currentPassword, newPassword, confirmPassword`. Returns a new token and signs out other sessions |

### Documents
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/documents` | auth | Query: `q, type (pdf\|docx\|txt), folderId (id\|root), sort (newest\|oldest\|name\|size), page, limit` |
| POST | `/documents` | auth | multipart: `files` (up to 10), `folderId?` |
| PATCH | `/documents/move` | auth | `documentIds[], folderId\|null` (bulk move) |
| GET | `/documents/:id` | auth | Metadata |
| GET | `/documents/:id/view` | auth | Streams the file inline (PDF/TXT) |
| GET | `/documents/:id/download` | auth | Streams the file as an attachment |
| GET | `/documents/:id/preview` | auth | DOCX → HTML, TXT → text |
| PATCH | `/documents/:id` | uploader / manager / admin | `name` |
| PATCH | `/documents/:id/move` | uploader / manager / admin | `folderId\|null` |
| DELETE | `/documents/:id` | uploader / manager / admin | Also deletes the stored file |

### Folders
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/folders` | auth | Includes `documentCount` and `totalSize`. Query `q` |
| GET | `/folders/:id` | auth | List contents with `GET /documents?folderId=:id` |
| POST | `/folders` | admin, manager | `name, description?, color?`. Names are unique per workspace, ignoring case |
| PATCH | `/folders/:id` | admin, manager | |
| DELETE | `/folders/:id` | admin, manager | Documents inside move to "All Documents" |

### Knowledge base
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/articles` | auth | Query: `q, category, status, page, limit`. Employees only get published articles |
| GET | `/articles/categories` | auth | |
| GET | `/articles/:id` | auth | |
| POST | `/articles` | admin, manager | `title, category, content, description?, tags? (array or comma string), status?` |
| PATCH | `/articles/:id` | admin, manager | Any of the fields above |
| PATCH | `/articles/:id/publish` | admin, manager | `published: boolean` |
| DELETE | `/articles/:id` | admin, manager | |

### Team
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/members` | auth | Query: `q, role, status` |
| POST | `/members` | admin | `name, email, password, role`. Creates the account directly |
| GET | `/members/invitations` | admin | Pending invitations |
| POST | `/members/invitations` | admin | `email, role`. Returns `inviteUrl`, valid for 7 days |
| DELETE | `/members/invitations/:id` | admin | Revoke |
| PATCH | `/members/:id/role` | admin | `role` |
| PATCH | `/members/:id/status` | admin | `status: active\|inactive` |
| DELETE | `/members/:id` | admin | |

### Dashboard, activity, search
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/dashboard` | Counts, storage used, 5 recent documents, 8 recent activities |
| GET | `/activities` | Query: `type (document\|folder\|article\|member\|workspace), page, limit` |
| GET | `/search?q=` | Documents, folders and articles (at least 2 characters) |
| GET | `/health` | Liveness check |

## 6. MongoDB collections

Every workspace-specific collection has an indexed `workspaceId`.

| Collection | Key fields |
|---|---|
| `users` | `name, email (unique), password (bcrypt, hidden), avatar, isActive, tokenVersion, passwordResetToken (SHA-256), lastLoginAt` |
| `workspaces` | `name, description, logo, owner → User` |
| `workspacemembers` | `workspaceId, userId (unique), role (admin\|manager\|employee), status (active\|inactive), invitedBy, joinedAt` |
| `invitations` | `workspaceId, email, role, tokenHash, invitedBy, status (pending\|accepted\|revoked), expiresAt` |
| `documents` | `workspaceId, folderId, name, originalName, storedName (hidden), fileType, mimeType, size, uploadedBy, uploaderName` |
| `folders` | `workspaceId, name (unique per workspace, ignoring case), description, color, createdBy` |
| `knowledgearticles` | `workspaceId, title, category, description, content, tags[], status (draft\|published), publishedAt, createdBy, updatedBy, authorName` |
| `activities` | `workspaceId, actor, actorName, action, message, targetType, targetId, metadata, createdAt` |

Documents, articles and activities store the author's name as a snapshot, so history still reads correctly after a member is removed.

## 7. Security

- Passwords are hashed with bcrypt (12 rounds) and must be 8+ characters with a letter and a number.
- JWTs carry the user, the workspace and a token version. Changing or resetting a password bumps the version, which invalidates every older token.
- Deactivated members are rejected on every request, not only at login.
- Uploads are checked by extension, MIME type **and** file signature (magic bytes). Size limits: 10 MB per document, 2 MB per image. Files get random names on disk.
- Documents are only served through authenticated, workspace-checked routes. Only logos and avatars are public, under `/uploads/images`.
- Links in DOCX previews are limited to `http(s)`, `mailto` and in-page `#` anchors.
- Helmet (with a CSP), CORS allow-list, JSON body limit, and rate limits: 500 requests per 15 minutes on the API overall, 20 per 15 minutes on auth endpoints.
- Search input is regex-escaped before it reaches MongoDB.

## 8. Testing

### Automated API tests

```bash
cd backend
npm test
```

The tests use a separate database, `teambrain_test` (override with `MONGO_URI_TEST`), and drop it when they finish. They cover:
- signup, login and the password reset flow
- workspace isolation between two companies
- uploads, including spoofed-file rejection
- per-role permissions
- folders, the knowledge base and its visibility rules
- invitations and member management
- dashboard counts, the activity feed and settings

### Manual checklist

1. **Sign up** as Company A. You land on the dashboard as Workspace Admin.
2. **Documents:** upload a PDF, a DOCX and a TXT (drag-and-drop works). Preview each, download one, rename one, filter by type, search by name, then delete one.
3. **Folders:** create "HR". Move documents into it, from the row menu or by selecting several. Open the folder, then delete it and check that the documents went back to All Documents.
4. **Knowledge base:** save a draft, publish it, edit it, filter by category and search by tag.
5. **Team:** invite a teammate as Employee and open the invite link in a private window to join. Then, as admin, add a Manager directly, change roles, deactivate (that user is signed out immediately) and remove.
6. **Permissions:** as the Employee, confirm that drafts, folder editing and team actions aren't available, and that you can only modify your own uploads.
7. **Isolation:** sign up as Company B in another browser. Nothing from Company A should be visible or searchable.
8. **Activity:** check that each action above shows up with a timestamp.
9. **Settings:** change your name, avatar, password, and the workspace logo and description.
10. **Forgot password:** in development, the reset link is shown on screen and printed in the API console.

## 9. Deployment

### Option A: one server (API serves the React build)

```bash
cd frontend && npm ci && npm run build      # creates frontend/dist
cd ../backend && npm ci --omit=dev
NODE_ENV=production node src/server.js      # or use a process manager like pm2
```

With `NODE_ENV=production`, Express serves `frontend/dist` and falls back to `index.html` for client-side routes. Set `CLIENT_URL` to your public URL, for example `https://teambrain.example.com`.

### Option B: separate hosts

- **API:** deploy `backend/` to any Node host (Render, Railway, a VPS…). Set the env vars and a MongoDB Atlas `MONGO_URI`. Uploaded files are stored on local disk, so use a persistent volume.
- **Frontend:** build with `VITE_API_URL=https://api.example.com npm run build` and host `frontend/dist` on a static host. Configure an SPA fallback to `index.html`. Add the frontend origin to the API's `CLIENT_URL`.

Put the app behind HTTPS (for example nginx or Caddy as a reverse proxy). `trust proxy` is already enabled so rate limiting sees real client IPs.

## 10. Known limitations

- **No email service.** Password reset and invitation links are printed in the API log. In development, reset links are also shown in the UI, and admins can copy invite links from the Team page. To add email, send the link from `forgotPassword` and `inviteMember` with a mailer such as Nodemailer.
- **One workspace per user.** An email address belongs to exactly one workspace. Removing a member deletes their account, but their documents and articles stay.
- **Local file storage.** Files live in `backend/uploads`. To scale horizontally, move storage to S3-compatible object storage (the storage layer is isolated in `services/storage.service.js`).
- **Plain-text article content.** Line breaks are preserved, but there is no rich text or Markdown rendering.
