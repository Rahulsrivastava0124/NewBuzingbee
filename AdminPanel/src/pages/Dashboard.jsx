import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import Alert from "@mui/material/Alert";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import ButtonBase from "@mui/material/ButtonBase";
import MuiMenu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Dialog from "@mui/material/Dialog";
import Divider from "@mui/material/Divider";
import GlobalStyles from "@mui/material/GlobalStyles";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import {
  adminAPI,
  authHelper,
  blogAPI,
  caseStudyAPI,
  enquiryAPI,
  PORTAL,
  hasAccess,
  portalHost,
} from "../services/api";
import { Receipt, Building2, IndianRupee, ArrowLeft, Home, Users, BookOpen, HandCoins, Wallet, ChevronDown, Briefcase, Contact, FileText, Inbox, LogOut, Menu, KeyRound, ReceiptText, Search, Settings, TrendingUp, UserRound } from "lucide-react";
import BrandMark from "../components/Brand";
import Sidebar from "../components/Sidebar";
import SiteSwitcher from "../components/SiteSwitcher";
import { getBlogSite, setBlogSite } from "../services/api";
import { useFeedback } from "../components/Feedback";
import NotificationBell from "../components/NotificationBell";
import GlobalSearch from "../components/GlobalSearch";
import { CustomizeButton } from "./DashboardWidgets";

// Desktop sidebar closed down to icons only; the choice is remembered per browser
const COLLAPSED_KEY = "adminSidebarCollapsed";
const TOPBAR_HEIGHT = 72;

const printStyles = {
  // No page margin = no room for the browser's date/title/URL header and footer;
  // the content gets its own padding instead, repeated on every page
  "@page": { margin: 0 },
  "@media print": {
    ".app-sidebar, .app-topbar, .no-print": { display: "none !important" },
    "html, body, #root, .app-shell, .app-main, .app-content": {
      display: "block !important",
      height: "auto !important",
      overflow: "visible !important",
      padding: "0 !important",
      background: "#fff !important",
    },
    "html body": { padding: "12mm !important", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" },
  },
};

// The permission each page needs (any one of them), first match wins; the rest are open to all
const PAGES = [
  [/\/finance\/clients\/new/, "companyClients.create", "personalClients.create"],
  [/\/finance\/clients\/[^/]+\/edit/, "companyClients.update", "personalClients.update"],
  [/\/finance\/clients/, "companyClients.read", "personalClients.read"],
  [/\/finance\/invoices\/new/, "invoices.create"],
  [/\/finance\/invoices\/[^/]+\/edit/, "invoices.update"],
  [/\/finance\/invoices/, "invoices.read"],
  [/\/finance\/expenses/, "expenses.read"],
  [/\/finance\/wallet/, "wallet.read"],
  [/\/enquiries/, "enquiries.read"],
  [/\/(create|add)-blog/, "blogs.create"],
  [/\/edit-blog/, "blogs.update"],
  [/\/blogs?(\/|$)/, "blogs.read"],
  [/\/create-case-study/, "caseStudies.create"],
  [/\/edit-case-study/, "caseStudies.update"],
  [/\/case-studies/, "caseStudies.read"],
  [/\/traffic/, "traffic.read"],
  // no role has these: the super admin's alone
  [/\/(permissions|companies|finance\/loans|users\/[^/]+\/wallet)/, "super"],
  [/\/users/, "users.read"],
];
const allowed = (admin, path) => {
  const [, ...any] = PAGES.find(([page]) => page.test(path)) || [];
  return !any.length || any.some((p) => hasAccess(admin, p));
};

function Dashboard() {
  const navigate = useNavigate();
  const { notify } = useFeedback();
  const location = useLocation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === "1");
  const toggleCollapsed = () =>
    setCollapsed((was) => {
      localStorage.setItem(COLLAPSED_KEY, was ? "0" : "1");
      return !was;
    });
  const [site, setSite] = useState(getBlogSite);

  // Persist the choice, then remount the page content so it reloads that site's data
  const switchSite = (next) => {
    setBlogSite(next);
    setSite(next);
  };
  const [counts, setCounts] = useState({ total: 0 });
  const [csCount, setCsCount] = useState(0);
  // new website messages (support requests apart)
  const [enq, setEnq] = useState({ new: 0, support: 0 });
  const [admin, setAdmin] = useState(null);
  const [named, setNamed] = useState({}); // a page's own name, see usePageName
  const [menuAnchor, setMenuAnchor] = useState(null);
  const initial = (admin?.username || "A").charAt(0).toUpperCase();
  const [searching, setSearching] = useState(false); // the search on small screens
  const path = location.pathname;
  const statusFromQuery = new URLSearchParams(location.search).get("status");

  const may = (permission) => hasAccess(admin, permission);
  useEffect(() => {
    let cancelled = false;
    const loadCounts = async () => {
      try {
        // only what they may see
        const count = (permission, get) => (hasAccess(admin, permission) ? get().catch(() => ({})) : {});
        const [stats, csStats, enqStats] = await Promise.all([
          count("blogs.read", () => blogAPI.getStats()),
          count("caseStudies.read", () => caseStudyAPI.getStats()),
          count("enquiries.read", () => enquiryAPI.getStats()),
        ]);
        if (cancelled) return;
        setCounts({ total: stats.total || 0 });
        setCsCount(csStats.total || 0);
        setEnq({ new: enqStats.new || 0, support: enqStats.support || 0 });
      } catch {
        // sidebar counts are best-effort
      }
    };
    loadCounts();
    return () => {
      cancelled = true;
    };
  }, [path, site, admin]);

  // Leave BuzingBee-only pages when switching to another website
  useEffect(() => {
    if (
      site === "hustlershive" &&
      /^\/dashboard\/(finance|companies|case-stud|create-case|edit-case|settings)/.test(path)
    ) {
      navigate("/dashboard", { replace: true });
    }
  }, [site, path, navigate]);

  useEffect(() => {
    adminAPI
      .getProfile()
      .then((res) => {
        const profile = res?.admin || null;
        // A session from another role's portal (or after a role change) is signed out
        const role = profile?.role || "admin";
        const wrongPortal = PORTAL && role !== PORTAL;
        // Telecallers use the BuzingBee app only, on any host
        if (profile && (profile.appOnly || wrongPortal)) {
          authHelper.removeToken();
          // Shown on the login page so the person knows where to sign in instead
          sessionStorage.setItem(
            "portalNotice",
            JSON.stringify({ role, host: portalHost(role), appOnly: profile.appOnly }),
          );
          navigate("/login", { replace: true });
          return;
        }
        setAdmin(profile);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => {
    authHelper.removeToken();
    notify("You've been signed out", "info");
    navigate("/login");
  };

  const go = (to) => {
    navigate(to);
    setMobileOpen(false);
  };

  // Finance is BuzingBee's own books, so it never appears on another website's dashboard.
  // Wait for the profile so the Finance group doesn't flash for users without access.
  const canSeeBills = site === "buzingbee" && may("invoices.read");
  const canSeeClients = site === "buzingbee" && (may("companyClients.read") || may("personalClients.read"));

  // The CRM as a product (../CRM): the clients using it ("companies" in the code; Finance has its own clients). The API is super admin only too.
  const inCompanies = path.startsWith("/dashboard/companies");
  const crmSection = {
    label: "CRM",
    items: [
      {
        to: "/dashboard/companies",
        label: "Clients",
        icon: <Building2 />,
        selected: inCompanies && !path.endsWith("/bills"),
      },
      { to: "/dashboard/companies/bills", label: "Bills", icon: <IndianRupee />, selected: path === "/dashboard/companies/bills" },
    ],
  };
  const settingsItem = {
    to: "/dashboard/settings",
    label: "Settings",
    icon: <Settings />,
    selected: path.startsWith("/dashboard/settings"),
  };

  const sections = [
    {
      label: "Overview",
      items: [
        {
          to: "/dashboard",
          label: "Dashboard",
          icon: <Home />,
          selected: path === "/dashboard" || path === "/dashboard/",
        },
      ],
    },
    ...(admin?.role === "super" && site === "buzingbee" ? [crmSection] : []),
    {
      label: "Finance",
      items: [
        canSeeClients && {
          to: "/dashboard/finance/clients",
          label: "Clients",
          icon: <Contact />,
          selected: path.startsWith("/dashboard/finance/clients"),
        },
        canSeeBills && {
          to: "/dashboard/finance/invoices",
          label: "Invoices",
          icon: <ReceiptText />,
          selected: path.startsWith("/dashboard/finance/invoices"),
        },
        may("expenses.read") && {
          to: "/dashboard/finance/expenses",
          label: "Expenses",
          icon: <Receipt />,
          selected: path.startsWith("/dashboard/finance/expenses"),
        },
        may("wallet.read") && {
          to: "/dashboard/finance/wallet",
          label: admin?.role === "super" ? "Wallet & Ledger" : "My Wallet",
          icon: <BookOpen />,
          selected: path.startsWith("/dashboard/finance/wallet"),
        },
        // loans move company money: super admin only
        ...(admin?.role === "super"
          ? [
              {
                to: "/dashboard/finance/loans",
                label: "Loans",
                icon: <HandCoins />,
                selected: path.startsWith("/dashboard/finance/loans"),
              },
            ]
          : []),
      ].filter(Boolean),
    },
    {
      label: "Website",
      items: [
        // What people wrote on the website: contact us, support, audits and calls
        ...(may("enquiries.read")
          ? [
              {
                to: "/dashboard/enquiries",
                label: "Enquiries",
                icon: <Inbox />,
                badge: enq.new + enq.support,
                waiting: true,
                selected: path.startsWith("/dashboard/enquiries"),
              },
            ]
          : []),
        ...(may("blogs.read")
          ? [
              {
                to: "/dashboard/blogs",
                label: "Blogs",
                icon: <FileText />,
                badge: counts.total,
                // drafts and scheduled posts are filters on the blogs page itself
                selected: /^\/dashboard\/(blogs?|[a-z]+-blog)(\/|$)/.test(path),
              },
            ]
          : []),
        ...(may("caseStudies.read")
          ? [
              {
                to: "/dashboard/case-studies",
                label: "Case studies",
                icon: <Briefcase />,
                badge: csCount,
                selected: /^\/dashboard\/(case-studies|[a-z]+-case-study)(\/|$)/.test(path),
              },
            ]
          : []),
        ...(may("traffic.read")
          ? [
              {
                to: "/dashboard/traffic",
                label: "Website analytics",
                icon: <TrendingUp />,
                selected: path.startsWith("/dashboard/traffic"),
              },
            ]
          : []),
      ],
    },
    {
      label: "Admin",
      items: [
        ...(may("users.read")
          ? [
              {
                to: "/dashboard/users",
                label: admin?.role === "super" ? "Users" : "Team",
                icon: <UserRound />,
                selected: path.startsWith("/dashboard/users"),
              },
            ]
          : []),
        // only the super admin changes roles and permissions
        ...(admin?.role === "super"
          ? [
              {
                to: "/dashboard/permissions",
                label: "Roles & permissions",
                icon: <KeyRound />,
                selected: path.startsWith("/dashboard/permissions"),
              },
            ]
          : []),
      ],
    },
  ];

  const getBreadcrumb = () => {
    if (path === "/dashboard" || path === "/dashboard/") {
      return ["Dashboard", "Overview"];
    }
    if (path.startsWith("/dashboard/blogs")) {
      if (statusFromQuery === "draft") return ["Website", "Drafts"];
      if (statusFromQuery === "scheduled") return ["Website", "Scheduled"];
      return ["Website", "Blogs"];
    }
    if (path.startsWith("/dashboard/blog/")) return ["Website", "Blog"];
    if (path.startsWith("/dashboard/create-blog")) return ["Website", "Create Blog"];
    if (path.startsWith("/dashboard/edit-blog")) return ["Website", "Edit Blog"];
    if (path.startsWith("/dashboard/case-studies")) return ["Website", "Case studies"];
    if (path.startsWith("/dashboard/create-case-study")) return ["Website", "New Case Study"];
    if (path.startsWith("/dashboard/edit-case-study")) return ["Website", "Edit Case Study"];
    if (path.startsWith("/dashboard/finance")) {
      const subs = {
        clients: "Clients",
        invoices: "Invoices",
        wallet: admin?.role === "super" ? "Wallet & Ledger" : "My Wallet",
        expenses: "Expenses",
        loans: "Loans",
      };
      return ["Finance", subs[path.split("/")[3]] || "Finance"];
    }
    if (inCompanies) {
      const subs = { new: "Onboarding", bills: "Bills" };
      const sub = path.split("/")[3];
      return ["CRM", sub ? subs[sub] || "Client" : "Clients"];
    }
    if (path.startsWith("/dashboard/enquiries")) return ["Website", "Enquiries"];
    if (path.startsWith("/dashboard/traffic")) return ["Website", path.endsWith("/visits") ? "All visits" : "Website analytics"];
    if (path.startsWith("/dashboard/users")) return ["Admin", admin?.role === "super" ? "Users" : "Team"];
    if (path.startsWith("/dashboard/permissions")) return ["Admin", "Roles & permissions"];
    if (path.startsWith("/dashboard/settings")) return ["Dashboard", "Settings"];
    return ["Dashboard", "Overview"];
  };

  const [crumbMain, crumb] = getBreadcrumb();
  const crumbSub = named.path === path ? named.name : crumb;
  // React Router counts in-app history entries; with none (opened from a link or a
  // new tab) there is nothing to go back to, so the back arrow is hidden
  const canGoBack = (window.history.state?.idx ?? 0) > 0;

  // Finance, case studies and company settings only hold BuzingBee data
  const hiddenForSite = { hustlershive: ["Finance", "Case studies", "Settings"] }[site] || [];
  const visibleSections = sections
    .filter((s) => !hiddenForSite.includes(s.label))
    .map((s) => ({ ...s, items: s.items.filter((i) => !hiddenForSite.includes(i.label)) }))
    .filter((s) => s.items.length);
  // In the sidebar's footer, whatever the menu above it holds
  const settings = !hiddenForSite.includes("Settings") && settingsItem;
  const searchIn = {
    pages: [...visibleSections.flatMap((s) => s.items), settings].filter(Boolean),
    within: [canSeeClients && "clients", may("blogs.read") && "blogs"].filter(Boolean),
  };
  const narrow = isDesktop && collapsed;

  const accountName = admin?.username || "Admin";
  const accountEmail = admin?.email || "";

  return (
    <Box className="app-shell" sx={{ display: "flex", height: "100dvh", bgcolor: "background.default" }}>
      <GlobalStyles styles={printStyles} />

      <Sidebar
        logo={
          <ButtonBase
            onClick={() => go("/dashboard")}
            aria-label="Go to dashboard"
            sx={{ borderRadius: 1, p: 0.25, "&.Mui-focusVisible": { boxShadow: "0 0 0 3px rgba(161,161,170,.5)" } }}
          >
            <BrandMark size={narrow ? 40 : 54} site={site} small={narrow} />
          </ButtonBase>
        }
        logoHeight={TOPBAR_HEIGHT}
        groups={visibleSections}
        settings={settings}
        extra={
          !narrow && (
            <Box sx={{ pt: 0.75 }}>
              <SiteSwitcher site={site} onChange={switchSite} />
            </Box>
          )
        }
        narrow={narrow}
        onToggle={toggleCollapsed}
        onGo={go}
        isDesktop={isDesktop}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <Box
        className="app-main"
        sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", height: "100%" }}
      >
        <AppBar
          className="app-topbar"
          position="static"
          color="inherit"
          elevation={0}
          sx={{
            border: 0,
            borderBottom: 1,
            borderColor: "divider",
            borderRadius: 0,
            boxShadow: "none",
            flexShrink: 0,
          }}
        >
          <Toolbar disableGutters sx={{ gap: { xs: 1, sm: 2 }, height: TOPBAR_HEIGHT, minHeight: { xs: TOPBAR_HEIGHT, sm: TOPBAR_HEIGHT }, px: { xs: 1.5, sm: 2, md: 3 } }}>
            {/* Left and right zones share the leftover width equally, so the search stays centred;
                where it is tight, the search gives way to the greeting */}
            <Stack direction="row" sx={{ flex: "1 1 0", minWidth: { xs: 0, lg: path === "/dashboard" ? 330 : 0 }, alignItems: "center", gap: 1 }}>
              {!isDesktop && (
                <>
                  <IconButton aria-label="Open menu" onClick={() => setMobileOpen(true)} size="small">
                    <Menu />
                  </IconButton>
                  <Divider orientation="vertical" flexItem sx={{ my: 2 }} />
                </>
              )}
              {/* Home greets the signed-in user (on a phone the page does); other pages show where you are */}
              {path === "/dashboard" || path === "/dashboard/" ? (
                <Box sx={{ minWidth: 0 }}>
                  <Typography noWrap component="h1" sx={{ display: { xs: "block", sm: "none" }, fontWeight: 600 }}>
                    Dashboard
                  </Typography>
                  <Typography noWrap component="h1" sx={{ display: { xs: "none", sm: "block" }, fontSize: { sm: 19, lg: 23 }, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.3 }}>
                    Welcome back, {admin?.username || "there"} <span aria-hidden>👋</span>
                  </Typography>
                </Box>
              ) : (
                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", minWidth: 0 }}>
                {canGoBack && (
                  <IconButton aria-label="Go back" size="small" onClick={() => navigate(-1)} sx={{ ml: -0.5 }}>
                    <ArrowLeft size={18} />
                  </IconButton>
                )}
                <Breadcrumbs
                  separator="/"
                  sx={{
                    minWidth: 0,
                    "& .MuiBreadcrumbs-ol": { flexWrap: "nowrap" },
                    // a phone shows the page's own name only, so nothing to separate
                    "& .MuiBreadcrumbs-separator": { display: { xs: "none", sm: "flex" } },
                  }}
                >
                  <Typography noWrap color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>
                    {crumbMain}
                  </Typography>
                  <Typography noWrap component="h1" title={crumbSub} sx={{ fontWeight: 500 }}>
                    {crumbSub}
                  </Typography>
                </Breadcrumbs>
                </Stack>
              )}
            </Stack>

            {/* below lg there is a search icon instead: the menu button and page name need the room */}
            <Box role="search" sx={{ flex: "0 1 clamp(320px, 34vw, 600px)", minWidth: 0, display: { xs: "none", lg: "block" } }}>
              <GlobalSearch {...searchIn} />
            </Box>

            <Stack
              direction="row"
              // the search box gives way before anything here is cut or covered
              sx={{ flex: "1 1 0", minWidth: { xs: 0, sm: "max-content" }, alignItems: "center", justifyContent: "flex-end", gap: 0.5 }}
            >
              {path === "/dashboard" && !location.search.includes("customize") && <CustomizeButton />}
              <IconButton
                aria-label="Search"
                onClick={() => setSearching(true)}
                sx={{ display: { xs: "inline-flex", lg: "none" } }}
              >
                <Search size={18} />
              </IconButton>
              <NotificationBell newEnquiries={enq.new} newSupport={enq.support} showInvoices={canSeeBills} />
              <Divider orientation="vertical" flexItem sx={{ my: 1, mx: 0.75, display: { xs: "none", sm: "block" } }} />
              <ButtonBase
                onClick={(e) => setMenuAnchor(e.currentTarget)}
                aria-label="Open account menu"
                aria-haspopup="menu"
                aria-expanded={Boolean(menuAnchor)}
                sx={{
                  borderRadius: 1,
                  p: 0.5,
                  pr: { xs: 0, md: 1 },
                  ml: { xs: 0.5, sm: 0 }, // clear of the bell's count
                  gap: 1,
                  minWidth: 0,
                  "&:hover": { bgcolor: "action.hover" },
                  "&.Mui-focusVisible": { boxShadow: "0 0 0 3px rgba(161,161,170,.5)" },
                }}
              >
                <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText", width: 36, height: 36 }}>
                  {initial}
                </Avatar>
                <Box sx={{ textAlign: "left", display: { xs: "none", lg: "block" }, minWidth: 0, maxWidth: 180 }}>
                  <Typography noWrap sx={{ fontWeight: 500, lineHeight: 1.25 }}>
                    {accountName}
                  </Typography>
                  <Typography noWrap variant="caption" color="text.secondary" component="div">
                    {accountEmail}
                  </Typography>
                </Box>
                <ChevronDown size={14} style={{ opacity: 0.6 }} />
              </ButtonBase>
              <MuiMenu
                anchorEl={menuAnchor}
                open={Boolean(menuAnchor)}
                onClose={() => setMenuAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{ paper: { sx: { minWidth: 224, mt: 1 } } }}
              >
                <Stack direction="row" spacing={1} sx={{ px: 1, py: 0.75, alignItems: "center" }}>
                  <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText", width: 36, height: 36 }}>
                    {initial}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontWeight: 500, lineHeight: 1.25 }}>
                      {accountName}
                    </Typography>
                    <Typography noWrap variant="caption" color="text.secondary" component="div">
                      {accountEmail}
                    </Typography>
                  </Box>
                </Stack>
                <Divider sx={{ my: "4px !important", mx: -0.5 }} />
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    navigate("/dashboard/settings?tab=profile");
                  }}
                >
                  <ListItemIcon><UserRound size={16} /></ListItemIcon>
                  Profile
                </MenuItem>
                <Divider sx={{ my: "4px !important", mx: -0.5 }} />
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    handleLogout();
                  }}
                  sx={{ color: "error.main" }}
                >
                  <ListItemIcon><LogOut size={16} /></ListItemIcon>
                  Log out
                </MenuItem>
              </MuiMenu>
            </Stack>
          </Toolbar>
        </AppBar>
        <Dialog open={searching} onClose={() => setSearching(false)} maxWidth="sm" sx={{ "& .MuiDialog-container": { alignItems: "flex-start" } }} aria-label="Search">
          <Box sx={{ p: 1.5 }}>
            <GlobalSearch {...searchIn} autoFocus onDone={() => setSearching(false)} />
          </Box>
        </Dialog>

        <Box
          component="main"
          className="app-content"
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            px: "10px",
            pt: "10px",
            pb: { xs: 2, sm: 3 },
            "&:has(> .flush)": { p: 0 },
            bgcolor: "background.default",
          }}
        >
          {/* a page their role doesn't have, opened by its address */}
          {!admin || allowed(admin, path) ? (
            <Outlet key={site} context={{ admin, canSeeBills, site, setNamed }} />
          ) : (
            <Alert severity="info">Your role doesn&apos;t include this page. Ask the super admin if you need it.</Alert>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default Dashboard;
