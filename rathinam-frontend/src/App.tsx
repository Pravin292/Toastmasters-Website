import React, { Suspense, lazy, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
const MeetingsPage = lazy(() => import('./pages/MeetingsPage').then((m) => ({ default: m.MeetingsPage })));
const MeetingDetailPage = lazy(() => import('./pages/MeetingDetailPage').then((m) => ({ default: m.MeetingDetailPage })));
const MembersPage = lazy(() => import('./pages/MembersPage').then((m) => ({ default: m.MembersPage })));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const CertificatesPage = lazy(() => import('./pages/CertificatesPage').then((m) => ({ default: m.CertificatesPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const PathwaysPage = lazy(() => import('./pages/PathwaysPage').then((m) => ({ default: m.PathwaysPage })));
const GalleryPage = lazy(() => import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage })));
const ArchivesPage = lazy(() => import('./pages/ArchivesPage').then((m) => ({ default: m.ArchivesPage })));
const ArchiveDetailPage = lazy(() => import('./pages/ArchiveDetailPage').then((m) => ({ default: m.ArchiveDetailPage })));
const WebsiteAdminPage = lazy(() => import('./pages/WebsiteAdminPage').then((m) => ({ default: m.WebsiteAdminPage })));
const RolesSignupsPage = lazy(() => import('./pages/RolesSignupsPage').then((m) => ({ default: m.RolesSignupsPage })));
import { Shell } from './components/layout/AppLayout';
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
  // The decorative moving backdrop is switched off: it carries no information and competes with the content.
  // Set VITE_STAGE_BACKDROP=on at build time to bring it back.
  if (import.meta.env.VITE_STAGE_BACKDROP !== 'on' || pathname.startsWith('/login')) return null;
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

          <Route element={<ProtectedRoute><Shell /></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/meetings" element={<MeetingsPage />} />
            <Route path="/meetings/:id" element={<MeetingDetailPage />} />
            <Route path="/members" element={<MembersPage />} />
            <Route path="/rankings" element={<LeaderboardPage />} />
            <Route path="/pathways" element={<PathwaysPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/archives" element={<ArchivesPage />} />
            <Route path="/archives/:id" element={<ArchiveDetailPage />} />
            <Route path="/signups" element={<RolesSignupsPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/certificates" element={<CertificatesPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/admin" element={<OfficerRoute><AdminPage /></OfficerRoute>} />
            <Route path="/website" element={<OfficerRoute><WebsiteAdminPage /></OfficerRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>}
      </Router>
    </AuthProvider>
  );
};

export default App;
