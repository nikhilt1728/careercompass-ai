import { Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./auth/ProtectedRoute.jsx";
import { AppLayout } from "./layouts/AppLayout.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { LandingPage } from "./pages/LandingPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { ProfilePage } from "./pages/ProfilePage.jsx";
import { RegisterPage } from "./pages/RegisterPage.jsx";
import { IntegrationsPage } from "./pages/IntegrationsPage.jsx";
import { DocumentsPage } from "./pages/DocumentsPage.jsx";
import { SkillsPage } from "./pages/SkillsPage.jsx";
import { JobAnalysisPage } from "./pages/JobAnalysisPage.jsx";
import { GuidancePage } from "./pages/GuidancePage.jsx";

export default function App() {
  return (
    <Routes>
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
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
