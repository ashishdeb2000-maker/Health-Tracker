# HealthTrack Full-Stack Intelligence Platform

A high-performance, medical-grade health monitoring system with AI-driven document scanning and synchronized clinical intelligence.

## 🚀 Launch Sequence

To initialize the platform, you must start both the Intelligence Backend and the React Frontend.

### 1. Initialize Intelligence Backend
The backend handles authentication, clinical profile persistence, and medical record vaulting.
```powershell
cd backend
npm install
npm start
```
*Server will initialize on `http://localhost:5000`*

> [!TIP]
> **PowerShell Error?** If you see a "cannot be loaded because running scripts is disabled" error, run this command once:  
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`  
> Alternatively, use `cmd /c npm install` and `cmd /c npm start`.

### 2. Initialize React Frontend
The frontend provides the premium glassmorphism interface for patients and doctors.
```powershell
cd frontend
npm install
npm run dev
```
*Portal will be accessible on the provided Vite URL (typically `http://localhost:5173`)*

> [!NOTE]
> **Automated API Bridge**: The frontend is now configured with a proxy. It will automatically connect to the backend on port 5000, resolving "Failed to Fetch" issues in most environments.

## 🛠 Architecture v2.0
- **Frontend**: React + Vite + TailwindCSS (Glassmorphism UI)
- **Backend**: Node.js + Express
- **Intelligence**: JSON-based persistent clinical database
- **Security**: JWT-based identity authentication

## 🧑‍⚕️ Identity Roles
- **Patient**: `identity@gmail.com` (Standard Portal)
- **Doctor**: `doctor.name@gmail.com` (Clinical Registry Access)
