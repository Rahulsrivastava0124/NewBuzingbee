import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import ButtonBase from "@mui/material/ButtonBase";
import MuiMenu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Chip from "@mui/material/Chip";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import GlobalStyles from "@mui/material/GlobalStyles";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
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
  PORTAL_LABELS,
  IS_CRM_PORTAL,
  canUseCrm,
  hasAccess,
  portalHost,
} from "../services/api";
import { Smartphone, Download, Headset, Archive, ArrowLeft, CalendarClock, ChevronRight, Home, ListChecks, PhoneCall, Users, BookOpen, HandCoins, Wallet, ChevronDown, Briefcase, Contact, FileText, Inbox, LayoutDashboard, LogOut, Menu, KeyRound, PanelLeftClose, PanelLeftOpen, ReceiptText, Search, Settings, ShieldCheck, Target, TrendingUp, UserRound } from "lucide-react";
import BrandMark from "../components/Brand";
import CrmRail, { RAIL_WIDTH } from "../components/CrmRail";
import SiteSwitcher from "../components/SiteSwitcher";
import { getBlogSite, setBlogSite } from "../services/api";
import { useFeedback } from "../components/Feedback";
import NotificationBell from "../components/NotificationBell";

const DRAWER_WIDTH = 280;
// Desktop sidebar closed down to icons only; the choice is remembered per browser
const COLLAPSED_WIDTH = 72;
const COLLAPSED_KEY = "adminSidebarCollapsed";
const TOPBAR_HEIGHT = 52;
const SIDEBAR_BG = "background.paper";
const SIDEBAR_KEY = "adminSidebarSections";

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
  const [newEnqCount, setNewEnqCount] = useState(0);
  const [admin, setAdmin] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const initial = (admin?.username || "A").charAt(0).toUpperCase();
  const [search, setSearch] = useState("");
  const [openSections, setOpenSections] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SIDEBAR_KEY) || "null");
      if (saved && typeof saved === "object") return saved;
    } catch {
      // ignore corrupt storage
    }
    return { Content: true, Finance: true, Manage: true };
  });

  const path = location.pathname;
  const statusFromQuery = new URLSearchParams(location.search).get("status");
  const statusTab = new URLSearchParams(location.search).get("tab");
  // Settings pages that shape the CRM (the rail's "Customize" item)
  const CRM_TABS = ["fields", "stages", "outcomes", "products", "crm"];

  useEffect(() => {
    let cancelled = false;
    const loadCounts = async () => {
      try {
        const [stats, csStats, enqStats] = await Promise.all([
          blogAPI.getStats(),
          caseStudyAPI.getStats().catch(() => ({ total: 0 })),
          enquiryAPI.getStats().catch(() => ({ new: 0 })),
        ]);
        if (cancelled) return;
        setCounts({ total: stats.total || 0 });
        setCsCount(csStats.total || 0);
        setNewEnqCount(enqStats.new || 0);
      } catch {
        // sidebar counts are best-effort
      }
    };
    loadCounts();
    return () => {
      cancelled = true;
    };
  }, [path, site]);

  // crm.buzingbee.com is the CRM alone (plus the person's own settings)
  useEffect(() => {
    if (IS_CRM_PORTAL && !/^\/dashboard\/(crm|settings)/.test(path)) {
      navigate("/dashboard/crm/leads", { replace: true });
    }
  }, [path, navigate]);

  // Leave BuzingBee-only pages when switching to another website
  useEffect(() => {
    if (
      site === "hustlershive" &&
      /^\/dashboard\/(finance|case-stud|create-case|edit-case|settings)/.test(path)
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

  const toggleSection = (label) =>
    setOpenSections((prev) => ({ ...prev, [label]: !prev[label] }));

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, JSON.stringify(openSections));
    } catch {
      // storage unavailable (private mode); sidebar state just won't persist
    }
  }, [openSections]);

  const handleLogout = () => {
    authHelper.removeToken();
    notify("You've been signed out", "info");
    navigate("/login");
  };

  const go = (to) => {
    navigate(to);
    setMobileOpen(false);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(`/dashboard/blogs${q ? `?search=${encodeURIComponent(q)}` : ""}`);
  };

  // Finance is BuzingBee's own books, so it never appears on another website's dashboard.
  // Wait for the profile so the Finance group doesn't flash for users without access.
  const canSeeBills =
    site === "buzingbee" &&
    Boolean(admin) &&
    (admin.role === "super" || admin.showBills !== false);

  const salesSection = {
    label: "Sales",
    items: [
      {
        to: "/dashboard/crm/leads",
        label: "Leads (CRM)",
        icon: <Target />,
        selected: path.startsWith("/dashboard/crm/leads"),
      },
      // which field phones are syncing/recording: the Field phones feature
      ...(hasAccess(admin, "devices")
        ? [
            {
              to: "/dashboard/crm/devices",
              label: "Field phones",
              icon: <Smartphone />,
              selected: path.startsWith("/dashboard/crm/devices"),
            },
          ]
        : []),
      // Telecallers, their leaves and payslips: the HR feature
      ...(hasAccess(admin, "hr")
        ? [
            {
              to: "/dashboard/crm/telecallers",
              label: "Telecallers",
              icon: <Headset />,
              selected: path.startsWith("/dashboard/crm/telecallers"),
            },
          ]
        : []),
      { to: "/dashboard/crm/app", label: "Mobile app", icon: <Download />, selected: path === "/dashboard/crm/app" },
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
          icon: <LayoutDashboard />,
          selected: path === "/dashboard" || path === "/dashboard/",
        },
      ],
    },
    // Blogs and case studies: users with the Content feature (the API enforces it too)
    ...(hasAccess(admin, "content")
      ? [
    {
      label: "Content",
      items: [
        {
          to: "/dashboard/blogs",
          label: "All Blogs",
          icon: <FileText />,
          badge: counts.total,
          // drafts and scheduled posts are filters on the blogs page itself
          selected: path.startsWith("/dashboard/blogs"),
        },
        {
          to: "/dashboard/case-studies",
          label: "Case Studies",
          icon: <Briefcase />,
          badge: csCount,
          selected: path.startsWith("/dashboard/case-studies"),
        },
      ],
    },
        ]
      : []),
    // Team members only see the CRM when the super admin allows it
    ...(canUseCrm(admin) ? [salesSection] : []),
    ...(canSeeBills
      ? [
    {
      label: "Finance",
      items: [
        {
          to: "/dashboard/finance/clients",
          label: "Clients",
          icon: <Contact />,
          selected: path.startsWith("/dashboard/finance/clients"),
        },
        {
          to: "/dashboard/finance/invoices",
          label: "Invoices",
          icon: <ReceiptText />,
          selected: path.startsWith("/dashboard/finance/invoices"),
        },
        {
          to: "/dashboard/finance/wallet",
          label: admin?.role === "super" ? "Wallet & Ledger" : "My Wallet",
          icon: <BookOpen />,
          selected: path.startsWith("/dashboard/finance/wallet"),
        },
        {
          to: "/dashboard/finance/expenses",
          label: "Expenses",
          icon: <Wallet />,
          selected: path.startsWith("/dashboard/finance/expenses"),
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
      ],
    },
        ]
      : []),
    {
      label: "Manage",
      items: [
        ...(hasAccess(admin, "enquiries")
          ? [
              {
                to: "/dashboard/enquiries",
                label: "Enquiries",
                icon: <Inbox />,
                badge: newEnqCount,
                badgeColor: "error",
                selected: path.startsWith("/dashboard/enquiries"),
              },
            ]
          : []),
        ...(hasAccess(admin, "analytics")
          ? [
              {
                to: "/dashboard/traffic",
                label: "Traffic & Leads",
                icon: <TrendingUp />,
                selected: path.startsWith("/dashboard/traffic"),
              },
            ]
          : []),
        ...(hasAccess(admin, "users")
          ? [
              {
                to: "/dashboard/users",
                label: admin?.role === "super" ? "Users" : "Team",
                icon: <ShieldCheck />,
                selected: path.startsWith("/dashboard/users"),
              },
            ]
          : []),
        // only the super admin changes roles and permissions
        ...(admin?.role === "super"
          ? [
              {
                to: "/dashboard/permissions",
                label: "Roles & Permissions",
                icon: <KeyRound />,
                selected: path.startsWith("/dashboard/permissions"),
              },
            ]
          : []),
        settingsItem,
      ],
    },
  ];

  // Opening a page (e.g. via a link) expands the group that contains it
  useEffect(() => {
    const active = sections.find((sec) => sec.items.some((i) => i.selected));
    if (active && active.items.length > 1) {
      setOpenSections((prev) =>
        prev[active.label] ? prev : { ...prev, [active.label]: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, statusFromQuery]);

  const getBreadcrumb = () => {
    if (path === "/dashboard" || path === "/dashboard/") {
      return ["Dashboard", "Overview"];
    }
    if (path.startsWith("/dashboard/blogs")) {
      if (statusFromQuery === "draft") return ["Content", "Drafts"];
      if (statusFromQuery === "scheduled") return ["Content", "Scheduled"];
      return ["Content", "All Blogs"];
    }
    if (path.startsWith("/dashboard/blog/")) return ["Content", "Blog"];
    if (path.startsWith("/dashboard/create-blog")) return ["Content", "Create Blog"];
    if (path.startsWith("/dashboard/edit-blog")) return ["Content", "Edit Blog"];
    if (path.startsWith("/dashboard/case-studies")) return ["Content", "Case Studies"];
    if (path.startsWith("/dashboard/create-case-study")) return ["Content", "New Case Study"];
    if (path.startsWith("/dashboard/edit-case-study")) return ["Content", "Edit Case Study"];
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
    if (path.startsWith("/dashboard/crm/devices")) return ["Sales", "Field phones"];
    if (path.startsWith("/dashboard/crm/telecallers")) return ["Sales", "Telecallers"];
    if (path === "/dashboard/crm/app") return ["Sales", "Mobile app"];
    if (path.startsWith("/dashboard/crm")) {
      const views = { today: "Follow-ups", open: "All Leads", upcoming: "Upcoming", closed: "Closed" };
      return ["Sales", (IS_CRM_PORTAL && views[new URLSearchParams(location.search).get("view") || "today"]) || "Leads"];
    }
    if (path.startsWith("/dashboard/enquiries")) return ["Manage", "Enquiries"];
    if (path.startsWith("/dashboard/traffic")) return ["Analytics", "Traffic & Leads"];
    if (path.startsWith("/dashboard/users")) return ["Manage", "Users"];
    if (path.startsWith("/dashboard/permissions")) return ["Manage", "Roles & Permissions"];
    if (path.startsWith("/dashboard/settings")) return ["Manage", "Settings"];
    return ["Dashboard", "Overview"];
  };

  const [crumbMain, crumbSub] = getBreadcrumb();
  // React Router counts in-app history entries; with none (opened from a link or a
  // new tab) there is nothing to go back to, so the back arrow is hidden
  const canGoBack = (window.history.state?.idx ?? 0) > 0;

  // CRM portal: the lead views and settings, as icons in a narrow rail (CrmRail).
  // The views are the Leads page's tabs, opened by ?view=
  const view = new URLSearchParams(location.search).get("view") || "today";
  const onLeads = path === "/dashboard/crm/leads";
  const isManager = hasAccess(admin, "crmSettings");
  const crmItems = [
    { to: "/dashboard/crm/leads?view=today", label: "Follow-ups", icon: <PhoneCall />, selected: onLeads && view === "today" },
    { to: "/dashboard/crm/leads?view=open", label: "All Leads", icon: <Users />, selected: (onLeads && view === "open") || path.startsWith("/dashboard/crm/leads/") },
    { to: "/dashboard/crm/leads?view=upcoming", label: "Upcoming", icon: <CalendarClock />, selected: onLeads && view === "upcoming" },
    { to: "/dashboard/crm/leads?view=closed", label: "Closed", icon: <Archive />, selected: onLeads && view === "closed" },
    ...(hasAccess(admin, "devices")
      ? [{ to: "/dashboard/crm/devices", label: "Phones", icon: <Smartphone />, selected: path.startsWith("/dashboard/crm/devices") }]
      : []),
    ...(hasAccess(admin, "hr")
      ? [{ to: "/dashboard/crm/telecallers", label: "Telecallers", icon: <Headset />, selected: path.startsWith("/dashboard/crm/telecallers") }]
      : []),
    { to: "/dashboard/crm/app", label: "Mobile app", icon: <Download />, selected: path === "/dashboard/crm/app" },
    ...(isManager
      ? [
          { to: "/dashboard/settings?tab=fields", label: "Customize", icon: <ListChecks />, selected: path.startsWith("/dashboard/settings") && CRM_TABS.includes(statusTab) },
        ]
      : []),
    { ...settingsItem, selected: path.startsWith("/dashboard/settings") && !(isManager && CRM_TABS.includes(statusTab)) },
  ];
  // "Add Lead" opens the quick add panel (single) or the CSV import (bulk) on the Leads page
  const addLead = (kind = "single") => {
    navigate("/dashboard/crm/leads?view=open", { state: kind === "bulk" ? { importing: true } : { prefill: {} } });
    setMobileOpen(false);
  };

  // Finance, case studies and company settings only hold BuzingBee data
  const hiddenForSite = { hustlershive: ["Finance", "Case Studies", "Settings"] }[site] || [];
  const visibleSections = IS_CRM_PORTAL
    ? [{ label: "CRM", items: crmItems }]
    : sections
        .filter((s) => !hiddenForSite.includes(s.label))
        .map((s) => ({ ...s, items: s.items.filter((i) => !hiddenForSite.includes(i.label)) }))
        .filter((s) => s.items.length);

  // Desktop sidebar closed to icons: every page as an icon with its name in a tooltip
  const narrow = isDesktop && collapsed && !IS_CRM_PORTAL;
  const sidebarWidth = IS_CRM_PORTAL ? RAIL_WIDTH : narrow ? COLLAPSED_WIDTH : DRAWER_WIDTH;

  const iconRail = (
    <List disablePadding sx={{ display: "grid", gap: 0.5, pt: 1 }}>
      {visibleSections.flatMap((section) => section.items).map((item) => (
        <Tooltip key={item.to} title={item.label} placement="right">
          <ListItemButton
            selected={item.selected}
            onClick={() => go(item.to)}
            aria-label={item.label}
            aria-current={item.selected ? "page" : undefined}
            sx={(t) => ({
              justifyContent: "center",
              minHeight: 40,
              borderRadius: 1,
              color: "text.primary",
              "&.Mui-selected, &.Mui-selected:hover": {
                bgcolor: `color-mix(in srgb, ${t.vars.palette.primary.main} 16%, transparent)`,
                color: "primary.dark",
              },
              "& svg": { width: 20, height: 20 },
            })}
          >
            <Badge variant="dot" color={item.badgeColor || "primary"} invisible={!(item.badge > 0)}>
              {item.icon}
            </Badge>
          </ListItemButton>
        </Tooltip>
      ))}
    </List>
  );

  const drawerContent = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", bgcolor: SIDEBAR_BG }}>
      <Stack
        direction="row"
        sx={{ height: TOPBAR_HEIGHT, flexShrink: 0, px: narrow ? 0 : 2, alignItems: "center", justifyContent: narrow ? "center" : "space-between" }}
      >
        {!narrow && (
          <ButtonBase
            onClick={() => go("/dashboard")}
            aria-label="Go to dashboard"
            sx={{ borderRadius: 1, p: 0.25, "&.Mui-focusVisible": { boxShadow: "0 0 0 3px rgba(161,161,170,.5)" } }}
          >
            <BrandMark size={58} site={site} />
          </ButtonBase>
        )}
        {/* Close/open the sidebar; closed, it takes the small logo's place */}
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

      <Box component="nav" aria-label="Main" sx={{ flex: 1, overflowY: "auto", px: narrow ? 1 : 1.5, pb: 2 }}>
        {narrow ? iconRail : visibleSections.map((section) => {
          const single = section.items.length === 1;
          // Groups never toggled before (e.g. newly added ones) start open
          const isOpen = single || openSections[section.label] !== false;

          return (
            <Box key={section.label} sx={{ pt: single ? 0.5 : 1 }}>
              {!single && (
                <ButtonBase
                  onClick={() => toggleSection(section.label)}
                  aria-expanded={isOpen}
                  sx={{
                    width: "100%",
                    height: 34,
                    px: 1.5,
                    borderRadius: 1,
                    justifyContent: "space-between",
                    color: "text.primary",
                    fontSize: 15,
                    fontWeight: 600,
                    "&:hover": { color: "text.primary", bgcolor: "action.hover" },
                  }}
                >
                  {section.label}
                  <ChevronDown
                    size={18}
                    style={{
                      transition: "transform .2s ease",
                      transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)",
                    }}
                  />
                </ButtonBase>
              )}
              <Collapse in={isOpen} timeout="auto" unmountOnExit>
                <List disablePadding sx={{ display: "grid", gap: 0.25 }}>
                  {section.items.map((item) => (
                    <ListItemButton
                      key={item.to}
                      selected={item.selected}
                      onClick={() => go(item.to)}
                      aria-current={item.selected ? "page" : undefined}
                      sx={(t) => ({
                        color: "text.primary",
                        "&.Mui-selected, &.Mui-selected:hover": {
                          bgcolor: `color-mix(in srgb, ${t.vars.palette.primary.main} 16%, transparent)`,
                        },
                        "&.Mui-selected .MuiListItemIcon-root, &.Mui-selected .MuiListItemText-primary": {
                          color: "primary.dark",
                        },
                        minHeight: 36,
                        py: 0.5,
                        px: 1.5,
                        gap: 1.5,
                        borderRadius: 1,
                        "& .MuiListItemIcon-root": { minWidth: 0 },
                        "& .MuiListItemIcon-root svg": { width: 20, height: 20 },
                      })}
                    >
                      <ListItemIcon>{item.icon}</ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        slotProps={{ primary: { noWrap: true, sx: { fontSize: 15, fontWeight: item.selected ? 600 : 400 } } }}
                      />
                      {item.badge > 0 && (
                        <Chip
                          size="small"
                          label={item.badge}
                          color={item.badgeColor || "primary"}
                          sx={{ height: 20, fontSize: 11 }}
                        />
                      )}
                    </ListItemButton>
                  ))}
                </List>
              </Collapse>
            </Box>
          );
        })}
      </Box>

      {/* pinned footer: stays put while the menu above scrolls (the CRM has one website) */}
      {!IS_CRM_PORTAL && !narrow && (
        <Box sx={{ flexShrink: 0, px: 1.5, py: 1.5, borderTop: 1, borderColor: "divider" }}>
          <SiteSwitcher site={site} onChange={switchSite} />
        </Box>
      )}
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
              onNavigate={go}
              onAddLead={addLead}
              initial={initial}
              onAccount={(e) => setMenuAnchor(e.currentTarget)}
              onHome={() => go("/dashboard/crm/leads")}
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
            {/* Left and right zones share the leftover width equally, so the search stays centred */}
            <Stack direction="row" sx={{ flex: "1 1 0", minWidth: 0, alignItems: "center", gap: 1 }}>
              {!isDesktop && (
                <>
                  <IconButton aria-label="Open menu" onClick={() => setMobileOpen(true)} size="small">
                    <Menu />
                  </IconButton>
                  <Divider orientation="vertical" flexItem sx={{ my: 2 }} />
                </>
              )}
              {/* Home greets the signed-in user with their role; other pages show where you are */}
              {path === "/dashboard" || path === "/dashboard/" ? (
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: 500 }}>
                    Welcome, {admin?.username || "there"}
                  </Typography>
                  {admin?.role && (
                    <Chip size="small" color="primary" label={PORTAL_LABELS[admin.role] || admin.role} sx={{ display: { xs: "none", sm: "inline-flex" } }} />
                  )}
                </Stack>
              ) : (
                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", minWidth: 0 }}>
                {canGoBack && (
                  <IconButton aria-label="Go back" size="small" onClick={() => navigate(-1)} sx={{ ml: -0.5 }}>
                    <ArrowLeft size={18} />
                  </IconButton>
                )}
                <Breadcrumbs
                  separator={IS_CRM_PORTAL ? <ChevronRight size={14} /> : "/"}
                  sx={{ minWidth: 0, "& .MuiBreadcrumbs-ol": { flexWrap: "nowrap" } }}
                >
                  {IS_CRM_PORTAL ? (
                    <IconButton size="small" aria-label="Home" onClick={() => go("/dashboard/crm/leads")} sx={{ color: "text.secondary" }}>
                      <Home size={17} />
                    </IconButton>
                  ) : (
                    <Typography noWrap color="text.secondary" sx={{ display: { xs: "none", sm: "block" } }}>
                      {crumbMain}
                    </Typography>
                  )}
                  <Typography noWrap sx={{ fontWeight: 500 }}>
                    {crumbSub}
                  </Typography>
                </Breadcrumbs>
                </Stack>
              )}
            </Stack>

            <Box
              component="form"
              role="search"
              onSubmit={submitSearch}
              sx={{
                flex: "0 1 420px",
                minWidth: 0,
                display: { xs: "none", sm: IS_CRM_PORTAL ? "none" : "block" },
              }}
            >
              <TextField
                placeholder="Search blogs…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{
                  htmlInput: { "aria-label": "Search blogs" },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search size={16} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>

            <Stack
              direction="row"
              sx={{ flex: "1 1 0", minWidth: 0, alignItems: "center", justifyContent: "flex-end", gap: 0.5 }}
            >
              {!IS_CRM_PORTAL && (
                <>
                  <IconButton
                    aria-label="Search blogs"
                    onClick={() => navigate("/dashboard/blogs")}
                    sx={{ display: { xs: "inline-flex", sm: "none" } }}
                  >
                    <Search size={18} />
                  </IconButton>
                  <NotificationBell newEnquiries={newEnqCount} showInvoices={canSeeBills} />
                </>
              )}
              <ButtonBase
                onClick={(e) => setMenuAnchor(e.currentTarget)}
                aria-label="Open account menu"
                aria-haspopup="menu"
                aria-expanded={Boolean(menuAnchor)}
                sx={{
                  // the CRM rail has the avatar on desktop
                  display: IS_CRM_PORTAL && isDesktop ? "none" : "inline-flex",
                  borderRadius: 1,
                  p: 0.5,
                  pr: { xs: 0.5, md: 1 },
                  gap: 1,
                  minWidth: 0,
                  "&:hover": { bgcolor: "action.hover" },
                  "&.Mui-focusVisible": { boxShadow: "0 0 0 3px rgba(161,161,170,.5)" },
                }}
              >
                <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText", width: 36, height: 36 }}>
                  {initial}
                </Avatar>
                <Box sx={{ textAlign: "left", display: { xs: "none", md: "block" }, minWidth: 0, maxWidth: 180 }}>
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
            bgcolor: "background.default",
          }}
        >
          <Outlet key={site} context={{ admin, canSeeBills, site }} />
        </Box>
      </Box>
    </Box>
  );
}

export default Dashboard;
