import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Inventory = lazy(() => import('./pages/Inventory'));
const Billing = lazy(() => import('./pages/Billing'));
const Customers = lazy(() => import('./pages/Customers'));
const Vendors = lazy(() => import('./pages/Vendors'));
const Finance = lazy(() => import('./pages/Finance'));
const Reports = lazy(() => import('./pages/Reports'));
const Admin = lazy(() => import('./pages/Admin'));
const Audit = lazy(() => import('./pages/Audit'));
const Settings = lazy(() => import('./pages/Settings'));
const Scanner = lazy(() => import('./pages/Scanner'));
const PurchaseOrder = lazy(() => import('./pages/PurchaseOrder'));

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center min-h-screen text-sm font-medium animate-pulse" style={{ color: '#64748B' }}>Loading...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function RoleGuard({ children }) {
  const { user } = useAuth();
  if (user?.role === 'super_admin') return <Navigate to="/admin" replace />;
  return children;
}

function SuperAdminGuard({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'super_admin') return <Navigate to="/" replace />;
  return children;
}

function Loading() {
  return <div className="flex items-center justify-center min-h-[400px]"><p className="text-sm font-medium animate-pulse" style={{ color: '#64748B' }}>Loading page...</p></div>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Suspense fallback={<Loading />}><Login /></Suspense>} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Suspense fallback={<Loading />}><Dashboard /></Suspense>} />
        <Route path="inventory" element={<Suspense fallback={<Loading />}><RoleGuard><Inventory /></RoleGuard></Suspense>} />
        <Route path="scanner" element={<Suspense fallback={<Loading />}><RoleGuard><Scanner /></RoleGuard></Suspense>} />
        <Route path="billing" element={<Suspense fallback={<Loading />}><RoleGuard><Billing /></RoleGuard></Suspense>} />
        <Route path="customers" element={<Suspense fallback={<Loading />}><RoleGuard><Customers /></RoleGuard></Suspense>} />
        <Route path="vendors" element={<Suspense fallback={<Loading />}><RoleGuard><Vendors /></RoleGuard></Suspense>} />
        <Route path="vendors/po" element={<Suspense fallback={<Loading />}><RoleGuard><PurchaseOrder /></RoleGuard></Suspense>} />
        <Route path="finance" element={<Suspense fallback={<Loading />}><RoleGuard><Finance /></RoleGuard></Suspense>} />
        <Route path="reports" element={<Suspense fallback={<Loading />}><RoleGuard><Reports /></RoleGuard></Suspense>} />
        <Route path="audit" element={<Suspense fallback={<Loading />}><RoleGuard><Audit /></RoleGuard></Suspense>} />
        <Route path="settings" element={<Suspense fallback={<Loading />}><RoleGuard><Settings /></RoleGuard></Suspense>} />
        <Route path="admin" element={<Suspense fallback={<Loading />}><SuperAdminGuard><Admin /></SuperAdminGuard></Suspense>} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
