# MEGA PROJECT EXPO 2.0 — Raghu Engineering College

Full-stack monorepo web application for **Raghu Engineering College's Mega Project Expo 2.0** (`13th February 2027`).

- **`/client`** — React (Vite) + Tailwind CSS + React Router DOM + Lucide React (deploy to **Vercel**)
- **`/server`** — Node.js + Express + Mongoose (MongoDB Atlas) + Multer (`memoryStorage`) + Cloudinary + ExcelJS (deploy to **Render**)

---

## Project Structure

```text
raghu_expo/
├── client/
│   ├── public/
│   │   ├── gallery/          # 6 placeholder Expo 1.0 gallery slides
│   │   ├── logos/            # silver-jubilee.png, rec-crest.png, scope-iot.png
│   │   ├── expo-poster.jpg   # Official event poster
│   │   └── upi-qr.png        # Optional static UPI QR (falls back to auto-generated QR from VITE_UPI_ID)
│   ├── src/
│   │   ├── components/       # BrandMark, CountdownTimer, GalleryMarquee, Footer, Toast
│   │   ├── config/env.js     # Centralized Vite env vars & helpers
│   │   ├── data/expoPhotos.js# Easy-to-replace gallery photo manifest
│   │   ├── hooks/useReveal.js# Scroll reveal & count-up animation hooks
│   │   ├── pages/            # LandingPage (/), RegisterPage (/register), AdminPage (/admin)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json           # SPA client-side routing rewrite
│   └── package.json
└── server/
    ├── config/               # db.js (MongoDB Atlas), cloudinary.js
    ├── middleware/           # adminAuth.js (x-admin-key), upload.js (Multer memoryStorage)
    ├── models/               # Registration.js (Mongoose schema)
    ├── routes/               # registrationRoutes.js, adminRoutes.js
    ├── utils/                # validation.js, excelExport.js (ExcelJS)
    ├── .env.example
    ├── server.js
    └── package.json
```

---

## Quick Local Setup

### 1. Backend (`/server`)
```bash
cd server
npm install
cp .env.example .env
# Fill in MONGODB_URI, ADMIN_SECRET, CLOUDINARY_* credentials in .env
npm run dev
```
Runs at `http://localhost:5000` (health check: `GET /api/health`).

### 2. Frontend (`/client`)
```bash
cd client
npm install
cp .env.example .env
# Update VITE_API_URL, VITE_REGISTRATION_FEE, VITE_ORIGINAL_FEE, VITE_UPI_ID
npm run dev
```
Runs at `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000` during development.

---

## Customizing Branding & Assets

1. **Logos:** Replace files inside `/client/public/logos/`:
   - `silver-jubilee.svg` (25 Years Silver Jubilee)
   - `rec-crest.svg` (REC Crest)
   - `scope-iot.svg` (RAGHU SCOPE IoT)
   *(If you use `.png` files, update the `LOGOS` array in `/client/src/pages/LandingPage.jsx`.)*
2. **Project Expo 1.0 Photos:** Add your 6 real photos inside `/client/public/gallery/` and update paths/captions in `/client/src/data/expoPhotos.js`.
3. **UPI QR Code:** Place your payment QR image at `/client/public/upi-qr.png`. If omitted, the app automatically generates a scannable QR code from `VITE_UPI_ID` and `VITE_REGISTRATION_FEE`.
4. **Registration Fee:** Update `VITE_REGISTRATION_FEE` & `VITE_ORIGINAL_FEE` in `/client/.env`, and keep `REGISTRATION_FEE` in `/server/.env` matched (the server enforces its own authoritative `REGISTRATION_FEE` value).

---

## API Endpoints

| Method | Route | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/register` | Public | Submit team registration (`multipart/form-data` with `screenshot`) |
| `GET` | `/api/admin/verify` | `x-admin-key` | Verify admin password & return stats |
| `GET` | `/api/admin/registrations` | `x-admin-key` | List registrations (`?search=&status=`) + stats |
| `PATCH` | `/api/admin/registrations/:id/status` | `x-admin-key` | Update status (`Pending` \| `Verified` \| `Rejected`) |
| `GET` | `/api/admin/export` | `x-admin-key` | Download styled Excel workbook (`.xlsx`) |

---

## Deployment Guide

### Render (`/server`)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:** `PORT`, `NODE_ENV=production`, `MONGODB_URI`, `ADMIN_SECRET`, `CLIENT_URL` (your Vercel URL), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `REGISTRATION_FEE`

### Vercel (`/client`)
- **Root Directory:** `client`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** `VITE_API_URL` (your Render URL), `VITE_REGISTRATION_FEE`, `VITE_ORIGINAL_FEE`, `VITE_UPI_ID`, `VITE_UPI_PAYEE_NAME`, `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`
- SPA routing is pre-configured via `client/vercel.json`.
