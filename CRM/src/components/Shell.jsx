import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { ChartColumn, ChevronDown, CreditCard, FileChartColumn, Headset, LogOut, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, Settings, Smartphone, Target, UserRound, UsersRound } from "lucide-react";
import { adminAPI, authHelper, hasAccess, PORTAL, portalHost } from "../services/api";
import { STRIPE } from "../theme";
import { fmtDate } from "../utils/format";
import { daysLeft } from "../utils/plan";
import { LoadingState } from "./common";
import { CompanyMark, FrameLogo } from "./Brand";
import AppDownload from "./AppDownload";

const WIDTH = 252;
const CLOSED_WIDTH = 72; // icons only, as in BuzingBee's panel
const CLOSED_KEY = "crmSidebarClosed";
const itemsFor = (admin) =>
  [
    hasAccess(admin, "leads.read") && { to: "/dashboard/crm/leads", label: "Leads", icon: Target },
    hasAccess(admin, "reports.read") && { to: "/dashboard/analytics", label: "Analytics", icon: ChartColumn },
    hasAccess(admin, "reports.read") && { to: "/dashboard/crm/reports", label: "Reports", icon: FileChartColumn },
    hasAccess(admin, "telecallers.read") && { to: "/dashboard/crm/telecallers", label: "Telecallers", icon: Headset },
    hasAccess(admin, "devices.read") && { to: "/dashboard/crm/devices", label: "Phones", icon: Smartphone },
    hasAccess(admin, "team.read") && { to: "/dashboard/team", label: "Team", icon: UsersRound },
    admin.isOwner && { to: "/dashboard/plan", label: "Plan & billing", icon: CreditCard },
  ].filter(Boolean);
const SETTINGS = { to: "/dashboard/settings", label: "Settings", icon: Settings }; // everyone's, in the footer
const daysOf = (n) => `${n} ${n === 1 ? "day" : "days"}`;
// A row of the menu
const rowSx = {
  justifyContent: "flex-start",
  gap: 1.5,
  px: 1.5,
  minHeight: 44,
  borderRadius: 1,
  fontSize: 15,
  fontWeight: 500,
  color: "rgba(255,255,255,.78)",
  "&:hover": { bgcolor: "rgba(255,255,255,.08)", color: "#fff" },
  "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: -2 },
};

// Who belongs at which address; the server checks the same at sign-in
const belongs = (admin) => (PORTAL === "team.crm") === (admin.role === "team");

// A plan that is over, said once at the top of every page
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

// The frame of admin.crm and team.crm: one menu, a header, the page
export default function Shell() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isDesktop = useMediaQuery((t) => t.breakpoints.up("md"));
  const [open, setOpen] = useState(false); // the phone's menu
  const [closed, setClosed] = useState(() => localStorage.getItem(CLOSED_KEY) === "1"); // the computer's sidebar
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState("");
  const [anchor, setAnchor] = useState(null);

  useEffect(() => {
    adminAPI
      .getProfile()
      .then(({ admin: me }) => {
        if (!me.appOnly && belongs(me)) return setAdmin(me);
        authHelper.removeToken();
        sessionStorage.setItem(
          "portalNotice",
          JSON.stringify({ appOnly: me.appOnly, host: portalHost(me.role === "team" ? "team.crm" : "admin.crm") }),
        );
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
  const signOut = () => {
    authHelper.removeToken();
    navigate("/login", { replace: true });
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
          <Typography sx={{ fontSize: 18, fontWeight: 600 }}>{error}</Typography>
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

  const items = itemsFor(admin);
  const trial = admin.company?.state === "trial" ? daysLeft(admin.company.endsAt) : null;
  const role = admin.isOwner ? "Owner" : admin.roleName || (admin.role === "team" ? "Team" : "Admin");
  const here = [...items, SETTINGS].find((i) => pathname.startsWith(i.to))?.label || "CRM";

  // Closed, a row is its icon; the name comes up beside it
  const narrow = isDesktop && closed;
  const row = { ...rowSx, ...(narrow && { justifyContent: "center", px: 0 }) };
  const page = ({ to, label, icon }) => {
    const Icon = icon;
    const active = pathname.startsWith(to);
    return (
      <Tooltip key={to} title={narrow ? label : ""} placement="right">
        <ButtonBase
          onClick={() => go(to)}
          aria-current={active ? "page" : undefined}
          sx={{ ...row, ...(active && { fontWeight: 600, color: STRIPE, bgcolor: "primary.main", "&:hover": {} }) }}
        >
          <Icon size={19} />
          {!narrow && label}
        </ButtonBase>
      </Tooltip>
    );
  };

  const menu = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", bgcolor: STRIPE, color: "#fff", px: 1.5, pt: 1.25, pb: 1.5 }}>
      <Stack direction={narrow ? "column" : "row"} sx={{ mb: 2, pl: narrow ? 0 : 1, gap: 0.5, alignItems: "center", justifyContent: "space-between" }}>
        {narrow ? <Box component="img" src="/android-chrome-192x192.png" alt="BuzingBee" sx={{ width: 40, height: 40 }} /> : <FrameLogo sub="CRM" />}
        {isDesktop && (
          <Tooltip title={closed ? "Open sidebar" : "Close sidebar"} placement="right">
            <IconButton
              aria-expanded={!closed}
              onClick={toggleSidebar}
              sx={{ width: 36, height: 36, flexShrink: 0, color: rowSx.color, "&:hover": rowSx["&:hover"], "&.Mui-focusVisible": rowSx["&.Mui-focusVisible"] }}
            >
              {closed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </IconButton>
          </Tooltip>
        )}
      </Stack>
      <Stack component="nav" aria-label="Main" spacing={0.5} sx={{ flex: 1, overflowY: "auto" }}>
        {items.map(page)}
      </Stack>
      {trial !== null && (
        <Tooltip title={narrow ? `Free trial: ${daysOf(trial)} left` : ""} placement="right">
          <Typography noWrap sx={{ px: narrow ? 0 : 1.5, pb: 2, fontSize: narrow ? 13 : 13.5, textAlign: narrow ? "center" : "left", color: "primary.main" }}>
            {narrow ? daysOf(trial) : `Free trial: ${daysOf(trial)} left`}
          </Typography>
        </Tooltip>
      )}
      {/* the footer: stays put while the menu above scrolls */}
      <Stack spacing={0.5} sx={{ pt: 1.5, borderTop: "1px solid rgba(255,255,255,.12)" }}>
        <AppDownload iconOnly={narrow} sx={row} />
        {page(SETTINGS)}
      </Stack>
    </Box>
  );

  const account = (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label="Your account"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        sx={{ gap: 1.25, px: 0.75, minHeight: 44, borderRadius: 1, textAlign: "left", "&:hover": { bgcolor: { md: "action.hover" } }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}
      >
        <Avatar sx={{ width: 34, height: 34, fontSize: 15, fontWeight: 600, bgcolor: "primary.main", color: STRIPE }}>{admin.username.charAt(0).toUpperCase()}</Avatar>
        {isDesktop && (
          <>
            <Box sx={{ minWidth: 0, maxWidth: 200 }}>
              <Typography noWrap sx={{ fontSize: 14.5, fontWeight: 600, lineHeight: 1.3 }}>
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
        <MenuItem onClick={signOut}>
          <ListItemIcon>
            <LogOut size={17} />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
    </>
  );

  return (
    <Box sx={{ display: "flex", height: "100dvh", bgcolor: "background.default" }}>
      {isDesktop ? (
        <Box sx={{ width: narrow ? CLOSED_WIDTH : WIDTH, flexShrink: 0, overflow: "hidden", transition: "width .2s ease" }}>{menu}</Box>
      ) : (
        <Drawer open={open} onClose={() => setOpen(false)} sx={{ "& .MuiDrawer-paper": { width: WIDTH + 28, border: 0, borderRadius: 0 } }}>
          {menu}
        </Drawer>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* whose CRM it is, and who you are; on a phone the page's name and the menu button too */}
        <Stack
          component="header"
          direction="row"
          sx={{ height: 60, flexShrink: 0, alignItems: "center", justifyContent: "space-between", gap: 1, px: { xs: 1, md: 1.5 }, bgcolor: { xs: STRIPE, md: "background.paper" }, borderBottom: { md: 1 }, borderColor: { md: "divider" } }}
        >
          {isDesktop ? (
            // the menu shows which page is open; this says it to a screen reader
            <Box component="h1" aria-label={here} sx={{ m: 0, minWidth: 0, display: "flex" }}>
              <CompanyMark company={admin.company} />
            </Box>
          ) : (
            <Stack direction="row" sx={{ minWidth: 0, alignItems: "center", gap: 1.5, color: "#fff" }}>
              <FrameLogo
                height={30}
                sub={
                  <span role="heading" aria-level={1}>
                    {here}
                  </span>
                }
              />
              <CompanyMark company={admin.company} dark />
            </Stack>
          )}
          <Stack direction="row" sx={{ flexShrink: 0, alignItems: "center" }}>
            {account}
            {!isDesktop && (
              <IconButton onClick={() => setOpen(true)} aria-label="Open menu" sx={{ color: "#fff", width: 44, height: 44 }}>
                <MenuIcon />
              </IconButton>
            )}
          </Stack>
        </Stack>
        <Box component="main" sx={{ position: "relative", flex: 1, overflowY: "auto", p: "10px", pb: 3, "&:has(> .flush)": { p: 0, "& > .MuiAlert-root": { m: 1.5 } } }}>
          <PlanNotice company={admin.company} onPlan={admin.isOwner && pathname !== "/dashboard/plan" ? () => go("/dashboard/plan") : null} />
          {/* a page their role doesn't have, opened by its address */}
          {pathname.startsWith("/dashboard/settings") || pathname === "/dashboard" || itemsFor(admin).some((i) => pathname.startsWith(i.to)) ? (
            <Outlet context={{ admin }} />
          ) : (
            <Alert severity="info">Your role doesn&apos;t include this page. Ask your admin if you need it.</Alert>
          )}
        </Box>
      </Box>
    </Box>
  );
}
