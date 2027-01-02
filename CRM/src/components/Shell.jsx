import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { AnimatePresence, MotionConfig } from "motion/react";
import {
  ChevronDown,
  CircleUserRound,
  CreditCard,
  Database,
  FileChartColumn,
  FileText,
  GitBranch,
  Headset,
  ListChecks,
  ListTodo,
  LibraryBig,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu as MenuIcon,
  MessagesSquare,
  Package,
  Phone,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Target,
  Route,
  UserRound,
  UsersRound,
  Zap,
  IndianRupee,
  Plug,
  ClipboardList,
  LayoutDashboard,
  Webhook,
} from "lucide-react";
import { FaMeta } from "react-icons/fa6";
import { adminAPI, authHelper, crmAPI, hasAccess, isTelecaller } from "../services/api";
import { CHOSEN, STRIPE } from "../theme";
import ThemeButton from "./ThemeButton";
import { fmtDate } from "../utils/format";
import { daysLeft } from "../utils/plan";
import { LoadingState, WhatsAppIcon } from "./common";
import BrandMark, { CompanyMark } from "./Brand";
import NotificationBell from "./NotificationBell";
import Sidebar from "./Sidebar";
import Tour from "./Tour";
import { CustomizeButton } from "../pages/DashboardWidgets";
import { setDemoCompany } from "../pages/whatsapp/demoWhatsapp";

const CLOSED_KEY = "crmSidebarClosed";
const TOURED_KEY = "crmToured"; // the demo starts with its tour, once each sign-in
const HEADER = 60;
// The menu, in groups
const groupsFor = (admin) =>
  [
    {
      label: "Leads",
      items: [
        hasAccess(admin, "leads.read") && { to: "/dashboard/home", label: "Dashboard", icon: <LayoutDashboard /> },
        hasAccess(admin, "leads.read") && { to: "/dashboard/crm/leads", label: "Leads", icon: <Target /> },
        hasAccess(admin, "reports.read") && { to: "/dashboard/crm/reports", label: "Reports", icon: <FileChartColumn /> },
      ],
    },
    {
      label: "WhatsApp",
      icon: <WhatsAppIcon />,
      folded: true,
      items: hasAccess(admin, "whatsapp.read")
        ? [
            { to: "/dashboard/whatsapp?tab=number", label: "Channels", icon: <Phone /> },
            hasAccess(admin, "messages.read") && { to: "/dashboard/whatsapp?tab=messages", label: "Messages", icon: <MessagesSquare /> },
            hasAccess(admin, "templates.read") && { to: "/dashboard/whatsapp?tab=templates", label: "Templates", icon: <FileText /> },
            hasAccess(admin, "templates.create") && { to: "/dashboard/whatsapp?tab=library", label: "Template library", icon: <LibraryBig /> },
            hasAccess(admin, "campaigns.read") && { to: "/dashboard/campaigns", label: "Campaigns", icon: <Megaphone /> },
            hasAccess(admin, "whatsapp.update") && { to: "/dashboard/whatsapp?tab=auto", label: "Automation", icon: <Zap /> },
            hasAccess(admin, "whatsapp.update") && { to: "/dashboard/whatsapp?tab=spend", label: "Spend", icon: <IndianRupee /> },
          ]
        : [],
    },
    {
      label: "Communications",
      items: [
        hasAccess(admin, "leadAds.read") && { to: "/dashboard/lead-ads", label: "Meta leads", icon: <FaMeta size={18} /> },
      ],
    },
    {
      label: "Calling",
      items: [
        hasAccess(admin, "telecallers.read") && { to: "/dashboard/crm/telecallers", label: "Telecallers", icon: <Headset /> },
        hasAccess(admin, "devices.read") && { to: "/dashboard/crm/devices", label: "Phones", icon: <Smartphone /> },
      ],
    },
    {
      // ways for leads to come in by themselves (pages/Integrations.jsx)
      label: "Integrations",
      icon: <Plug />,
      folded: true,
      items: hasAccess(admin, "crmSettings.update")
        ? [
            { to: "/dashboard/integrations/forms", label: "Forms", icon: <ClipboardList /> },
            { to: "/dashboard/integrations/api", label: "API", icon: <Webhook /> },
          ]
        : [],
    },
    {
      // what the CRM offers on every lead (pages/SettingsPage.jsx)
      label: "CRM settings",
      icon: <SlidersHorizontal />,
      folded: true,
      items: hasAccess(admin, "crmSettings.update")
        ? [
            { to: "/dashboard/settings?tab=fields", label: "Lead fields", icon: <Database /> },
            { to: "/dashboard/settings?tab=stages", label: "Lead stages", icon: <GitBranch /> },
            { to: "/dashboard/settings?tab=outcomes", label: "Call outcomes", icon: <ListTodo /> },
            { to: "/dashboard/settings?tab=products", label: "Products", icon: <Package /> },
            { to: "/dashboard/settings?tab=crm", label: "Sources & industries", icon: <ListChecks /> },
          ]
        : [],
    },
    {
      label: "Account",
      icon: <CircleUserRound />,
      folded: true,
      bottom: true,
      items: [
        hasAccess(admin, "team.read") && { to: "/dashboard/team", label: "Team", icon: <UsersRound /> },
        admin.isOwner && { to: "/dashboard/plan", label: "Plan & billing", icon: <CreditCard /> },
      ],
    },
  ]
    .map((g) => ({ ...g, items: g.items.filter(Boolean) }))
    .filter((g) => g.items.length);
const SETTINGS = { to: "/dashboard/settings", label: "Settings", icon: <Settings /> }; // everyone's, in the footer
const daysOf = (n) => `${n} ${n === 1 ? "day" : "days"}`;

// A plan that is over, said once at the top of every page but the plan's own, which says it itself
function PlanNotice({ company, onPlan }) {
  if (!["due", "ended"].includes(company?.state)) return null;
  const ended = company.state === "ended";
  return (
    <Alert
      severity={ended ? "error" : "warning"}
      sx={{ mb: 1.5 }}
      action={
        onPlan && (
          <Button color="inherit" size="small" onClick={onPlan}>
            See plan
          </Button>
        )
      }
    >
      {ended
        ? `Your plan ended on ${fmtDate(company.endsAt)}. You can still see everything; adding and editing start again once it is renewed.`
        : `Your plan ended on ${fmtDate(company.endsAt)}. Renew it this week to keep working without a break.`}
    </Alert>
  );
}

// The frame of the CRM: one menu, a header, the page
export default function Shell() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const isDesktop = useMediaQuery((t) => t.breakpoints.up("md"));
  const [open, setOpen] = useState(false); // the phone's menu
  const [closed, setClosed] = useState(() => localStorage.getItem(CLOSED_KEY) === "1"); // the computer's sidebar
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState("");
  const [anchor, setAnchor] = useState(null);
  const [touring, setTouring] = useState(false);

  useEffect(() => {
    adminAPI
      .getProfile()
      .then(async ({ admin: me }) => {
        if (!me.appOnly) {
          const demo = me.company?.demo === true;
          // a demo that has joined a number of its own shows that one
          const own = demo && (await crmAPI.realWhatsapp().catch(() => null))?.account;
          setDemoCompany(demo && !own);
          setTouring(demo && !sessionStorage.getItem(TOURED_KEY));
          return setAdmin(me);
        }
        authHelper.removeToken();
        sessionStorage.setItem("portalNotice", JSON.stringify({ appOnly: true }));
        return navigate("/login", { replace: true });
      })
      .catch((err) => setError(err.message || "Could not load your account"));
    // once per visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSidebar = () => {
    localStorage.setItem(CLOSED_KEY, closed ? "0" : "1");
    setClosed(!closed);
  };
  const endTour = useCallback(() => {
    sessionStorage.setItem(TOURED_KEY, "1");
    setTouring(false);
  }, []);
  const signOut = () => {
    authHelper.removeToken();
    sessionStorage.removeItem(TOURED_KEY);
    // a fresh page: the next person to sign in here must not get this company's lists from memory
    window.location.replace("/login");
  };
  const go = (to) => {
    setOpen(false);
    setAnchor(null);
    navigate(to);
  };

  if (error) {
    return (
      <Box sx={{ minHeight: "100dvh", display: "grid", placeItems: "center", p: 3 }}>
        <Stack spacing={2.5} sx={{ alignItems: "center", textAlign: "center", maxWidth: 420 }}>
          <Box component="img" src="/android-chrome-192x192.png" alt="" sx={{ width: 72 }} />
          <Typography sx={{ fontSize: 18, fontWeight: 500 }}>{error}</Typography>
          <Stack direction="row" spacing={1.5}>
            <Button variant="contained" onClick={() => window.location.reload()}>
              Try again
            </Button>
            <Button variant="outlined" onClick={signOut}>
              Sign out
            </Button>
          </Stack>
        </Stack>
      </Box>
    );
  }
  if (!admin) return <LoadingState text="Opening CRM..." />;

  const tab = new URLSearchParams(search).get("tab");
  const withState = (item) => ({ ...item, selected: item.to.includes("?") ? item.to === `${pathname}?tab=${tab}` : pathname.startsWith(item.to) });
  const groups = groupsFor(admin).map((g) => ({ ...g, items: g.items.map(withState) }));
  // their own settings: whatever of that page isn't a row of its own above
  const settings = { ...SETTINGS, selected: pathname.startsWith(SETTINGS.to) && !groups.some((g) => g.items.some((i) => i.selected)) };
  const items = [...groups.flatMap((g) => g.items), settings];
  const trial = admin.company?.state === "trial" ? daysLeft(admin.company.endsAt) : null;
  const role = admin.isOwner ? "Owner" : admin.roleName || (isTelecaller(admin) ? "Telecaller" : admin.role === "team" ? "Team" : "Admin");
  const here = items.find((i) => i.selected)?.label || "CRM";

  // Closed, a row is its icon; the name comes up beside it
  const narrow = isDesktop && closed;
  const trialText = trial !== null && `Free trial: ${daysOf(trial)} left`;

  const account = (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label="Your account"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        sx={{ gap: 1.25, px: 0.75, minHeight: 44, borderRadius: 1, textAlign: "left", "&:hover": { bgcolor: { md: "action.hover" } }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}
      >
        <Avatar sx={{ width: 34, height: 34, fontSize: 15, fontWeight: 500, bgcolor: "primary.main", color: STRIPE }}>{admin.username.charAt(0).toUpperCase()}</Avatar>
        {isDesktop && (
          <>
            <Box sx={{ minWidth: 0, maxWidth: 200 }}>
              <Typography noWrap sx={{ fontSize: 14.5, fontWeight: 500, lineHeight: 1.3 }}>
                {admin.username}
              </Typography>
              <Typography noWrap color="text.secondary" sx={{ fontSize: 13, lineHeight: 1.3 }}>
                {role}
              </Typography>
            </Box>
            <ChevronDown size={16} />
          </>
        )}
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { minWidth: 200, mt: 0.5 } } }}
      >
        <MenuItem onClick={() => go("/dashboard/settings?tab=profile")}>
          <ListItemIcon>
            <UserRound size={17} />
          </ListItemIcon>
          Your profile
        </MenuItem>
        <MenuItem onClick={() => go("/dashboard/settings#support")}>
          <ListItemIcon>
            <LifeBuoy size={17} />
          </ListItemIcon>
          Help &amp; support
        </MenuItem>
        {admin.company?.demo && (
          <MenuItem
            onClick={() => {
              setAnchor(null);
              setTouring(true);
            }}
          >
            <ListItemIcon>
              <Route size={17} />
            </ListItemIcon>
            Show the tour
          </MenuItem>
        )}
        <MenuItem onClick={signOut}>
          <ListItemIcon>
            <LogOut size={17} />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
    </>
  );

  // less movement for who asked their computer for it
  return (
    <MotionConfig reducedMotion="user">
      <Box sx={{ display: "flex", height: "100dvh", bgcolor: "background.default" }}>
        <Sidebar
          logo={
            narrow ? (
              <Box component="img" src="/android-chrome-192x192.png" alt="BuzingBee" sx={{ width: 38, height: 38 }} />
            ) : (
              <Stack direction="row" sx={{ alignItems: "center", gap: 1.25 }}>
                <BrandMark size={46} />
                <Typography sx={{ fontSize: 17, fontWeight: 500 }}>CRM</Typography>
              </Stack>
            )
          }
          logoHeight={HEADER}
          groups={groups}
          settings={settings}
          app={isTelecaller(admin)} // only they work with it
          note={
            trialText && (
              <Tooltip title={narrow ? trialText : ""} placement="right">
                <Typography noWrap sx={{ px: narrow ? 0 : 1.25, pb: 0.75, fontSize: 13, fontWeight: 500, textAlign: narrow ? "center" : "left", color: CHOSEN.text }}>
                  {narrow ? daysOf(trial) : trialText}
                </Typography>
              </Tooltip>
            )
          }
          narrow={narrow}
          onToggle={toggleSidebar}
          onGo={go}
          isDesktop={isDesktop}
          open={open}
          onClose={() => setOpen(false)}
        />
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          {/* whose CRM it is, and who you are; on a phone the page's name and the menu button too */}
          <Stack
            component="header"
            direction="row"
            // md: clear of the round button on the menu's edge
            sx={{ height: HEADER + 1, flexShrink: 0, alignItems: "center", justifyContent: "space-between", gap: 1, pl: { xs: 1, md: 3 }, pr: { xs: 1, md: 1.5 }, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}
          >
            {isDesktop ? (
              // the menu shows which page is open; this says it to a screen reader
              <Box component="h1" aria-label={here} sx={{ m: 0, minWidth: 0, display: "flex" }}>
                <CompanyMark company={admin.company} />
              </Box>
            ) : (
              <Stack direction="row" sx={{ minWidth: 0, alignItems: "center", gap: 1.5 }}>
                {/* the bee alone: the whole logo leaves no room for the company's name */}
                <Box component="img" src="/android-chrome-192x192.png" alt="BuzingBee" sx={{ width: 34, height: 34, flexShrink: 0 }} />
                <Box sx={{ minWidth: 0 }}>
                  <CompanyMark company={admin.company} small />
                  <Typography component="h1" noWrap color="text.secondary" sx={{ fontSize: 13, lineHeight: 1.3 }}>
                    {here}
                  </Typography>
                </Box>
              </Stack>
            )}
            <Stack direction="row" sx={{ flexShrink: 0, alignItems: "center", gap: { md: 1 } }}>
              {pathname === "/dashboard/home" && !search.includes("customize") && <CustomizeButton />}
              <ThemeButton />
              <NotificationBell />
              {account}
              {!isDesktop && (
                <IconButton onClick={() => setOpen(true)} aria-label="Open menu" sx={{ width: 44, height: 44 }}>
                  <MenuIcon />
                </IconButton>
              )}
            </Stack>
          </Stack>
          <Box component="main" sx={{ position: "relative", flex: 1, overflowY: "auto", p: "10px", pb: 3, "&:has(> .flush)": { p: 0, "& > .MuiAlert-root": { m: 1.5 } } }}>
            {pathname !== "/dashboard/plan" && <PlanNotice company={admin.company} onPlan={admin.isOwner ? () => go("/dashboard/plan") : null} />}
            {/* a page their role doesn't have, opened by its address */}
            {pathname === "/dashboard" || items.some((i) => i.selected) ? (
              <Outlet context={{ admin, setAdmin, role }} />
            ) : (
              <Alert severity="info">Your role doesn&apos;t include this page. Ask your admin if you need it.</Alert>
            )}
          </Box>
        </Box>
        <AnimatePresence>{touring && <Tour key="tour" items={items} onGo={go} onEnd={endTour} />}</AnimatePresence>
      </Box>
    </MotionConfig>
  );
}
