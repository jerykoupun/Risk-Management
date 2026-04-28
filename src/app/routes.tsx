import { createBrowserRouter } from 'react-router';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { AssetInventory } from './pages/AssetInventory';
import { RiskManagement } from './pages/RiskManagement';
import { RiskMapping } from './pages/RiskMapping';
import { Maintenance } from './pages/Maintenance';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Layout>
          <Dashboard />
        </Layout>
      </ProtectedRoute>
    ),
  },
  {
    path: '/inventory',
    element: (
      <ProtectedRoute adminOnly>
        <Layout>
          <AssetInventory />
        </Layout>
      </ProtectedRoute>
    ),
  },
  {
    path: '/risk-management',
    element: (
      <ProtectedRoute adminOnly>
        <Layout>
          <RiskManagement />
        </Layout>
      </ProtectedRoute>
    ),
  },
  {
    path: '/mapping',
    element: (
      <ProtectedRoute adminOnly>
        <Layout>
          <RiskMapping />
        </Layout>
      </ProtectedRoute>
    ),
  },
  {
    path: '/maintenance',
    element: (
      <ProtectedRoute>
        <Layout>
          <Maintenance />
        </Layout>
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-6xl font-bold text-gray-900">404</h1>
          <p className="text-gray-600 mt-2">Page not found</p>
          <a href="/" className="text-blue-600 hover:underline mt-4 inline-block">
            Return to Dashboard
          </a>
        </div>
      </div>
    ),
  },
]);
