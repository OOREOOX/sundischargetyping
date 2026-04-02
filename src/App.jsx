import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DischargeForm from './pages/DischargeForm';
import Preview from './pages/Preview';
import AdminPanel from './pages/AdminPanel';
import Templates from './pages/Templates';
import SignatureManager from './pages/SignatureManager';

function AppRoutes() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/discharge/new" element={
          <ProtectedRoute><DischargeForm /></ProtectedRoute>
        } />
        <Route path="/discharge/:id/edit" element={
          <ProtectedRoute><DischargeForm /></ProtectedRoute>
        } />
        <Route path="/discharge/:id/preview" element={
          <ProtectedRoute><Preview /></ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>
        } />
        <Route path="/admin/templates" element={
          <ProtectedRoute roles={['admin']}><Templates /></ProtectedRoute>
        } />
        <Route path="/admin/signatures" element={
          <ProtectedRoute><SignatureManager /></ProtectedRoute>
        } />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
