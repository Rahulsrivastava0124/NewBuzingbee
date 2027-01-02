import { lazy, Suspense } from "react";
import { Navigate, Route, RouterProvider, Routes, createBrowserRouter, useOutletContext } from "react-router-dom";
import Login from "./pages/Login";
import ErrorBoundary from "./components/ErrorBoundary";
import { LoadingState } from "./components/common";
import { authHelper, hasAccess } from "./services/api";

const Shell = lazy(() => import("./components/Shell"));
const Leads = lazy(() => import("./pages/crm/Leads"));
const Reports = lazy(() => import("./pages/crm/Reports"));
const LeadDetail = lazy(() => import("./pages/crm/LeadDetail"));
const Devices = lazy(() => import("./pages/crm/Devices"));
const DeviceDetail = lazy(() => import("./pages/crm/DeviceDetail"));
const Telecallers = lazy(() => import("./pages/crm/Telecallers"));
const TelecallerDetail = lazy(() => import("./pages/crm/TelecallerDetail"));
const Team = lazy(() => import("./pages/Team"));
const Plan = lazy(() => import("./pages/Plan"));
const LeadAds = lazy(() => import("./pages/LeadAds"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Integrations = lazy(() => import("./pages/Integrations"));
const WhatsApp = lazy(() => import("./pages/WhatsApp"));
const Campaigns = lazy(() => import("./pages/Campaigns"));
const CampaignReport = lazy(() => import("./pages/campaigns/CampaignReport"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

// Signed in: the page. Signed out: the sign-in page.
const Private = ({ children }) => (authHelper.isAuthenticated() ? children : <Navigate to="/login" replace />);
const PublicOnly = ({ children }) => (authHelper.isAuthenticated() ? <Navigate to="/dashboard" replace /> : children);

// The first page their role has
function Start() {
  const { admin } = useOutletContext();
  const [, to] = [
    ["leads.read", "home"],
    ["telecallers.read", "crm/telecallers"],
    ["devices.read", "crm/devices"],
    ["whatsapp.read", "whatsapp?tab=number"],
    ["team.read", "team"],
  ].find(([permission]) => hasAccess(admin, permission)) || [null, "settings"];
  return <Navigate to={`/dashboard/${to}`} replace />;
}

function Pages() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          {/* its graphs are on the dashboard; old links still work */}
          <Route path="/dashboard/analytics" element={<Navigate to="/dashboard/home" replace />} />
          <Route path="/dashboard" element={<Private><Shell /></Private>}>
            <Route index element={<Start />} />
            <Route path="home" element={<Dashboard />} />
            <Route path="crm/leads" element={<Leads />} />
            <Route path="crm/leads/:id" element={<LeadDetail />} />
            <Route path="crm/telecallers" element={<Telecallers />} />
            <Route path="crm/telecallers/:id" element={<TelecallerDetail />} />
            <Route path="crm/devices" element={<Devices />} />
            <Route path="crm/devices/:id" element={<DeviceDetail />} />
            <Route path="crm/reports" element={<Reports />} />
            <Route path="lead-ads" element={<LeadAds />} />
            <Route path="integrations/forms" element={<Integrations key="form" kind="form" />} />
            <Route path="integrations/api" element={<Integrations key="api" kind="api" />} />
            <Route path="whatsapp" element={<WhatsApp />} />
            <Route path="campaigns" element={<Campaigns />} />
            <Route path="campaigns/:id" element={<CampaignReport />} />
            <Route path="team" element={<Team />} />
            <Route path="plan" element={<Plan />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

// This kind of router can ask before someone leaves a page (useBlocker, settings/crmShared.jsx)
const router = createBrowserRouter([{ path: "*", element: <Pages /> }]);

export default function App() {
  return <RouterProvider router={router} />;
}
