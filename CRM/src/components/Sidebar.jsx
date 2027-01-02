import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Badge from "@mui/material/Badge";
import ButtonBase from "@mui/material/ButtonBase";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { CHOSEN } from "../theme";
import AppDownload from "./AppDownload";

// The menu at the side, the same file in ../../../AdminPanel and ../../../CRM (docs/design.md):
// white, its pages in groups with a line between them, the open page on a wash of the brand's
// colour. A round button on its edge closes it down to icons.
const WIDTH = 240;
const NARROW = 68;

// How a row looks
const rowSx = (narrow) => ({
  width: "100%",
  minWidth: 0,
  minHeight: { xs: 44, md: 34 },
  justifyContent: narrow ? "center" : "flex-start",
  gap: 1.5,
  px: narrow ? 0 : 1.25,
  py: 0,
  borderRadius: 1,
  fontFamily: "inherit",
  fontSize: 14.5,
  fontWeight: 500,
  textAlign: "left",
  color: (t) => `color-mix(in srgb, ${t.vars.palette.text.primary} 76%, var(--mix-bg))`,
  "&:hover": { bgcolor: "action.hover", color: "text.primary" },
  "&.Mui-focusVisible": { boxShadow: (t) => `inset 0 0 0 2px ${t.vars.palette.secondary.main}` },
  "& svg": { width: 18, height: 18, flex: "none" },
});

// Each page's icon in its own colour, by the row's name: a colour says the same thing in both apps
const ICON_COLORS = {
  Leads: "#e5484d",
  Reports: "#8e4ec6",
  Telecallers: "#d9730d",
  Phones: "#0d9488",
  "Meta leads": "#0866ff",
  Integrations: "#5b5bd6",
  Forms: "#0891b2",
  API: "#7c3aed",
  WhatsApp: "#1fa855",
  Channels: "#1fa855",
  Messages: "#0a84c6",
  Templates: "#8e4ec6",
  "Template library": "#5b5bd6",
  Campaigns: "#e5484d",
  Automation: "#d99a00",
  Spend: "#0d9488",
  "CRM settings": "#475569",
  "Lead fields": "#3e63dd",
  "Lead stages": "#0d9488",
  "Call outcomes": "#d9730d",
  Products: "#a8652a",
  "Sources & industries": "#8e4ec6",
  Account: "#3e63dd",
  Team: "#0a84c6",
  "Plan & billing": "#1fa855",
  Settings: "#64748b",
  Dashboard: "#3e63dd",
  Clients: "#0a84c6",
  Invoices: "#8e4ec6",
  Bills: "#1fa855",
  Expenses: "#e5484d",
  "Wallet & Ledger": "#0d9488",
  "My Wallet": "#0d9488",
  Loans: "#d9730d",
  Enquiries: "#d6409f",
  Blogs: "#3e63dd",
  "Case studies": "#a8652a",
  "Website analytics": "#0d9488",
  Users: "#5b5bd6",
  "Roles & permissions": "#d99a00",
};
const tint = (label, icon) => (
  <Box component="span" sx={{ display: "flex", color: `color-mix(in srgb, ${ICON_COLORS[label] || "currentcolor"} var(--icon-keep), #fff)` }}>
    {icon}
  </Box>
);

// item: { to, label, icon, selected, badge, waiting, soon }. `waiting`: the badge is something to look at, not a
// plain count. `soon`: not built yet, so it opens nothing
function SideRow({ item, narrow, onGo }) {
  return (
    <Tooltip title={narrow ? `${item.label}${item.soon ? " (soon)" : ""}` : ""} placement="right">
      <ButtonBase
        onClick={item.soon ? undefined : () => onGo(item.to)}
        aria-disabled={item.soon}
        disableRipple={item.soon}
        aria-label={narrow ? item.label : undefined}
        aria-current={item.selected ? "page" : undefined}
        sx={[rowSx(narrow), item.soon && { cursor: "default", "&, &:hover": { color: "text.secondary", bgcolor: "transparent" } }, item.selected && { fontWeight: 500, color: CHOSEN.text, bgcolor: CHOSEN.bg, "&:hover": { color: CHOSEN.text, bgcolor: CHOSEN.bg } }]}
      >
        <Badge variant="dot" color="secondary" invisible={!narrow || !item.waiting || !item.badge}>
          {item.soon ? item.icon : tint(item.label, item.icon)}
        </Badge>
        {!narrow && (
          <>
            <Typography component="span" noWrap sx={{ flex: 1, font: "inherit" }}>
              {item.label}
            </Typography>
            {item.soon && <Box component="span" sx={{ px: 0.75, borderRadius: 0.75, bgcolor: "action.hover", fontSize: 12.5, lineHeight: "20px" }}>Soon</Box>}
            {item.badge > 0 && (
              <Box
                component="span"
                sx={
                  item.waiting
                    ? { minWidth: 24, px: 0.75, borderRadius: 0.75, bgcolor: "secondary.main", color: "#fff", fontSize: 12.5, fontWeight: 500, lineHeight: "20px", textAlign: "center" }
                    : { fontSize: 13, fontWeight: 400, color: "text.secondary" }
                }
              >
                {item.badge}
              </Box>
            )}
          </>
        )}
      </ButtonBase>
    </Tooltip>
  );
}

// A group kept shut: one row with its name, which opens the pages under it. It opens by itself
// while one of its pages is the open one
function FoldedGroup({ group, narrow, onGo }) {
  const [chosen, setChosen] = useState(null); // open or shut, once they pressed it
  const inside = group.items.some((i) => i.selected);
  const shown = chosen ?? inside;
  return (
    <>
      <Tooltip title={narrow ? group.label : ""} placement="right">
        <ButtonBase onClick={() => setChosen(!shown)} aria-label={narrow ? group.label : undefined} aria-expanded={shown} sx={[rowSx(narrow), inside && !shown && { fontWeight: 500, color: CHOSEN.text }]}>
          {tint(group.label, group.icon)}
          {!narrow && (
            <>
              <Typography component="span" noWrap sx={{ flex: 1, font: "inherit" }}>
                {group.label}
              </Typography>
              <Box component={ChevronDown} aria-hidden sx={{ transition: "transform .2s ease", transform: shown ? "rotate(180deg)" : "none" }} />
            </>
          )}
        </ButtonBase>
      </Tooltip>
      {shown && (
        <Stack spacing={0.25} sx={{ pl: narrow ? 0 : 1.5 }}>
          {group.items.map((item) => (
            <SideRow key={item.to} item={item} narrow={narrow} onGo={onGo} />
          ))}
        </Stack>
      )}
    </>
  );
}

// groups: [{ label, items }], a group of one goes without its name; `folded` (with an `icon`): shut until
// pressed; `bottom`: at the foot of the menu. isDesktop: beside the page,
// else a drawer (open, onClose). In the footer: `note` above, `extra` below, `app`: with the phone app to download. logoHeight: the page's header beside it, so their lines meet.
export default function Sidebar({ logo, logoHeight, groups, settings, note, extra, app = true, narrow, onToggle, onGo, isDesktop, open, onClose }) {
  // on a low screen the menu scrolls: bring the open page's row into it
  const nav = useRef(null);
  const here = groups.flatMap((g) => g.items).find((i) => i.selected)?.to;
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [here, open]);
  const line = { borderTop: 1, borderColor: "divider" };
  const content = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", bgcolor: "background.paper" }}>
      <Stack direction="row" sx={{ height: logoHeight, flexShrink: 0, px: narrow ? 0 : 2, alignItems: "center", justifyContent: narrow ? "center" : "flex-start" }}>
        {logo}
      </Stack>
      <Box ref={nav} component="nav" aria-label="Main" sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflowY: "auto", scrollbarWidth: "thin", ...line }}>
        {groups.map((group, i) => (
          <Stack key={group.label} spacing={0.25} sx={{ flexShrink: 0, px: 1.25, py: 1, ...(group.bottom && { mt: "auto" }), ...(i > 0 && line) }}>
            {!group.folded && !narrow && group.items.length > 1 && i > 0 && (
              <Typography sx={{ px: 1.25, pb: 0.5, fontSize: 12.5, fontWeight: 500, color: "text.secondary" }}>
                {group.label}
              </Typography>
            )}
            {group.folded ? <FoldedGroup group={group} narrow={narrow} onGo={onGo} /> : group.items.map((item) => <SideRow key={item.to} item={item} narrow={narrow} onGo={onGo} />)}
          </Stack>
        ))}
      </Box>
      {/* stays put while the menu above scrolls */}
      <Stack spacing={0.25} sx={{ flexShrink: 0, px: 1.25, py: 1.25, ...line }}>
        {note}
        {app && <AppDownload iconOnly={narrow} sx={rowSx(narrow)} />}
        {settings && <SideRow item={settings} narrow={narrow} onGo={onGo} />}
        {extra}
      </Stack>
    </Box>
  );
  if (!isDesktop) {
    return (
      <Drawer open={open} onClose={onClose} sx={{ "& .MuiDrawer-paper": { width: WIDTH + 40, maxWidth: "85vw", border: 0, borderRadius: 0 } }}>
        {content}
      </Drawer>
    );
  }
  const width = narrow ? NARROW : WIDTH;
  const label = narrow ? "Open sidebar" : "Close sidebar";
  return (
    <Box className="app-sidebar" sx={{ position: "relative", zIndex: 5, width, flexShrink: 0, transition: "width .2s ease" }}>
      <Box sx={{ height: "100%", overflow: "hidden", borderRight: 1, borderColor: "divider" }}>{content}</Box>
      <Tooltip title={label} placement="right">
        <IconButton
          aria-label={label}
          aria-expanded={!narrow}
          onClick={onToggle}
          sx={{
            position: "absolute",
            top: (logoHeight - 26) / 2,
            right: -13,
            width: 26,
            height: 26,
            p: 0,
            borderRadius: "50%",
            bgcolor: "background.paper",
            color: "text.secondary",
            border: 1,
            borderColor: "divider",
            boxShadow: "0 1px 4px rgba(0,0,0,.12)",
            "&:hover": { bgcolor: "background.paper", color: "text.primary" },
          }}
        >
          {narrow ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        </IconButton>
      </Tooltip>
    </Box>
  );
}
