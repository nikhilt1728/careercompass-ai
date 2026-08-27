import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./auth/ProtectedRoute.jsx";
import { AppLayout } from "./layouts/AppLayout.jsx";

const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx").then((module) => ({ default: module.DashboardPage })));
const LandingPage = lazy(() => import("./pages/LandingPage.jsx").then((module) => ({ default: module.LandingPage })));
const LoginPage = lazy(() => import("./pages/LoginPage.jsx").then((module) => ({ default: module.LoginPage })));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx").then((module) => ({ default: module.NotFoundPage })));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx").then((module) => ({ default: module.ProfilePage })));
const RegisterPage = lazy(() => import("./pages/RegisterPage.jsx").then((module) => ({ default: module.RegisterPage })));
const IntegrationsPage = lazy(() => import("./pages/IntegrationsPage.jsx").then((module) => ({ default: module.IntegrationsPage })));
const DocumentsPage = lazy(() => import("./pages/DocumentsPage.jsx").then((module) => ({ default: module.DocumentsPage })));
const SkillsPage = lazy(() => import("./pages/SkillsPage.jsx").then((module) => ({ default: module.SkillsPage })));
const JobAnalysisPage = lazy(() => import("./pages/JobAnalysisPage.jsx").then((module) => ({ default: module.JobAnalysisPage })));
const GuidancePage = lazy(() => import("./pages/GuidancePage.jsx").then((module) => ({ default: module.GuidancePage })));
const ReadinessPage = lazy(() => import("./pages/ReadinessPage.jsx").then((module) => ({ default: module.ReadinessPage })));
const PortfolioEditorPage = lazy(() => import("./pages/PortfolioEditorPage.jsx").then((module) => ({ default: module.PortfolioEditorPage })));
const PublicPortfolioPage = lazy(() => import("./pages/PublicPortfolioPage.jsx").then((module) => ({ default: module.PublicPortfolioPage })));

export default function App() {
  return (
    <Suspense fallback={<main className="grid min-h-[65vh] place-items-center text-sm font-semibold text-muted">Loading CareerCompass…</main>}><Routes>
      <Route path="p/:slug" element={<PublicPortfolioPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="integrations" element={<IntegrationsPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="skills" element={<SkillsPage />} />
          <Route path="jobs" element={<JobAnalysisPage />} />
          <Route path="guidance" element={<GuidancePage />} />
          <Route path="readiness" element={<ReadinessPage />} />
          <Route path="portfolio" element={<PortfolioEditorPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes></Suspense>
  );
}
