# Virtual Try-On System

A full-stack web app for virtually trying on products (glasses, hats, jewelry, etc.) using your webcam or uploaded photos.

## Tech Stack
- **Frontend**: React.js + Vite, MediaPipe, Canvas API, WebRTC
- **Backend**: Node.js, Express.js, MongoDB (Mongoose)
- **CV**: MediaPipe FaceMesh & Pose (runs in-browser)

---

## Prerequisites
- Node.js v18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) free tier)
- A modern browser (Chrome recommended for WebRTC)

---

## Quick Start

### 1. Clone / Open in VSCode
Open the `virtual-tryon` folder in VSCode.

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env        # then edit .env with your MongoDB URI
npm run dev
```
Backend runs on **http://localhost:5000**

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on **http://localhost:5173**

### 4. Open in Browser
Visit **http://localhost:5173**

---

## Project Structure
```
virtual-tryon/
├── backend/
│   ├── models/         # Mongoose schemas
│   ├── routes/         # Express API routes
│   ├── middleware/      # Auth, upload middleware
│   ├── uploads/         # Saved try-on images
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/  # Reusable UI components
    │   ├── pages/       # Route-level pages
    │   ├── hooks/       # Custom React hooks
    │   └── utils/       # Helpers (canvas, mediapipe)
    ├── index.html
    └── package.json
```
