import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { FullPageLoader } from "./components/FullPageMessage";
import { PublicOnly, RequireAuth } from "./components/RouteGuards";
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

const ROUTE_TITLES = {
  "/": "BiteWise · Snap • Track • Thrive",
  "/status": "System Status · BiteWise",
  "/login": "Log In · BiteWise",
  "/register": "Create Account · BiteWise",
  "/onboarding": "Set Up Your Profile · BiteWise",
  "/dashboard": "Dashboard · BiteWise",
  "/profile": "Your Profile · BiteWise",
  "/scanner": "AI Food Scanner · BiteWise",
  "/diary": "Food Diary · BiteWise",
  "/analytics": "Nutrition Analytics · BiteWise",
  "/tracking": "Weight & Water Tracking · BiteWise",
  "/assistant": "AI Nutrition Assistant · BiteWise",
};

function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] ?? "Page Not Found · BiteWise";
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <RouteTitle />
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
    </>
  );
}
