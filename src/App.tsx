import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './components/AuthProvider';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { PublicVehiclePage } from './pages/PublicVehiclePage';
import { ShowroomHomePage } from './pages/ShowroomHomePage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<ShowroomHomePage />} />
            <Route path="/v/:vehicleId" element={<PublicVehiclePage />} />
            <Route path="/admin" element={<AdminPortalPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
