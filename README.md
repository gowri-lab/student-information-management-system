# Student Information Management System (SIMS)

A complete, modern, responsive Student Information Management System built with **React.js**, **Tailwind CSS**, **Recharts**, **Node.js**, **Express.js**, **MongoDB**, and **JWT Authentication**.

## Project Structure

```text
student-info-system/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB connection & environment setup
│   │   ├── controllers/     # Auth, Student, Attendance, Academic, Dashboard, Report logic
│   │   ├── middleware/      # JWT auth, validation, error handler, multer photo upload
│   │   ├── models/          # Mongoose schemas (Admin, Student, Attendance, AcademicRecord)
│   │   ├── routes/          # Express REST API routes
│   │   ├── utils/           # Validation helpers & CSV/JSON utilities
│   │   ├── app.js           # Express application setup
│   │   └── server.js        # Server entrypoint
│   ├── tests/               # Backend integration & API tests
│   ├── uploads/             # Uploaded student profile photos
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/      # Sidebar, Header, Modals, Toast, ProtectedRoute, Forms
    │   ├── context/         # AuthContext & ToastContext
    │   ├── pages/           # Login, Register, Dashboard, Students, StudentProfile, Attendance, Academics, Reports
    │   ├── services/        # Axios API client & endpoint wrappers
    │   ├── utils/           # Export (Excel & PDF), validation, formatting helpers
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── vite.config.js
    ├── .env.example
    └── package.json
```

## Prerequisites

- **Node.js** (v18 or higher) and **npm**
- **MongoDB** (local MongoDB Community Server running on `mongodb://127.0.0.1:27017`, MongoDB Atlas URI, or the built-in local persistent MongoDB launcher `npm run db` in `backend/`)

> **Windows PowerShell Note:** If PowerShell blocks `npm` due to script execution policy (`npm.ps1 cannot be loaded`), use `npm.cmd` instead (e.g., `npm.cmd install`, `npm.cmd run dev`).

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (you can copy `.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/student_info_system
JWT_SECRET=replace_with_a_strong_secret_key
JWT_EXPIRES_IN=7d
ADMIN_AUTH_CODE=your-admin-code-here
CLIENT_URL=http://localhost:5173
```

If you do not have MongoDB installed as a system service, start a persistent local MongoDB instance on port `27017` (stores data on disk in `backend/.mongodb-data/`):

```bash
npm run db
```

In a separate terminal, start the backend server:

```bash
npm run dev
# or for production:
npm start
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in `frontend/` (optional if using the default Vite proxy `/api` to `http://localhost:5000`):

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. First Admin Registration

1. Click **Register Admin** on the login page.
2. Enter your full name, email, password, and the **Admin Authorization Code** configured in `backend/.env` (`ADMIN_AUTH_CODE`, default in `.env.example` is placeholder in .env.example).
3. Once registered, you will be signed in and redirected to the Admin Dashboard.

## Running Tests

### Backend Tests

```bash
cd backend
npm test
```

### Frontend Production Build Check

```bash
cd frontend
npm run build
```

## Key Features

- **Admin Authentication**: Secure JWT login, logout, and authorization-code-protected admin registration with bcrypt password hashing.
- **Student Management**: Full CRUD for all 16 required student fields, profile photo upload, duplicate `studentId` and `rollNumber` prevention, search by name/roll number/ID, and multi-filter by department, academic year, and section.
- **Attendance Management**: Daily attendance recording (Present/Absent, bulk mark), automatic attendance percentage calculation, searchable history, and report generation.
- **Academic Performance**: Subject-wise marks entry per semester, automatic total, percentage, and grade calculation, and semester-wise performance views.
- **Interactive Dashboard**: Live KPIs (Total Students, Total Departments, Present Today, Absent Today), recent registrations, and Recharts visualizations.
- **Reports & Exports**: Student directory reports, department-wise analytics reports, and attendance reports exportable to **Excel (.xlsx)** and **PDF (.pdf)**.
