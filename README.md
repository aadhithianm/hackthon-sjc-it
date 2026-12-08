# 🩸 BloodLink — Smart Blood Donor Connectivity Platform

A production-quality MERN stack web application that connects donors, requesters, hospitals, and administrators in real-time for emergency blood donation coordination.

## Tech Stack

### Frontend
- React.js + Vite
- TailwindCSS
- Socket.io Client
- React Router
- React Hook Form + Zod
- Framer Motion (animations)
- Sonner (toast notifications)
- Lucide Icons
- Leaflet + OpenStreetMap (maps)

### Backend
- Node.js + Express.js
- MongoDB + Mongoose
- Socket.io (real-time)
- JWT Authentication + BCrypt
- Multer + Cloudinary (file uploads)
- Nodemailer (email)
- ExcelJS + PDFKit (reports)
- node-cron (scheduled jobs)

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Cloudinary account (for document storage)

### Backend Setup

```bash
cd backend
npm install

# Configure environment variables
# Edit .env file with your MongoDB URI, JWT secret, Cloudinary credentials, etc.

npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies API requests to `http://localhost:5000`.

## Project Structure

```
Blood-app/
├── backend/
│   ├── config/          # DB, Cloudinary, Socket.io config
│   ├── controllers/     # Route handlers (thin controllers)
│   ├── services/        # Business logic layer
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routes
│   ├── middleware/       # Auth, RBAC, validation, security
│   ├── utils/           # Helpers, blood compatibility, geo
│   ├── validations/     # Zod schemas
│   ├── jobs/            # Cron jobs (request expiry)
│   └── server.js        # Entry point
└── frontend/
    └── src/
        ├── components/  # UI components (layout, common, auth)
        ├── pages/       # Route pages by role
        ├── context/     # Auth & Notification providers
        ├── services/    # API client & Socket.io
        ├── utils/       # Validations, date helpers
        └── App.jsx      # Router & providers

```

## Features

### 🔐 Authentication
- Two-factor: Password + OTP verification
- Role-based registration (Donor, Requester, Hospital)
- JWT tokens with secure middleware
- Forgot/reset password flow

### 🩸 Blood Request System
- Quick request form with blood group, urgency, location
- Broadcast matching: notify eligible donors nearby
- First-come-first-served acceptance
- Countdown timers with auto-expiry (10-15 min)
- Rebroadcast schedule: 0, 3, 6, 9 minutes

### 🔄 Real-Time
- Socket.io for all live interactions
- Instant donor notifications
- Live location tracking during donation
- Real-time request status updates

### 👥 Role-Based Dashboards
- **Donor**: Availability toggle, request list, donation history
- **Requester**: Create requests, track status, history
- **Hospital**: Manage requests, verify donors, reports
- **Admin**: User management, verifications, system overview

### ✅ Verification Workflow
- Document upload (medical certificates, licenses)
- Admin/hospital approval workflow
- Email notifications on status changes

### 📊 Reports
- Dashboard statistics with aggregation
- Export to Excel (ExcelJS)
- Export to PDF (PDFKit)
- Filterable and searchable tables

### 🛡️ Security
- Helmet security headers
- CORS configuration
- MongoDB sanitization (NoSQL injection prevention)
- Rate limiting (API, login, OTP)
- Input validation (3-layer: frontend, backend, database)

## API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login (step 1) |
| POST | /api/auth/verify-otp | Verify OTP (step 2) |
| GET | /api/auth/me | Get current user |
| POST | /api/requests | Create blood request |
| POST | /api/requests/:id/accept | Accept request |
| GET | /api/requests/donor-requests | Get donor's requests |
| GET | /api/donations/history | Donation history |
| POST | /api/donations/feedback | Submit feedback |
| GET | /api/notifications | Get notifications |
| GET | /api/verification/pending | Pending verifications |
| GET | /api/reports/dashboard | Dashboard stats |
| GET | /api/admin/users | All users (admin) |

## Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/blood-donor-platform
JWT_SECRET=your_jwt_secret
JWT_EXPIRE=7d
OTP_EXPIRE_MINUTES=3
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

## License

MIT
