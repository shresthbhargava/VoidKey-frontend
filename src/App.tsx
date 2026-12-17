import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { OAuthCallbackPage } from './pages/OAuthCallbackPage';
import { DashboardPage } from './pages/DashboardPage';
import { FormBuilderPage } from './pages/FormBuilderPage';
import { PublicFormPage } from './pages/PublicFormPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5000,
    },
  },
});

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/auth" replace />;
};

const StandardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-canvas text-[#18181B] flex flex-col justify-between selection:bg-[#CC4A33] selection:text-white">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

const WorkbenchLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-canvas text-[#18181B] flex flex-col selection:bg-[#CC4A33] selection:text-white">
    <Navbar />
    <main className="flex-1 flex flex-col">{children}</main>
  </div>
);

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Landing Page */}
            <Route
              path="/"
              element={
                <StandardLayout>
                  <LandingPage />
                </StandardLayout>
              }
            />

            {/* Auth Page */}
            <Route
              path="/auth"
              element={
                <WorkbenchLayout>
                  <AuthPage />
                </WorkbenchLayout>
              }
            />

            {/* OAuth Callback Handler */}
            <Route
              path="/oauth-callback"
              element={
                <WorkbenchLayout>
                  <OAuthCallbackPage />
                </WorkbenchLayout>
              }
            />

            {/* Protected Dashboard */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <DashboardPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Protected Form Builder Workbench */}
            <Route
              path="/builder/:id"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <FormBuilderPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Distraction-Free Public Submission Views */}
            <Route path="/f/:id" element={<PublicFormPage />} />
            <Route path="/form/:id" element={<PublicFormPage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
