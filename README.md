# TaskFlow – Professional Task Management Platform

TaskFlow is a full-stack task management application designed to help users organize tasks, manage priorities, track progress, and monitor productivity through an intuitive dashboard.

The application provides user authentication, task organization, categories and tags, analytics, activity tracking, and administrative management.

## Features

### User Management and Authentication
- User registration and login.
- JWT-based authentication using secure cookies.
- User profile viewing and updating.
- Password change and password reset endpoints.
- Logout and token refresh.
- Account status management.

### Task Management
- Create, view, update, and delete tasks.
- Set task priorities: Low, Medium, and High.
- Manage task statuses: To Do, In Progress, and Done.
- Assign due dates to tasks.
- Organize tasks using categories and tags.
- Search, filter, and sort tasks.

### Dashboard and Productivity
- Dashboard with task statistics.
- Analytics and productivity insights.
- Calendar-based task viewing.
- Kanban board for visual task management.
- Task activity history.
- Due-date reminder management.

### Administration
- Dedicated administrator account.
- Admin dashboard.
- View and manage users.
- Activate and deactivate user accounts.
- Administrative audit logging.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 18, Vite |
| Styling | Tailwind CSS |
| Backend | Python, Django 5.1 |
| API | Django REST Framework |
| Authentication | Simple JWT |
| Database | PostgreSQL |
| HTTP Client | Axios |
| Routing | React Router |
| Charts | Recharts |
| Icons | Lucide React |

## Project Structure

```text
TaskFlow/
│
├── backend/
│   ├── accounts/
│   │   ├── management/
│   │   │   └── commands/
│   │   │       ├── init_admin.py
│   │   │       └── send_due_reminders.py
│   │   ├── models.py
│   │   ├── urls.py
│   │   └── admin_urls.py
│   │
│   ├── tasks/
│   │   ├── management/
│   │   ├── models.py
│   │   ├── urls.py
│   │   └── ...
│   │
│   ├── config/
│   │   ├── settings.py
│   │   └── urls.py
│   │
│   ├── requirements.txt
│   └── manage.py
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

## Database Structure

TaskFlow uses PostgreSQL.

The main database models include:

| Model | Description |
|---|---|
| User | Stores user account and authentication information. |
| AdminAuditLog | Records administrative activities. |
| Task | Stores task details, priorities, statuses, and due dates. |
| Category | Organizes tasks into user-specific categories. |
| Tag | Provides additional task classification. |
| TaskTag | Manages the many-to-many relationship between tasks and tags. |
| TaskActivityHistory | Records task creation, updates, and status changes. |

## Getting Started

### Prerequisites

Install the following before running the application:

- Python 3.10 or later.
- Node.js and npm.
- PostgreSQL.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/Deepthidpk/TaskFlow-Task-Manager.git
cd TaskFlow-Task-Manager
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate it using Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the required packages:

```bash
pip install -r requirements.txt
```

### 3. Configure PostgreSQL

Create a PostgreSQL database named:

```sql
CREATE DATABASE taskflow;
```

Configure the database connection using the environment variables in `backend/.env`.

Refer to `backend/.env.example` for the required configuration keys.

### 4. Configure Environment Variables

Create the backend and frontend environment files using their respective example files:

- `backend/.env.example`
- `frontend/.env.example`

Configure the necessary values in the new `.env` files.

Important backend configuration includes:

- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `DB_HOST`
- `DB_PORT`
- `ADMIN_EMAIL`
- `ADMIN_INITIAL_PASSWORD`
- `EMAIL_BACKEND`
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_HOST_USER`
- `EMAIL_HOST_PASSWORD`
- `DEFAULT_FROM_EMAIL`
- `FRONTEND_URL`
- `CORS_ALLOWED_ORIGINS`

Keep actual passwords, secret keys, and email credentials private. Never commit `.env` files to GitHub.

### 5. Apply Database Migrations

From the backend directory:

```bash
python manage.py makemigrations
python manage.py migrate
```

### 6. Initialize the Admin Account

Configure `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` in the backend environment file.

Then run:

```bash
python manage.py init_admin
```

The command creates the dedicated administrator account if it does not exist. If an account with the configured email already exists, it updates the required administrator permissions and account status.

### 7. Start the Backend Server

```bash
python manage.py runserver 127.0.0.1:8000
```

Backend development server:

`http://127.0.0.1:8000`

### 8. Start the Frontend

Open a separate terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend development server:

`http://localhost:5173`

## API Endpoints

The backend exposes REST API endpoints for authentication, user management, tasks, analytics, and administration.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register/` | Register a user |
| POST | `/api/auth/login/` | Authenticate a user |
| POST | `/api/auth/logout/` | Log out |
| POST | `/api/auth/refresh/` | Refresh authentication tokens |
| GET/PATCH | `/api/auth/profile/` | Retrieve or update profile |
| POST | `/api/auth/change-password/` | Change password |
| POST | `/api/auth/forgot-password/` | Request password reset |
| POST | `/api/auth/reset-password/` | Reset password |

### Tasks and Productivity

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/stats/` | Dashboard statistics |
| GET | `/api/analytics/` | Productivity analytics |
| GET | `/api/activity/` | Activity history |
| Various | `/api/tasks/` | Task management |
| Various | `/api/categories/` | Category management |
| Various | `/api/tags/` | Tag management |

### Administration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/dashboard/` | Admin dashboard |
| GET | `/api/admin/users/` | List users |
| GET | `/api/admin/users/<id>/` | Retrieve user details |
| POST | `/api/admin/users/<id>/activate/` | Activate an account |
| POST | `/api/admin/users/<id>/deactivate/` | Deactivate an account |

## Email Reminders

TaskFlow includes a Django management command for sending reminders for incomplete tasks due the following day.

Run the command manually from the backend directory:

```bash
python manage.py send_due_reminders
```

Email delivery depends on the configured email backend. The default development configuration uses Django's console email backend.

For actual email delivery, configure the SMTP environment variables.

## Testing

### Backend Tests

Run the backend tests from the backend directory:

```bash
python manage.py test accounts tasks --verbosity=2
```

### Frontend Production Build

Run the following from the frontend directory:

```bash
npm run build
```

## Security

TaskFlow incorporates several security-related mechanisms:

- JWT-based authentication.
- Cookie-based authentication handling.
- Password validation.
- Environment-based configuration.
- Role-based user and administrator management.
- CORS configuration.
- Protected API endpoints.
- Administrative activity logging.

## Future Enhancements

Potential future improvements include:

- Real-time notifications.
- Team collaboration and shared workspaces.
- Advanced task scheduling.
- Additional productivity reports.
- Mobile application support.

## Author

**Deepthi C D**

- GitHub: https://github.com/Deepthidpk

## License

This project is developed as an academic project. Add a license if you intend to distribute it under specific open-source terms.
