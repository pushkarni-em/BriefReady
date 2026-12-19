import { useEffect } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';

import Header from './components/Header.jsx';
import ScrollManager from './components/ScrollManager.jsx';

import LandingPage from './pages/LandingPage.jsx';
import CreateBriefPage from './pages/CreateBriefPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import HowItWorksPage from './pages/HowItWorksPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import PublicSharePage from './pages/PublicSharePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

import { useAuth } from './context/AuthContext.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="auth-loading">Checking your session…</div>;
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return children;
}

export default function App() {
  const location = useLocation();

  // Identify the public client review page.
  const isPublicReview = location.pathname.startsWith('/review/');

  // Keep the existing theme available even when Header is hidden.
  useEffect(() => {
    const savedTheme =
      localStorage.getItem('briefready.theme') || 'light';

    document.documentElement.setAttribute(
      'data-theme',
      savedTheme
    );
  }, []);

  return (
    <div className={`app ${isPublicReview ? 'app--public-review' : ''}`}>

      {/* Hide developer navigation on client review pages */}
      {!isPublicReview && (
        <a className="skip-link" href="#main">
          Skip to content
        </a>
      )}

      <ScrollManager />

      {/* Developer sidebar only */}
      {!isPublicReview && <Header />}

      <main
        id="main"
        className="app__main"
        tabIndex={-1}
      >
        <Routes>
          <Route
            path="/"
            element={<LandingPage />}
          />

          <Route
            path="/login"
            element={<LoginPage />}
          />

          <Route
            path="/signup"
            element={<SignupPage />}
          />

          <Route
            path="/create"
            element={
              <ProtectedRoute>
                <CreateBriefPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/results"
            element={
              <ProtectedRoute>
                <ResultsPage />
              </ProtectedRoute>
            }
          />

          {/* Public client review - no developer sidebar */}
          <Route
            path="/review/:token"
            element={<PublicSharePage />}
          />

          <Route
            path="/how-it-works"
            element={<HowItWorksPage />}
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={<NotFoundPage />}
          />
        </Routes>
      </main>
    </div>
  );
}