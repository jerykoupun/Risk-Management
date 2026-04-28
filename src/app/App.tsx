import { RouterProvider } from 'react-router';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { DataLoadingGuard } from './components/DataLoadingGuard';
import { router } from './routes';
import { Toaster } from './components/ui/sonner';

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <DataLoadingGuard>
          <RouterProvider router={router} />
          <Toaster />
        </DataLoadingGuard>
      </DataProvider>
    </AuthProvider>
  );
}