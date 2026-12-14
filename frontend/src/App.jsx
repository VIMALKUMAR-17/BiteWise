
import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { PublicOnly, RequireAuth } from "./components/RouteGuards";
import { FullPageLoader } from "./components/FullPageMessage";
import AppLayout from "./layouts/AppLayout";
import AuthLayout from "./layouts/AuthLayout";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import OnboardingPage from "./pages/OnboardingPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import StatusPage from "./pages/StatusPage";

// Load feature pages only when needed.
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const ScannerPage = lazy(() => import("./pages/ScannerPage"));
const DiaryPage = lazy(() => import("./pages/DiaryPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const TrackingPage = lazy(() => import("./pages/TrackingPage"));
const AssistantPage = lazy(() => import("./pages/AssistantPage"));

export default function App() {
  return (
    <Routes>
      {/* Public landing page */}
      <Route path="/" element={<LandingPage />} />

      <Route path="/status" element={<StatusPage />} />

      {/* Login and registration */}
      <Route element={<PublicOnly><AuthLayout /></PublicOnly>}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Onboarding */}
      <Route
        path="/onboarding"
        element={
          <RequireAuth mode="onboarding">
            <OnboardingPage />
          </RequireAuth>
        }
      />

      {/* Protected application */}
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route
          path="/dashboard"
          element={<Suspense fallback={<FullPageLoader />}><DashboardPage /></Suspense>}
        />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/scanner" element={<Suspense fallback={<FullPageLoader />}><ScannerPage /></Suspense>} />
        <Route path="/diary" element={<Suspense fallback={<FullPageLoader />}><DiaryPage /></Suspense>} />
        <Route path="/analytics" element={<Suspense fallback={<FullPageLoader />}><AnalyticsPage /></Suspense>} />
        <Route path="/tracking" element={<Suspense fallback={<FullPageLoader />}><TrackingPage /></Suspense>} />
        <Route path="/assistant" element={<Suspense fallback={<FullPageLoader />}><AssistantPage /></Suspense>} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
