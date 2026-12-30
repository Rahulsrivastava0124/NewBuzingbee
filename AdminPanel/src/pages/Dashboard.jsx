import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import Alert from "@mui/material/Alert";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import ButtonBase from "@mui/material/ButtonBase";
import MuiMenu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Collapse from "@mui/material/Collapse";
import Dialog from "@mui/material/Dialog";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import GlobalStyles from "@mui/material/GlobalStyles";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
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
  IS_CRM_PORTAL,
  canUseCrm,
  hasAccess,
  portalHost,
} from "../services/api";
import { Globe, Hexagon, Receipt, Smartphone, Building2, Headset, IndianRupee, Archive, ArrowLeft, CalendarClock, ChevronRight, Home, ListChecks, PhoneCall, Users, BookOpen, HandCoins, Wallet, ChevronDown, Briefcase, Contact, FileText, Inbox, LogOut, Menu, KeyRound, PanelLeftClose, PanelLeftOpen, ReceiptText, Search, Settings, ShieldCheck, Target, TrendingUp, UserRound } from "lucide-react";
import BrandMark from "../components/Brand";
import CrmRail, { RAIL_WIDTH } from "../components/CrmRail";
import SiteSwitcher from "../components/SiteSwitcher";
import { getBlogSite, setBlogSite } from "../services/api";
import { useFeedback } from "../components/Feedback";
import NotificationBell from "../components/NotificationBell";
import AppDownload from "../components/AppDownload";
import GlobalSearch from "../components/GlobalSearch";
import { CustomizeButton } from "./DashboardWidgets";

const DRAWER_WIDTH = 240;
// Desktop sidebar closed down to icons only; the choice is remembered per browser
const COLLAPSED_WIDTH = 72;
const COLLAPSED_KEY = "adminSidebarCollapsed";
const TOPBAR_HEIGHT = 72;
const CHOSEN = "#fef2ca"; // the page that is open, in the menu
const SIDEBAR_BG = "background.paper";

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

const menuRow = {
  width: "100%",
  minHeight: 40,
  py: 0.5,
  px: 1.5,
  gap: 1.5,
  borderRadius: 1,
  color: "text.primary",
  fontSize: 15,
  fontWeight: 500,
  "&:hover": { bgcolor: "action.hover" },
  "&.Mui-focusVisible": { boxShadow: "0 0 0 2px rgba(126, 64, 250, .45)" },
  "& svg": { width: 19, height: 19 },
};
// New enquiries nobody has looked at yet
const Waiting = ({ n }) => (
  <Box component="span" sx={{ minWidth: 26, px: 0.75, borderRadius: 0.75, bgcolor: "secondary.main", color: "#fff", fontSize: 12.5, fontWeight: 600, lineHeight: "20px", textAlign: "center" }}>
    {n}
  </Box>
);

// The permission each page needs (any one of them), first match wins; the rest are open to all
const PAGES = [
  [/\/crm\/leads/, "leads.read"],
  [/\/crm\/telecallers\/new/, "telecallers.create"],
  [/\/crm\/telecallers/, "telecallers.read"],
  [/\/crm\/devices/, "devices.read"],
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
  // website messages: all of them, and the new ones (support requests apart, they are no leads)
  const [enq, setEnq] = useState({ total: 0, new: 0, support: 0 });
  const [admin, setAdmin] = useState(null);
  const [named, setNamed] = useState({}); // a page's own name, see usePageName
  const [menuAnchor, setMenuAnchor] = useState(null);
  const initial = (admin?.username || "A").charAt(0).toUpperCase();
  const [searching, setSearching] = useState(false); // the search on small screens
  const path = location.pathname;
  // The group opened by hand, until another page is opened; otherwise the current page's own
  const [picked, setPicked] = useState({ path: "", label: "" });
  const statusFromQuery = new URLSearchParams(location.search).get("status");
  const statusTab = new URLSearchParams(location.search).get("tab");
  // Settings pages that shape the CRM (the rail's "Customize" item)
  const CRM_TABS = ["fields", "stages", "outcomes", "products", "crm"];

  const may = (permission) => hasAccess(admin, permission);
  useEffect(() => {
    let cancelled = false;
    const loadCounts = async () => {
      try {
        // only what they may see; the count sits on Leads for people who have it, and
        // Leads has both websites' enquiries
        const count = (permission, get) => (hasAccess(admin, permission) ? get().catch(() => ({})) : {});
        const [stats, csStats, enqStats, enqAll] = await Promise.all([
          count("blogs.read", () => blogAPI.getStats()),
          count("caseStudies.read", () => caseStudyAPI.getStats()),
          count("enquiries.read", () => enquiryAPI.getStats()),
          hasAccess(admin, "leads.read") && count("enquiries.read", () => enquiryAPI.getStats("all")),
        ]);
        if (cancelled) return;
        setCounts({ total: stats.total || 0 });
        setCsCount(csStats.total || 0);
        setEnq({ total: enqStats.total || 0, new: (enqAll || enqStats).new || 0, support: enqStats.support || 0 });
      } catch {
        // sidebar counts are best-effort
      }
    };
    loadCounts();
    return () => {
      cancelled = true;
    };
  }, [path, site, admin]);

  // crm.buzingbee.com is the CRM alone (plus the person's own settings): it opens at the
  // first page they have there
  useEffect(() => {
    if (IS_CRM_PORTAL && admin && !/^\/dashboard\/(crm|settings)/.test(path)) {
      navigate(["/dashboard/crm/leads", "/dashboard/crm/telecallers", "/dashboard/crm/devices", "/dashboard/settings"].find((to) => allowed(admin, to)), { replace: true });
    }
  }, [path, navigate, admin]);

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
        // A session from another role's portal (or after a role change) is signed
        // out; on the CRM portal, so is anyone whose CRM access was taken away
        const role = profile?.role || "admin";
        const wrongPortal = PORTAL && (IS_CRM_PORTAL ? !canUseCrm(profile) : role !== PORTAL);
        // Telecallers use the BuzingBee app only, on any host
        if (profile && (profile.appOnly || wrongPortal)) {
          authHelper.removeToken();
          // Shown on the login page so the person knows where to sign in instead
          sessionStorage.setItem(
            "portalNotice",
            JSON.stringify({ role, host: portalHost(role), noCrm: IS_CRM_PORTAL, appOnly: profile.appOnly }),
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

  // Enquiries are leads for everyone who can open the leads
  const enquiriesAt = may("leads.read") ? "/dashboard/crm/leads" : "/dashboard/enquiries";
  const salesSection = {
    label: "Sales",
    icon: <Target />,
    items: [
      ...(may("leads.read")
        ? [
            {
              to: "/dashboard/crm/leads",
              label: "Leads",
              icon: <Users />,
              // website enquiries nobody has worked on yet
              badge: enq.new,
              badgeColor: "error",
              selected: path.startsWith("/dashboard/crm/leads"),
            },
          ]
        : []),
      ...(may("telecallers.read")
        ? [
            {
              to: "/dashboard/crm/telecallers",
              label: "Telecallers",
              icon: <Headset />,
              selected: path.startsWith("/dashboard/crm/telecallers"),
            },
          ]
        : []),
      // which field phones are syncing/recording
      ...(may("devices.read")
        ? [
            {
              to: "/dashboard/crm/devices",
              label: "Phones",
              icon: <Smartphone />,
              selected: path.startsWith("/dashboard/crm/devices"),
            },
          ]
        : []),
    ],
  };
  // The CRM as a product (../CRM): the clients using it ("companies" in the code; Finance has its own clients). The API is super admin only too.
  const inCompanies = path.startsWith("/dashboard/companies");
  const crmSection = {
    label: "CRM",
    icon: <Hexagon />,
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
    salesSection,
    ...(admin?.role === "super" && site === "buzingbee" ? [crmSection] : []),
    {
      label: "Finance",
      icon: <Wallet />,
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
      icon: <Globe />,
      apart: true, // a line above: the business before it, the panel's own things from here on
      items: [
        // What people wrote on the website: contact us, support, audits and calls
        ...(may("enquiries.read")
          ? [
              {
                to: "/dashboard/enquiries",
                label: "Enquiries",
                icon: <Inbox />,
                // with leads the new ones already show there
                ...(may("leads.read") ? { badge: enq.total } : { badge: enq.new + enq.support, badgeColor: "error" }),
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
      icon: <ShieldCheck />,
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
    if (path.startsWith("/dashboard/crm/leads/")) return ["Sales", "Lead"];
    if (path.startsWith("/dashboard/crm/devices")) return ["Sales", "Phones"];
    if (path.startsWith("/dashboard/crm/telecallers")) return ["Sales", "Telecallers"];
    if (path.startsWith("/dashboard/crm")) {
      const views = { today: "Follow-ups", open: "All Leads", upcoming: "Upcoming", closed: "Closed" };
      return ["Sales", (IS_CRM_PORTAL && views[new URLSearchParams(location.search).get("view") || "today"]) || "Leads"];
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

  // CRM portal: the lead views and settings, as icons in a narrow rail (CrmRail).
  // The views are the Leads page's tabs, opened by ?view=
  const view = new URLSearchParams(location.search).get("view") || "today";
  const onLeads = path === "/dashboard/crm/leads";
  const isManager = may("crmSettings.update");
  const crmItems = [
    ...(may("leads.read")
      ? [
          { to: "/dashboard/crm/leads?view=today", label: "Follow-ups", icon: <PhoneCall />, selected: onLeads && view === "today" },
          { to: "/dashboard/crm/leads?view=open", label: "All Leads", icon: <Users />, selected: (onLeads && view === "open") || path.startsWith("/dashboard/crm/leads/") },
          { to: "/dashboard/crm/leads?view=upcoming", label: "Upcoming", icon: <CalendarClock />, selected: onLeads && view === "upcoming" },
          { to: "/dashboard/crm/leads?view=closed", label: "Closed", icon: <Archive />, selected: onLeads && view === "closed" },
        ]
      : []),
    ...(may("devices.read")
      ? [{ to: "/dashboard/crm/devices", label: "Phones", icon: <Smartphone />, selected: path.startsWith("/dashboard/crm/devices") }]
      : []),
    ...(may("telecallers.read")
      ? [{ to: "/dashboard/crm/telecallers", label: "Telecallers", icon: <Headset />, selected: path.startsWith("/dashboard/crm/telecallers") }]
      : []),
    ...(isManager
      ? [
          { to: "/dashboard/settings?tab=fields", label: "Customize", icon: <ListChecks />, selected: path.startsWith("/dashboard/settings") && CRM_TABS.includes(statusTab) },
        ]
      : []),
  ];
  // "Add Lead" opens the quick add panel (single) or the CSV import (bulk) on the Leads page
  const addLead = (kind = "single") => {
    navigate("/dashboard/crm/leads?view=open", { state: kind === "bulk" ? { importing: true } : { prefill: {} } });
    setMobileOpen(false);
  };

  // Finance, case studies and company settings only hold BuzingBee data
  const hiddenForSite = { hustlershive: ["Finance", "Case studies", "Settings"] }[site] || [];
  const visibleSections = IS_CRM_PORTAL
    ? [{ label: "CRM", items: crmItems }]
    : sections
        .filter((s) => !hiddenForSite.includes(s.label))
        .map((s) => ({ ...s, items: s.items.filter((i) => !hiddenForSite.includes(i.label)) }))
        .filter((s) => s.items.length);
  // In the sidebar's footer, whatever the menu above it holds
  const settings = (IS_CRM_PORTAL || !hiddenForSite.includes("Settings")) && {
    ...settingsItem,
    selected: settingsItem.selected && !(IS_CRM_PORTAL && isManager && CRM_TABS.includes(statusTab)),
  };
  const searchIn = {
    pages: [...visibleSections.flatMap((s) => s.items), settings].filter(Boolean),
    within: [may("leads.read") && "leads", canSeeClients && "clients", may("blogs.read") && "blogs"].filter(Boolean),
  };
  // One group open at a time, so the whole menu fits on the screen
  const groups = visibleSections.filter((s) => s.items.length > 1);
  const openGroup = picked.path === path ? picked.label : (groups.find((g) => g.items.some((i) => i.selected)) || groups[0])?.label;

  // Desktop sidebar closed to icons: every page as an icon with its name in a tooltip
  const narrow = isDesktop && collapsed && !IS_CRM_PORTAL;
  const sidebarWidth = IS_CRM_PORTAL ? RAIL_WIDTH : narrow ? COLLAPSED_WIDTH : DRAWER_WIDTH;

  const iconItem = (item) => (
    <Tooltip key={item.to} title={item.label} placement="right">
      <ListItemButton
        selected={item.selected}
        onClick={() => go(item.to)}
        aria-label={item.label}
        aria-current={item.selected ? "page" : undefined}
        sx={{
          justifyContent: "center",
          minHeight: 40,
          borderRadius: 1,
          color: "text.primary",
          "&.Mui-selected, &.Mui-selected:hover": { bgcolor: CHOSEN },
          "& svg": { width: 20, height: 20 },
        }}
      >
        <Badge variant="dot" color={item.badgeColor === "error" ? "secondary" : "primary"} invisible={!(item.badge > 0)}>
          {item.icon}
        </Badge>
      </ListItemButton>
    </Tooltip>
  );

  const menuItem = (item, single = true) => (
    <ListItemButton
      key={item.to}
      selected={item.selected}
      onClick={() => go(item.to)}
      aria-current={item.selected ? "page" : undefined}
      sx={{
        ...menuRow,
        ...(!single && { minHeight: 36, fontSize: 14.5, px: 1.25 }),
        fontWeight: item.selected ? 600 : single ? 500 : 400,
        "&.Mui-selected, &.Mui-selected:hover": { bgcolor: CHOSEN },
      }}
    >
      {single && item.icon}
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {item.label}
      </Box>
      {item.badge > 0 && (item.badgeColor === "error" ? <Waiting n={item.badge} /> : <Box component="span" sx={{ fontSize: 13, color: "text.secondary" }}>{item.badge}</Box>)}
    </ListItemButton>
  );

  const drawerContent = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", bgcolor: SIDEBAR_BG }}>
      <Stack
        direction={narrow ? "column" : "row"}
        sx={{ height: narrow ? "auto" : TOPBAR_HEIGHT, flexShrink: 0, px: narrow ? 0 : 2, pt: narrow ? 1.75 : 0, gap: 1, alignItems: "center", justifyContent: "space-between" }}
      >
        <ButtonBase
          onClick={() => go("/dashboard")}
          aria-label="Go to dashboard"
          sx={{ borderRadius: 1, p: 0.25, "&.Mui-focusVisible": { boxShadow: "0 0 0 3px rgba(161,161,170,.5)" } }}
        >
          <BrandMark size={narrow ? 40 : 58} site={site} small={narrow} />
        </ButtonBase>
        {/* Close/open the sidebar; closed, it sits under the small logo */}
        {isDesktop && !IS_CRM_PORTAL && (
          <Tooltip title={collapsed ? "Open sidebar" : "Close sidebar"} placement="right">
            <IconButton
              aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
              aria-expanded={!collapsed}
              onClick={toggleCollapsed}
              size="small"
              className="no-print"
            >
              {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      <Box component="nav" aria-label="Main" sx={{ flex: 1, overflowY: "auto", px: narrow ? 1 : 1.25, pt: narrow ? 0 : 1, pb: 2 }}>
        {narrow ? <List disablePadding sx={{ display: "grid", gap: 0.5, pt: 1 }}>{visibleSections.flatMap((section) => section.items).map(iconItem)}</List> : visibleSections.map((section) => {
          const single = section.items.length === 1;
          const isOpen = single || openGroup === section.label;
          // a closed group still says that something in it is waiting
          const waiting = isOpen ? 0 : section.items.reduce((n, i) => n + (i.badgeColor === "error" ? i.badge : 0), 0);

          return (
            <Box key={section.label} sx={{ pt: 0.5, ...(section.apart && { mt: 1.5, pt: 1.5, borderTop: 1, borderColor: "divider" }) }}>
              {!single && (
                <ButtonBase onClick={() => setPicked({ path, label: isOpen ? "" : section.label })} aria-expanded={isOpen} sx={menuRow}>
                  {section.icon}
                  <Box component="span" sx={{ flex: 1, textAlign: "left" }}>
                    {section.label}
                  </Box>
                  {waiting > 0 && <Waiting n={waiting} />}
                  <ChevronDown size={17} style={{ transition: "transform .2s ease", transform: isOpen ? "rotate(180deg)" : "none" }} />
                </ButtonBase>
              )}
              <Collapse in={isOpen} timeout="auto" unmountOnExit>
                {/* a group's pages hang under its icon */}
                <List disablePadding sx={{ display: "grid", gap: 0.25, ...(!single && { ml: 2.5, pl: 1.25, my: 0.5, borderLeft: 1, borderColor: "divider" }) }}>
                  {section.items.map((item) => menuItem(item, single))}
                </List>
              </Collapse>
            </Box>
          );
        })}
      </Box>

      {/* pinned footer: stays put while the menu above scrolls (the CRM has one website) */}
      <Box sx={{ flexShrink: 0, px: narrow ? 1 : 1.25, py: 1.25, display: "grid", gap: 0.5, borderTop: 1, borderColor: "divider" }}>
        <AppDownload iconOnly={narrow} sx={narrow ? undefined : { ...menuRow, justifyContent: "flex-start" }} />
        {settings && (narrow ? iconItem(settings) : menuItem(settings))}
        {!IS_CRM_PORTAL && !narrow && (
          <Box sx={{ mt: 0.5 }}>
            <SiteSwitcher site={site} onChange={switchSite} />
          </Box>
        )}
      </Box>
    </Box>
  );

  const accountName = admin?.username || "Admin";
  const accountEmail = admin?.email || "";

  return (
    <Box className="app-shell" sx={{ display: "flex", height: "100dvh", bgcolor: "background.default" }}>
      <GlobalStyles styles={printStyles} />

      <Box
        className="app-sidebar"
        sx={{ width: { md: sidebarWidth }, flexShrink: { md: 0 }, transition: "width .2s ease" }}
      >
        {isDesktop && IS_CRM_PORTAL ? (
          <Box sx={{ width: RAIL_WIDTH, height: "100%", borderRight: 1, borderColor: "divider", overflow: "hidden" }}>
            <CrmRail
              items={crmItems}
              settings={settings}
              onNavigate={go}
              add={[may("leads.create") && "single", may("import.create") && "bulk"].filter(Boolean)}
              onAddLead={addLead}
              onHome={() => go("/dashboard")}
            />
          </Box>
        ) : isDesktop ? (
          <Box
            sx={{
              width: sidebarWidth,
              transition: "width .2s ease",
              height: "100%",
              borderRight: 1,
              borderColor: "divider",
              overflow: "hidden",
            }}
          >
            {drawerContent}
          </Box>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            slotProps={{ root: { keepMounted: true } }}
            sx={{
              "& .MuiDrawer-paper": {
                width: DRAWER_WIDTH,
                maxWidth: "85vw",
                boxSizing: "border-box",
                borderRadius: 0,
                border: 0,
              },
            }}
          >
            {drawerContent}
          </Drawer>
        )}
      </Box>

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
                  separator={IS_CRM_PORTAL ? <ChevronRight size={14} /> : "/"}
                  sx={{
                    minWidth: 0,
                    "& .MuiBreadcrumbs-ol": { flexWrap: "nowrap" },
                    // a phone shows the page's own name only, so nothing to separate
                    "& .MuiBreadcrumbs-separator": { display: { xs: IS_CRM_PORTAL ? "flex" : "none", sm: "flex" } },
                  }}
                >
                  {IS_CRM_PORTAL ? (
                    <IconButton size="small" aria-label="Home" onClick={() => go("/dashboard")} sx={{ color: "text.secondary" }}>
                      <Home size={17} />
                    </IconButton>
                  ) : (
                    <Typography noWrap color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>
                      {crumbMain}
                    </Typography>
                  )}
                  <Typography noWrap component="h1" title={crumbSub} sx={{ fontWeight: 500 }}>
                    {crumbSub}
                  </Typography>
                </Breadcrumbs>
                </Stack>
              )}
            </Stack>

            {/* below lg there is a search icon instead: the menu button and page name need the room */}
            {!IS_CRM_PORTAL && (
              <Box role="search" sx={{ flex: "0 1 clamp(320px, 34vw, 600px)", minWidth: 0, display: { xs: "none", lg: "block" } }}>
                <GlobalSearch {...searchIn} />
              </Box>
            )}

            <Stack
              direction="row"
              // the search box gives way before anything here is cut or covered
              sx={{ flex: "1 1 0", minWidth: { xs: 0, sm: "max-content" }, alignItems: "center", justifyContent: "flex-end", gap: 0.5 }}
            >
              {path === "/dashboard" && !location.search.includes("customize") && <CustomizeButton />}
              {!IS_CRM_PORTAL && (
                <>
                  <IconButton
                    aria-label="Search"
                    onClick={() => setSearching(true)}
                    sx={{ display: { xs: "inline-flex", lg: "none" } }}
                  >
                    <Search size={18} />
                  </IconButton>
                  <NotificationBell newEnquiries={enq.new} newSupport={enq.support} enquiriesAt={enquiriesAt} showInvoices={canSeeBills} />
                  <Divider orientation="vertical" flexItem sx={{ my: 1, mx: 0.75, display: { xs: "none", sm: "block" } }} />
                </>
              )}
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
            <Outlet key={site} context={{ admin, canSeeBills, enquiriesAt, site, setNamed }} />
          ) : (
            <Alert severity="info">Your role doesn&apos;t include this page. Ask the super admin if you need it.</Alert>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default Dashboard;
