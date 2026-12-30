import { lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import { authHelper } from "./services/api";
import { LoadingState } from "./components/common";

const DashboardHome = lazy(() => import("./pages/DashboardHome"));
const BlogList = lazy(() => import("./pages/BlogList"));
const BlogForm = lazy(() => import("./pages/BlogForm"));
const BlogDetails = lazy(() => import("./pages/BlogDetails"));
const CaseStudyList = lazy(() => import("./pages/CaseStudyList"));
const CaseStudyForm = lazy(() => import("./pages/CaseStudyForm"));
const Analytics = lazy(() => import("./pages/Analytics"));
const TrafficPage = lazy(() => import("./pages/TrafficPage"));
const Companies = lazy(() => import("./pages/companies/Companies"));
const NewCompany = lazy(() => import("./pages/companies/NewCompany"));
const CompanyPage = lazy(() => import("./pages/companies/CompanyPage"));
const CompanyBills = lazy(() => import("./pages/companies/CompanyBills"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const Enquiries = lazy(() => import("./pages/Enquiries"));
const Clients = lazy(() => import("./pages/finance/Clients"));
const ClientLedger = lazy(() => import("./pages/finance/ClientLedger"));
const ClientForm = lazy(() => import("./pages/finance/ClientForm"));
const Invoices = lazy(() => import("./pages/finance/Invoices"));
const InvoiceForm = lazy(() => import("./pages/finance/InvoiceForm"));
const InvoiceDetails = lazy(() => import("./pages/finance/InvoiceDetails"));
const WalletLedger = lazy(() => import("./pages/finance/WalletLedger"));
const Expenses = lazy(() => import("./pages/finance/Expenses"));
const Loans = lazy(() => import("./pages/finance/Loans"));
const Users = lazy(() => import("./pages/Users"));
const UserWallet = lazy(() => import("./pages/finance/UserWallet"));
const Permissions = lazy(() => import("./pages/Permissions"));
const Leads = lazy(() => import("./pages/crm/Leads"));
const LeadDetail = lazy(() => import("./pages/crm/LeadDetail"));
const Devices = lazy(() => import("./pages/crm/Devices"));
const Telecallers = lazy(() => import("./pages/crm/Telecallers"));
const TelecallerDetail = lazy(() => import("./pages/crm/TelecallerDetail"));
const DeviceDetail = lazy(() => import("./pages/crm/DeviceDetail"));

function PrivateRoute({ children }) {
  return authHelper.isAuthenticated() ? (
    children
  ) : (
    <Navigate to="/login" replace />
  );
}

// Checked on every render, not once at startup: after a sign-out the login page
// must not bounce back to the dashboard (that caused an endless redirect loop)
function PublicOnlyRoute({ children }) {
  return authHelper.isAuthenticated() ? <Navigate to="/dashboard" replace /> : children;
}

function RootRedirect() {
  return <Navigate to={authHelper.isAuthenticated() ? "/dashboard" : "/login"} replace />;
}

function App() {

  return (
    <Router>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <Login />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          >
            <Route index element={<DashboardHome />} />
            <Route path="blogs" element={<BlogList />} />
            <Route path="blog/:id" element={<BlogDetails />} />
            <Route path="create-blog" element={<BlogForm />} />
            <Route
              path="add-blog"
              element={<Navigate to="/dashboard/create-blog" replace />}
            />
            <Route path="edit-blog/:id" element={<BlogForm />} />
            <Route path="case-studies" element={<CaseStudyList />} />
            <Route path="create-case-study" element={<CaseStudyForm />} />
            <Route path="edit-case-study/:id" element={<CaseStudyForm />} />
            <Route path="traffic" element={<Analytics />} />
            <Route path="traffic/visits" element={<TrafficPage />} />
            <Route path="companies" element={<Companies />} />
            <Route path="companies/new" element={<NewCompany />} />
            <Route path="companies/bills" element={<CompanyBills />} />
            <Route path="companies/analytics" element={<Navigate to="/dashboard/companies" replace />} />
            <Route path="companies/:id" element={<CompanyPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="enquiries" element={<Enquiries />} />
            {/* Finance overview now lives on the main dashboard */}
            <Route path="finance" element={<Navigate to="/dashboard" replace />} />
            <Route path="finance/clients" element={<Clients />} />
            <Route path="finance/clients/new" element={<ClientForm />} />
            <Route path="finance/clients/:id" element={<ClientLedger />} />
            <Route path="finance/clients/:id/edit" element={<ClientForm />} />
            <Route path="finance/invoices" element={<Invoices />} />
            <Route path="finance/invoices/new" element={<InvoiceForm />} />
            <Route path="finance/invoices/:id" element={<InvoiceDetails />} />
            <Route path="finance/invoices/:id/edit" element={<InvoiceForm />} />
            <Route path="finance/wallet" element={<WalletLedger />} />
            <Route path="finance/expenses" element={<Expenses />} />
            <Route path="finance/loans" element={<Loans />} />
            <Route path="users" element={<Users />} />
            <Route path="users/:id/wallet" element={<UserWallet />} />
            <Route path="permissions" element={<Permissions />} />
            <Route path="crm/leads" element={<Leads />} />
            <Route path="crm/leads/:id" element={<LeadDetail />} />
            <Route path="crm/pipeline" element={<Navigate to="/dashboard/crm/leads?layout=board" replace />} />
            <Route path="crm/devices" element={<Devices />} />
            {/* old address of the app page: now the download icon in the top bar */}
            <Route path="crm/app" element={<Navigate to="/dashboard/crm/leads" replace />} />
            <Route path="crm/devices/:id" element={<DeviceDetail />} />
            <Route path="crm/telecallers" element={<Telecallers />} />
            <Route path="crm/telecallers/:id" element={<TelecallerDetail />} />
          </Route>
          <Route path="/" element={<RootRedirect />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
