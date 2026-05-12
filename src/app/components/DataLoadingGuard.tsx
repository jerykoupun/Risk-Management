/**
 * DataLoadingGuard
 * Menampilkan layar loading saat pengambilan awal dari API MySQL belum selesai.
 * Mencegah komponen ditampilkan dengan data statis/kosong sebelum data DB tersedia.
 */
import React from 'react';
import { Database, Wifi, Loader2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';

interface Props {
  children: React.ReactNode;
}

export const DataLoadingGuard: React.FC<Props> = ({ children }) => {
  const { user } = useAuth();
  const { connectionMode, isLoadingData } = useData();

  // Hanya tampilkan loading saat mode API sedang mengambil data — offline langsung tampil
  if (user && (connectionMode === 'loading' || (connectionMode === 'api' && isLoadingData))) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          {/* Ikon animasi */}
          <div className="relative inline-flex items-center justify-center mb-6">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center">
              <Database className="w-10 h-10 text-blue-600" />
            </div>
            <div className="absolute -top-1 -right-1 w-7 h-7 bg-white rounded-full border-2 border-blue-200 flex items-center justify-center">
              <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
            </div>
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-1">
            Memuat Data dari MySQL
          </h2>
          <p className="text-gray-500 text-sm mb-6 max-w-xs mx-auto">
            {connectionMode === 'loading'
              ? 'Mendeteksi koneksi backend...'
              : 'Mengambil data dari database siladen_risk_db...'}
          </p>

          {/* Langkah progres */}
          <div className="flex flex-col gap-2 text-left bg-white border border-gray-200 rounded-xl p-4 max-w-xs mx-auto">
            {[
              { label: 'Health check backend', done: connectionMode !== 'loading' },
              { label: 'Assets & Inventori', done: false },
              { label: 'Vulnerabilities & Threats', done: false },
              { label: 'Controls & Mappings', done: false },
              { label: 'Maintenance & Audit logs', done: false },
            ].map(({ label, done }, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                  done ? 'bg-green-500' : 'bg-gray-200'
                }`}>
                  {done ? (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <Loader2 className="w-2.5 h-2.5 text-gray-400 animate-spin" />
                  )}
                </div>
                <span className={done ? 'text-green-700' : 'text-gray-500'}>{label}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gray-400">
            <Wifi className="w-3.5 h-3.5" />
            <span>Menghubungkan ke localhost:3001</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
