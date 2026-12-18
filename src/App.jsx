import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './components/Pages/HomePage';
import HowItWorksPage from './components/Pages/HowItWorksPage';
import FindRidePage from './components/Pages/FindRidePage';
import MyRidesPage from './components/Pages/MyRidesPage';
import DriverView from './components/DriverView/DriverView';
import AdminView from './components/AdminView/AdminView';
import LandingAuthPage from './components/Pages/LandingAuthPage';
import FleetMakesPage from './components/Pages/FleetMakesPage';
import AuthModal from './components/AuthModal';
import GoogleApiKeyModal from './components/GoogleApiKeyModal';
import { getStoredGoogleApiKey, setStoredGoogleApiKey } from './services/storage';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';

const PAGE_TO_PATH = {
  home: '/',
  'find-a-ride': '/find-a-ride',
  'fleet-makes': '/fleet',
  'how-it-works': '/how-it-works',
  'my-rides': '/my-rides',
  account: '/account',
  driver: '/driver',
  admin: '/admin',
  login: '/login',
  register: '/register'
};

const PATH_TO_PAGE = {
  '/': 'home',
  '/find-a-ride': 'find-a-ride',
  '/fleet': 'fleet-makes',
  '/fleet-makes': 'fleet-makes',
  '/how-it-works': 'how-it-works',
  '/my-rides': 'my-rides',
  '/account': 'account',
  '/driver': 'driver',
  '/admin': 'admin',
  '/login': 'login',
  '/register': 'register'
};

const PROTECTED_PAGES = new Set(['find-a-ride', 'my-rides', 'account', 'driver', 'admin']);

function resolvePageFromUrl() {
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_PAGE[cleanPath] || 'home';
}

export default function App() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const { showToast } = useToast();

  const [activePage, setActivePage] = useState(() => resolvePageFromUrl());
  const [postAuthRedirect, setPostAuthRedirect] = useState(null);
  const [selectedVehicleMake, setSelectedVehicleMake] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [googleApiKey, setGoogleApiKey] = useState(() => getStoredGoogleApiKey());
  const [mapProvider, setMapProvider] = useState('leaflet');

  const navigateTo = useCallback((page, options = {}) => {
    const resolvedPage = PAGE_TO_PATH[page] ? page : 'home';
    const targetPath = PAGE_TO_PATH[resolvedPage] || '/';

    if (!options.replace && window.location.pathname !== targetPath) {
      window.history.pushState({ page: resolvedPage }, '', targetPath);
    } else if (options.replace && window.location.pathname !== targetPath) {
      window.history.replaceState({ page: resolvedPage }, '', targetPath);
    }

    setActivePage(resolvedPage);
    if (options.scroll !== false) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActivePage(resolvePageFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onExpired = () => {
      showToast('Your session expired or was signed out. Please sign in again.', 'info');
      if (PROTECTED_PAGES.has(activePage)) {
        setPostAuthRedirect(activePage);
        navigateTo('login', { replace: true });
      }
    };
    window.addEventListener('skypool:session-expired', onExpired);
    return () => window.removeEventListener('skypool:session-expired', onExpired);
  }, [activePage, navigateTo, showToast]);

  const openAuth = (mode = 'login', redirectPage = null) => {
    if (redirectPage) setPostAuthRedirect(redirectPage);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleNavigate = (page) => {
    if (!isAuthenticated && PROTECTED_PAGES.has(page)) {
      setPostAuthRedirect(page);
      showToast('Please sign in to access your SkyPool portal.', 'info');
      navigateTo('login');
      return;
    }
    navigateTo(page);
  };

  const handleSelectVehicleMake = (make) => {
    setSelectedVehicleMake(make);
    if (!isAuthenticated) {
      setPostAuthRedirect('find-a-ride');
      showToast('Sign in to complete your booking with your selected cab.', 'info');
      navigateTo('login');
      return;
    }
    navigateTo('find-a-ride');
  };

  const handleLoginSuccess = (authenticatedUser) => {
    if (postAuthRedirect && postAuthRedirect !== 'login' && postAuthRedirect !== 'register') {
      const dest = postAuthRedirect;
      setPostAuthRedirect(null);
      navigateTo(dest, { replace: true });
      return;
    }
    if (authenticatedUser?.role === 'admin') {
      navigateTo('admin', { replace: true });
    } else if (authenticatedUser?.role === 'driver') {
      navigateTo('driver', { replace: true });
    } else if (activePage === 'login' || activePage === 'register') {
      navigateTo('find-a-ride', { replace: true });
    }
  };

  const handleLogout = async () => {
    await logout();
    setPostAuthRedirect(null);
    showToast('You have been signed out securely.', 'info');
    if (PROTECTED_PAGES.has(activePage)) {
      navigateTo('home', { replace: true });
    }
  };

  const handleSaveGoogleApiKey = (newKey) => {
    setStoredGoogleApiKey(newKey);
    setGoogleApiKey(newKey);
    if (newKey.trim().length > 0) {
      setMapProvider('google');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-800 flex items-center justify-center font-sans">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-sky-200 border-t-sky-600 rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-semibold">Checking your SkyPool session...</p>
        </div>
      </div>
    );
  }

  // Dedicated Auth Portal Routes or Protected Route Gate
  if (
    activePage === 'login' ||
    activePage === 'register' ||
    (!isAuthenticated && PROTECTED_PAGES.has(activePage))
  ) {
    if (isAuthenticated && (activePage === 'login' || activePage === 'register')) {
      const defaultTarget = user?.role === 'admin' ? 'admin' : user?.role === 'driver' ? 'driver' : 'home';
      navigateTo(postAuthRedirect || defaultTarget, { replace: true, scroll: false });
      return null;
    }

    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-900 flex flex-col font-sans">
        <LandingAuthPage
          initialTab={activePage === 'register' ? 'signup' : 'login'}
          redirectNotice={
            PROTECTED_PAGES.has(activePage)
              ? `Sign in required to access ${activePage.replace('-', ' ')}.`
              : postAuthRedirect
              ? `Sign in to continue to ${postAuthRedirect.replace('-', ' ')}.`
              : ''
          }
          onBackHome={() => {
            setPostAuthRedirect(null);
            navigateTo('home');
          }}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-slate-50 to-white text-slate-900 flex flex-col font-sans selection:bg-sky-600 selection:text-white">
      <Header
        activePage={activePage}
        onNavigate={handleNavigate}
        activeFlight={user?.flightNumber || '6E 204'}
        isAuthenticated={isAuthenticated}
        user={user}
        onOpenAuthModal={openAuth}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            onSelectMake={handleSelectVehicleMake}
          />
        )}

        {activePage === 'fleet-makes' && (
          <FleetMakesPage
            onNavigate={handleNavigate}
            onSelectVehicleMake={handleSelectVehicleMake}
          />
        )}

        {activePage === 'how-it-works' && (
          <HowItWorksPage onNavigate={handleNavigate} />
        )}

        {activePage === 'find-a-ride' && (
          <FindRidePage
            googleApiKey={googleApiKey}
            mapProvider={mapProvider}
            onOpenAuthModal={openAuth}
            onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
            selectedVehicleMake={selectedVehicleMake}
            onClearVehicleMake={() => setSelectedVehicleMake(null)}
            onNavigate={handleNavigate}
          />
        )}

        {(activePage === 'my-rides' || activePage === 'account') && (
          <MyRidesPage
            initialTab={activePage === 'account' ? 'profile' : 'rides'}
            onNavigate={handleNavigate}
            onOpenAuthModal={openAuth}
          />
        )}

        {activePage === 'driver' && (
          <DriverView
            mapProvider={mapProvider}
            googleApiKey={googleApiKey}
            onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
            onOpenAuthModal={openAuth}
          />
        )}

        {activePage === 'admin' && (
          <AdminView onOpenAuthModal={openAuth} />
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      <GoogleApiKeyModal
        isOpen={apiKeyModalOpen}
        onClose={() => setApiKeyModalOpen(false)}
        currentKey={googleApiKey}
        onSaveKey={handleSaveGoogleApiKey}
        mapProvider={mapProvider}
        onToggleProvider={(provider) => setMapProvider(provider)}
      />

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
