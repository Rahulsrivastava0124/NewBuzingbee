import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Navigate, Route, Routes, useOutletContext } from "react-router-dom";
import Login from "./pages/Login";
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
const Analytics = lazy(() => import("./pages/Analytics"));
const Team = lazy(() => import("./pages/Team"));
const Plan = lazy(() => import("./pages/Plan"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

// Signed in: the page. Signed out: the sign-in page.
const Private = ({ children }) => (authHelper.isAuthenticated() ? children : <Navigate to="/login" replace />);
const PublicOnly = ({ children }) => (authHelper.isAuthenticated() ? <Navigate to="/dashboard" replace /> : children);

// The first page their role has
function Start() {
  const { admin } = useOutletContext();
  const [, to] = [
    ["leads.read", "crm/leads"],
    ["telecallers.read", "crm/telecallers"],
    ["devices.read", "crm/devices"],
    ["team.read", "team"],
  ].find(([permission]) => hasAccess(admin, permission)) || [null, "settings"];
  return <Navigate to={`/dashboard/${to}`} replace />;
}

export default function App() {
  return (
    <Router>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
          <Route path="/dashboard" element={<Private><Shell /></Private>}>
            <Route index element={<Start />} />
            <Route path="crm/leads" element={<Leads />} />
            <Route path="crm/leads/:id" element={<LeadDetail />} />
            <Route path="crm/telecallers" element={<Telecallers />} />
            <Route path="crm/telecallers/:id" element={<TelecallerDetail />} />
            <Route path="crm/devices" element={<Devices />} />
            <Route path="crm/devices/:id" element={<DeviceDetail />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="crm/reports" element={<Reports />} />
            <Route path="team" element={<Team />} />
            <Route path="plan" element={<Plan />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
