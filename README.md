# LNMIIT No Dues Portal

A fully digitalised No Dues clearance system for **The LNM Institute of Information Technology**, built on the MERN stack (MongoDB, Express, React, Node.js).

---

## Features

### Student
- Apply for no dues clearance (Graduation / Transfer Certificate)
- Upload mandatory documents once — shared with all departments
- Real-time status tracking across all departments
- Hierarchical clearance flow — departments unlock in order
- Download PDF certificate on full clearance
- Reapply after rejection

### Department Staff
- Review assigned applications (approve / reject / hold)
- Add remarks for rejection or resubmission
- Departments locked until prerequisites are approved
- Auto-assigned to department on first login

### Admin
- Create users (students and staff) individually
- Manage department hierarchy and staff assignments
- Configure eligible passing years (batch restriction)
- Export approved students as CSV
- Seed default department structure

---

## Department Hierarchy

```
Level 1 (Independent)
  Medical · Sports · Administration · Placement Cell/TPC
  LUCS · Library Staff · Hostel Warden · Head of Department

Level 2 (depends on Level 1)
  Library Librarian  →  Library Staff
  NAD Cell           →  Head of Department
  Store              →  Hostel Warden

Level 3 (Final — depends on everyone)
  Accounts / Finance →  All Level 1 + Level 2
```

---

## Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | React 18, Vite, Tailwind CSS      |
| Backend   | Node.js, Express                  |
| Database  | MongoDB + Mongoose                |
| Storage   | Cloudinary (documents + certs)    |
| Auth      | JWT (role-based)                  |
| PDF       | PDFKit                            |

---

## Project Structure

```
no_dues_project/
├── server/
│   ├── config/          # DB + Cloudinary config
│   ├── controllers/     # Route handlers
│   ├── middleware/       # Auth + error handling
│   ├── models/          # Mongoose schemas
│   └── routes/          # Express routers
└── client/
    ├── public/          # Static assets (logo, campus image)
    └── src/
        ├── components/  # Navbar, Layout, StatusBadge, etc.
        ├── context/     # AuthContext
        ├── pages/       # student / department / admin views
        └── utils/       # api.js, helpers.js
```

---

## Local Setup

### Prerequisites
- Node.js >= 18
- MongoDB running locally
- Cloudinary account (free tier works)

### 1. Clone and install

```bash
# Backend
cd server
npm install
cp .env.example .env    # fill in your values

# Frontend
cd ../client
npm install
```

### 2. Environment variables

**`server/.env`**
```env
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/no_dues_db
JWT_SECRET=your_secret_here
JWT_EXPIRE=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:3000
```

**`client/.env`** — not required for local dev (Vite proxy handles `/api`)

### 3. Run

```bash
# Terminal 1 — backend
cd server && npm run dev

# Terminal 2 — frontend
cd client && npm run dev
```

Frontend: `http://localhost:3000`  
Backend: `http://localhost:5001`

### 4. Seed demo data

After both servers are running, seed demo users:
```bash
curl -X POST http://localhost:5001/api/auth/seed-demo-users
```

Then log in as admin (`EMP001` / `EMP001`) and click **Seed Default Departments** in the Departments tab.

---

## Demo Credentials

| Role                | User ID | Password |
|---------------------|---------|----------|
| Student             | 21CS001 | 21CS001  |
| Admin               | EMP001  | EMP001   |
| Medical             | EMP002  | EMP002   |
| Sports Officer      | EMP003  | EMP003   |
| Administration      | EMP004  | EMP004   |
| Placement Cell/TPC  | EMP005  | EMP005   |
| LUCS                | EMP007  | EMP007   |
| Library Staff       | EMP008  | EMP008   |
| Hostel Warden       | EMP009  | EMP009   |
| Library Librarian   | EMP010  | EMP010   |
| Head of Department  | EMP011  | EMP011   |
| NAD Cell            | EMP012  | EMP012   |
| Store               | EMP013  | EMP013   |
| Accounts / Finance  | EMP014  | EMP014   |

> Default password = User ID for all demo accounts.

---

## Deployment

### MongoDB Atlas
1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a DB user and whitelist `0.0.0.0/0`
3. Copy the connection string for use in Render

### Backend — Render
1. New Web Service → connect GitHub repo
2. Root directory: `server`
3. Build command: `npm install`
4. Start command: `node index.js`
5. Add all env vars from `server/.env` (use Atlas URI for `MONGO_URI`)
6. Set `CLIENT_URL` to your Vercel URL after frontend is deployed

### Frontend — Vercel
1. New Project → import GitHub repo
2. Root directory: `client`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add environment variable:
   ```
   VITE_API_URL=https://your-render-app.onrender.com
   ```
6. `vercel.json` is already included for React Router support

---

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with userId + password |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/applications` | Submit new application |
| GET | `/api/applications/my` | Student's own applications |
| POST | `/api/applications/:id/documents` | Upload document |
| PATCH | `/api/applications/:id/clearance/:deptId` | Review clearance |
| GET | `/api/certificates/:id/download` | Download PDF certificate |
| GET | `/api/admin/export/approved` | Export approved students as CSV |
| POST | `/api/admin/users` | Create user |
| PUT | `/api/admin/allowed-batches` | Set eligible passing years |

---

## Roadmap

- [ ] Digital signatures on certificates (Registrar + student)
- [ ] Email notifications on status change
- [ ] Bulk user import via CSV
- [ ] Mobile app (React Native)

---

## License

Internal use — The LNM Institute of Information Technology, Jaipur.
