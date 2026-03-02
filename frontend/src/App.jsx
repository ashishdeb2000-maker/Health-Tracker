import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './utils/auth';

import Login from './pages/Login';
import Signup from './pages/Signup';
import Layout from './components/Layout';
import Profile from './pages/Profile';

// Patient Pages
import PatientDashboard from './pages/patient/Dashboard';
import Upload from './pages/patient/Upload';
import History from './pages/patient/History';
import Vaccination from './pages/patient/Vaccination';
import MedicationTracker from './pages/patient/MedicationTracker';
import LabAnalytics from './pages/patient/LabAnalytics';
import Vitals from './pages/patient/Vitals';
import Appointments from './pages/patient/Appointments';
import Prescriptions from './pages/patient/Prescriptions';

// Doctor Pages
import DoctorDashboard from './pages/doctor/Dashboard';
import PatientDetail from './pages/doctor/PatientDetail';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Patient */}
        <Route path="/patient" element={<ProtectedRoute allowedRole="patient"><Layout /></ProtectedRoute>}>
          <Route index element={<PatientDashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="upload" element={<Upload />} />
          <Route path="prescriptions" element={<Prescriptions />} />
          <Route path="history" element={<History />} />
          <Route path="vaccination" element={<Vaccination />} />
          <Route path="medication" element={<MedicationTracker />} />
          <Route path="analytics" element={<LabAnalytics />} />
          <Route path="vitals" element={<Vitals />} />
          <Route path="appointments" element={<Appointments />} />
        </Route>

        {/* Doctor */}
        <Route path="/doctor" element={<ProtectedRoute allowedRole="doctor"><Layout /></ProtectedRoute>}>
          <Route index element={<DoctorDashboard />} />
          <Route path="patient/:id" element={<PatientDetail />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* Redirects */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
