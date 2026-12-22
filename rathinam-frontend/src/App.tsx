import React, { Suspense, lazy, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { MeetingsPage } from './pages/MeetingsPage';
import { MeetingDetailPage } from './pages/MeetingDetailPage';
import { MembersPage } from './pages/MembersPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AdminPage } from './pages/AdminPage';
import { WebsiteAdminPage } from './pages/WebsiteAdminPage';
import { PathwaysPage } from './pages/PathwaysPage';
import { GalleryPage } from './pages/GalleryPage';
import { ArchivesPage } from './pages/ArchivesPage';
import { ArchiveDetailPage } from './pages/ArchiveDetailPage';
import { RolesSignupsPage } from './pages/RolesSignupsPage';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { shouldShowWelcome } from './components/stage/welcomeSeen';
import { Boundary } from './components/stage/Boundary';
import { hasWebGL } from './components/stage/webgl';

// The 3D scenes load on demand, so the login page and the rest of the app do not wait for the 3D library.
const Welcome3D = lazy(() => import('./components/stage/Welcome3D'));
const WelcomeFallback = lazy(() => import('./components/stage/WelcomeFallback'));
const StageBackdrop = lazy(() => import('./components/stage/StageBackdrop'));

/** The moving 3D background shows on every signed-in page, never on the login page. */
const BackdropGate: React.FC = () => {
  const { pathname } = useLocation();
  if (pathname.startsWith('/login')) return null;
  return (
    <Boundary>
      <Suspense fallback={null}>
        <StageBackdrop />
      </Suspense>
    </Boundary>
  );
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const OfficerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isOfficer, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!isOfficer) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  // The 3D welcome plays first, then the login page (or the dashboard, for someone already signed in) appears.
  const [welcome, setWelcome] = useState(shouldShowWelcome);
  // Nothing of the app is drawn behind the opening: no login page flashing through, and no second 3D scene stealing frames.
  // The app mounts the moment the flight ends, underneath the opening's final fade.
  const [revealed, setRevealed] = useState(!welcome);
  const reveal = () => setRevealed(true);
  return (
    <AuthProvider>
      <Router>
        {welcome && (
          <Suspense fallback={<div style={{ position: 'fixed', inset: 0, background: '#05070d', zIndex: 9999 }} />}>
            {hasWebGL() ? (
              <Boundary fallback={<WelcomeFallback onReveal={reveal} onDone={() => setWelcome(false)} />}>
                <Welcome3D onReveal={reveal} onDone={() => setWelcome(false)} />
              </Boundary>
            ) : (
              <WelcomeFallback onReveal={reveal} onDone={() => setWelcome(false)} />
            )}
          </Suspense>
        )}
        {revealed && <BackdropGate />}
        {revealed && <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/meetings" element={<ProtectedRoute><MeetingsPage /></ProtectedRoute>} />
          <Route path="/meetings/:id" element={<ProtectedRoute><MeetingDetailPage /></ProtectedRoute>} />
          <Route path="/members" element={<ProtectedRoute><MembersPage /></ProtectedRoute>} />
          <Route path="/rankings" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />
          <Route path="/pathways" element={<ProtectedRoute><PathwaysPage /></ProtectedRoute>} />
          <Route path="/gallery" element={<ProtectedRoute><GalleryPage /></ProtectedRoute>} />
          <Route path="/archives" element={<ProtectedRoute><ArchivesPage /></ProtectedRoute>} />
          <Route path="/archives/:id" element={<ProtectedRoute><ArchiveDetailPage /></ProtectedRoute>} />
          <Route path="/signups" element={<ProtectedRoute><RolesSignupsPage /></ProtectedRoute>} />
          <Route path="/achievements" element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
          <Route path="/certificates" element={<ProtectedRoute><CertificatesPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><OfficerRoute><AdminPage /></OfficerRoute></ProtectedRoute>} />
          <Route path="/website" element={<ProtectedRoute><OfficerRoute><WebsiteAdminPage /></OfficerRoute></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>}
      </Router>
    </AuthProvider>
  );
};

export default App;
