import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { USER_ROLES } from './data/authDemoData';

// Role Dashboards
import Login from './pages/Login';
import Register from './pages/Register';
import CommunityDashboard from './pages/CommunityDashboard';
import InspectorDashboard from './pages/InspectorDashboard';
import TechnicianDashboard from './pages/TechnicianDashboard';
import AdminDashboard from './pages/AdminDashboard';

// Existing Preserved Features
import Dashboard from './pages/Dashboard';
import Inspections from './pages/Inspections';
import AIAnalysis from './pages/AIAnalysis';
import MapMonitoring from './pages/MapMonitoring';
import InspectionPriority from './pages/InspectionPriority';
import Maintenance from './pages/Maintenance';

// Intelligent Root Index Redirector based on authenticated role
function RoleRedirector() {
  const { currentUser, isAuthenticated, getDashboardPathForRole } = useAuth();

  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDashboardPathForRole(currentUser.role)} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Standalone Login & Public Citizen Registration */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Main Layout Shell */}
      <Route path="/" element={<Layout />}>
        {/* Dynamic Root Index: Directs to user's assigned dashboard */}
        <Route index element={<RoleRedirector />} />

        {/* 1. Community Citizen Role Portal */}
        <Route
          path="community"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.COMMUNITY]}>
              <CommunityDashboard />
            </ProtectedRoute>
          }
        />

        {/* 2. Government Field Inspection Team Portal */}
        <Route
          path="inspector"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.INSPECTOR]}>
              <InspectorDashboard />
            </ProtectedRoute>
          }
        />

        {/* 3. Technician Maintenance Portal */}
        <Route
          path="technician"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.TECHNICIAN]}>
              <TechnicianDashboard />
            </ProtectedRoute>
          }
        />

        {/* 4. Government Administrator Control Center */}
        <Route
          path="admin"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Preserved Core Feature: Master Analytics Dashboard */}
        <Route
          path="dashboard"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.INSPECTOR]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Preserved Core Feature: Official Inspections Registry */}
        <Route
          path="inspections"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.INSPECTOR]}>
              <Inspections />
            </ProtectedRoute>
          }
        />

        {/* Preserved Core Feature: AI Vision Diagnosis Tool */}
        <Route
          path="ai-analysis"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.INSPECTOR]}>
              <AIAnalysis />
            </ProtectedRoute>
          }
        />

        {/* Preserved Core Feature: Inspection Priority Risk Matrix */}
        <Route
          path="priority"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.INSPECTOR]}>
              <InspectionPriority />
            </ProtectedRoute>
          }
        />

        {/* Preserved Core Feature: Maintenance Management Board */}
        <Route
          path="maintenance"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN]}>
              <Maintenance />
            </ProtectedRoute>
          }
        />

        {/* Preserved Core Feature: Interactive GIS Well Map (Shared across all roles) */}
        <Route
          path="map"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.INSPECTOR, USER_ROLES.TECHNICIAN, USER_ROLES.COMMUNITY]}>
              <MapMonitoring />
            </ProtectedRoute>
          }
        />

        {/* Fallback Catch-All */}
        <Route path="*" element={<RoleRedirector />} />
      </Route>
    </Routes>
  );
}