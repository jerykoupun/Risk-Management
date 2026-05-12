import React, { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  LayoutDashboard,
  PackageOpen,
  Shield,
  Network,
  Wrench,
  LogOut,
  Menu,
  X,
  RotateCcw,
  Database,
  WifiOff,
  Loader2,
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout, isAdmin } = useAuth();
  const { resetAllData, connectionMode } = useData();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const adminNavItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/inventory', label: 'Asset Inventory', icon: PackageOpen },
    { path: '/risk-management', label: 'Risk Management', icon: Shield },
    { path: '/mapping', label: 'Risk Mapping', icon: Network },
    { path: '/maintenance', label: 'Maintenance', icon: Wrench },
  ];

  const technicianNavItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/maintenance', label: 'Maintenance', icon: Wrench },
  ];

  const navItems = isAdmin ? adminNavItems : technicianNavItems;

  const handleReset = () => {
    resetAllData();
    setShowResetConfirm(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigasi Atas */}
      <nav className="bg-white shadow-sm border-b border-gray-200 fixed top-0 left-0 right-0 z-30">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo & Judul */}
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden mr-3 p-2 rounded-lg hover:bg-gray-100"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center mr-3">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">Siladen Resort</h1>
                  <p className="text-xs text-gray-500">Engineering Risk Dashboard</p>
                </div>
              </div>
            </div>

            {/* Informasi Pengguna + Indikator Penyimpanan */}
            <div className="flex items-center gap-3">
              {/* Badge mode koneksi */}
              {connectionMode === 'loading' && (
                <div className="hidden sm:flex items-center gap-1.5 bg-gray-100 border border-gray-200 rounded-lg px-2.5 py-1">
                  <Loader2 className="w-3.5 h-3.5 text-gray-500 animate-spin" />
                  <span className="text-xs text-gray-600 font-medium">Connecting...</span>
                </div>
              )}
              {connectionMode === 'api' && (
                <div className="hidden sm:flex items-center gap-1.5 bg-green-50 border border-green-200 rounded-lg px-2.5 py-1">
                  <Database className="w-3.5 h-3.5 text-green-600" />
                  <span className="text-xs text-green-700 font-medium">MySQL Connected</span>
                </div>
              )}
              {connectionMode === 'offline' && (
                <div className="hidden sm:flex items-center gap-1.5 bg-yellow-50 border border-yellow-200 rounded-lg px-2.5 py-1">
                  <WifiOff className="w-3.5 h-3.5 text-yellow-600" />
                  <span className="text-xs text-yellow-700 font-medium">Offline (localStorage)</span>
                </div>
              )}

              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Bilah Samping */}
      <aside
        className={`fixed top-16 left-0 bottom-0 w-64 bg-white border-r border-gray-200 z-20 transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 flex flex-col`}
      >
        <nav className="p-4 space-y-1 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Reset Data — khusus admin */}
        {isAdmin && (
          <div className="p-4 border-t border-gray-100">
            {!showResetConfirm ? (
              <button
                onClick={() => setShowResetConfirm(true)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset ke Data Awal
              </button>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-xs text-red-700 font-medium mb-2">
                  Hapus semua perubahan & kembali ke data awal?
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleReset}
                    className="flex-1 bg-red-600 text-white text-xs py-1.5 rounded-md hover:bg-red-700 transition-colors"
                  >
                    Ya, Reset
                  </button>
                  <button
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 bg-gray-200 text-gray-700 text-xs py-1.5 rounded-md hover:bg-gray-300 transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Konten Utama */}
      <main className="pt-16 lg:pl-64">
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Overlay Bilah Samping Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-10 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};
