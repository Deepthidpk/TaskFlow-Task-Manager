# TaskFlow — Professional Task Management Platform

TaskFlow is a full-stack, multi-user task management application built with **React**, **Tailwind CSS**, **Django**, **Django REST Framework**, **JWT authentication**, and **PostgreSQL**. It provides strict per-user data isolation, real-time dashboard analytics, and a clean SaaS-style interface.

---

## 1. Project Overview

TaskFlow enables multiple users to register, authenticate securely, and manage their personal tasks independently. Every task is strictly scoped to its authenticated owner on the backend—users can never view, modify, or delete another user's tasks.

---

## 2. Features

- **User Authentication**: Registration, login, logout (with refresh token blacklisting), automatic token refresh, and profile management.
- **Dynamic Dashboard**: Real-time task counts (Total, To Do, In Progress, Completed), completion percentage bar, status distribution bar, recent tasks, upcoming deadlines, and overdue task tracking.
- **Full Task CRUD**: Create, view, edit, and delete tasks with confirmation prompts.
- **Search, Filter & Sort**: Search by task title, filter by status (`To Do`, `In Progress`, `Done`) and priority (`Low`, `Medium`, `High`), and sort by creation date or due date.
- **Quick Status Updates**: Change any task's status directly from the task card dropdown.
- **Responsive Design**: Works across desktop, tablet, and mobile viewports with skeleton loaders, empty states, and toast notifications.

---

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18 (Functional Components + Hooks), React Router v6, Axios, Tailwind CSS, Lucide React, Vite |
| **Backend** | Python 3.10+, Django 5.1, Django REST Framework |
| **Authentication** | JWT (`djangorestframework-simplejwt`) via `HttpOnly` cookies (with `Bearer` header support) + Token Blacklist |
| **Database** | PostgreSQL |

---

## 4. Project Architecture

```text
Task manager/
├── backend/
│   ├── config/             # Django settings, root URLs, WSGI/ASGI
│   ├── accounts/           # Custom User model, JWT cookie auth, auth endpoints & tests
│   ├── tasks/              # Task model, permissions, serializers, views, dashboard stats & tests
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # Sidebar, Navbar, TaskCard, TaskFormModal, ConfirmationModal, StatCard, Loaders
│   │   ├── context/        # AuthContext, ToastContext
│   │   ├── layouts/        # AppLayout
│   │   ├── pages/          # Landing, Register, Login, Dashboard, Tasks, Profile
│   │   ├── services/       # Axios instance + interceptors, authService, taskService
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── .env.example
├── .gitignore
└── README.md
```

---

## 5. Database Structure

### `users` Table (`accounts.User`)
- `id` (BigAutoField, Primary Key)
- `full_name` (VARCHAR(150), NOT NULL)
- `email` (VARCHAR(255), UNIQUE, NOT NULL, indexed) — used as `USERNAME_FIELD`
- `password` (VARCHAR(128), NOT NULL — Django PBKDF2/Argon2 hash)
- `date_joined` (DateTime, NOT NULL)
- `is_active` (Boolean, NOT NULL, default `True`)
- `is_staff` (Boolean, NOT NULL, default `False`)

### `tasks` Table (`tasks.Task`)
- `id` (BigAutoField, Primary Key)
- `user_id` (ForeignKey → `users.id`, `ON DELETE CASCADE`, NOT NULL)
- `title` (VARCHAR(200), NOT NULL)
- `description` (TextField, blank/default `""`)
- `due_date` (DateField, nullable, indexed)
- `priority` (VARCHAR(10): `Low` | `Medium` | `High`, default `Medium`, indexed)
- `status` (VARCHAR(20): `To Do` | `In Progress` | `Done`, default `To Do`, indexed)
- `created_at` (DateTime, auto_now_add, indexed)
- `updated_at` (DateTime, auto_now)

Composite indexes on `(user, status)`, `(user, priority)`, and `(user, due_date)` accelerate filtered queries.

---

## 6. Backend Setup Instructions

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

Create a PostgreSQL database named `taskflow`:

```sql
CREATE DATABASE taskflow;
```

---

## 7. Frontend Setup Instructions

```bash
cd frontend
npm install
```

---

## 8. Environment Variable Configuration

Copy the example files and fill in your local values (never commit `.env` files):

**Backend (`backend/.env` from `backend/.env.example`):**
```env
SECRET_KEY=your-long-random-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=taskflow
DB_USER=postgres
DB_PASSWORD=your-postgres-password
DB_HOST=localhost
DB_PORT=5432

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
COOKIE_SECURE=False
COOKIE_SAMESITE=Lax
```

**Frontend (`frontend/.env` from `frontend/.env.example`):**
```env
VITE_API_BASE_URL=http://localhost:8000/api
```

---

## 9. Database Migration Commands

```bash
cd backend
python manage.py makemigrations
python manage.py migrate
```

---

## 10. Instructions to Run the Application

1. **Start the Django backend** (from `backend/`):
   ```bash
   python manage.py runserver 127.0.0.1:8000
   ```
2. **Start the React frontend** (from `frontend/`):
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## 11. API Endpoint Documentation

### Authentication (`/api/auth/`)
| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register/` | No | Register a new user, set HttpOnly JWT cookies, return `201` |
| `POST` | `/api/auth/login/` | No | Authenticate with email & password, set HttpOnly JWT cookies, return `200` |
| `POST` | `/api/auth/logout/` | No | Blacklist refresh token and clear auth cookies (`200`) |
| `POST` | `/api/auth/refresh/` | No | Validate/rotate refresh token cookie and issue new access cookie (`200` / `401`) |
| `GET` | `/api/auth/profile/` | Yes | Retrieve authenticated user's profile (`200`) |
| `PATCH` | `/api/auth/profile/` | Yes | Update authenticated user's `full_name` (`200`) |

### Tasks & Dashboard (`/api/`)
| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| `GET` | `/api/tasks/` | Yes | List user's tasks (`?search=`, `?status=`, `?priority=`, `?ordering=`, `?page=`) |
| `POST` | `/api/tasks/` | Yes | Create a new task for `request.user` (`201`) |
| `GET` | `/api/tasks/{id}/` | Yes | Retrieve a single task owned by `request.user` (`200` / `404`) |
| `PUT` | `/api/tasks/{id}/` | Yes | Full update of an owned task (`200` / `404`) |
| `PATCH` | `/api/tasks/{id}/` | Yes | Partial update (e.g., quick status change) (`200` / `404`) |
| `DELETE` | `/api/tasks/{id}/` | Yes | Delete an owned task (`204` / `404`) |
| `GET` | `/api/dashboard/stats/` | Yes | Dynamic task counts, completion %, recent, upcoming, and overdue tasks (`200`) |

---

## 12. Testing Instructions

Run the Django test suite (covers auth, validation, task CRUD, dashboard stats, and multi-user IDOR isolation):

```bash
cd backend
python manage.py test accounts tasks --verbosity=2
```

Run a frontend production build check:

```bash
cd frontend
npm run build
```

---

## 13. Security Features

- **Password Hashing**: Passwords hashed via Django's default password hashers (`PBKDF2PasswordHasher`).
- **JWT in `HttpOnly` Cookies**: Prevents XSS scripts from reading access or refresh tokens from `localStorage`.
- **Token Rotation & Blacklisting**: Refresh tokens rotate on refresh and are blacklisted in PostgreSQL on logout.
- **IDOR Prevention**: All task querysets are filtered by `request.user` and guarded by `IsTaskOwner`, returning `404` for cross-user ID lookups.
- **Server-Side Ownership**: `user` is never accepted from client payloads; `perform_create` binds `user=request.user`.
- **Environment-Based Secrets**: `SECRET_KEY` and `DB_PASSWORD` are loaded from `.env` and excluded from Git.
- **CORS Restrictions**: Explicit `CORS_ALLOWED_ORIGINS` with `CORS_ALLOW_CREDENTIALS = True`.

---

## 14. Architecture Trade-offs & Implemented Scope

- **JWT via HttpOnly Cookies (with Bearer fallback)**: Chosen over `localStorage` tokens for stronger XSS protection in the browser, while still supporting `Authorization: Bearer` for REST clients and automated tests.
- **Forgot Password**: Intentionally marked as a future enhancement in the UI rather than shipping a non-functional placeholder.

---

## 15. Future Improvements

- Email-based password reset flow.
- Task categories/tags and drag-and-drop Kanban board view.
- Docker Compose configuration for one-command containerized startup.
