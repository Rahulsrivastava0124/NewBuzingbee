import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { Plus, Upload, UserPlus } from "lucide-react";
import AppDownload from "./AppDownload";
import BrandMark from "./Brand";

export const RAIL_WIDTH = 84;

const label = { fontSize: 11, lineHeight: 1.2, textAlign: "center", mt: 0.5 };

// Narrow icon sidebar for the CRM portal: an "Add lead" button on top, one icon with
// its label underneath per page, with the app and Settings pinned at the bottom.
// add: the ways to add a lead this person has ("single", "bulk"); onAddLead gets the one picked
export default function CrmRail({ items, settings, onNavigate, add, onAddLead, onHome }) {
  const [addMenu, setAddMenu] = useState(null);
  const pick = (kind) => {
    setAddMenu(null);
    onAddLead(kind);
  };
  const page = (item) => (
    <ButtonBase
      key={item.label}
      onClick={() => onNavigate(item.to)}
      aria-current={item.selected ? "page" : undefined}
      sx={{
        flexDirection: "column",
        px: 0.5,
        py: 0.5,
        mx: 1,
        borderRadius: 1,
        color: item.selected ? "text.primary" : "text.secondary",
        "&:hover .rail-icon": { bgcolor: item.selected ? "primary.main" : "action.hover" },
        "&:hover": { color: "text.primary" },
      }}
    >
      <Box
        className="rail-icon"
        sx={{
          width: 44,
          height: 30,
          borderRadius: 1,
          display: "grid",
          placeItems: "center",
          bgcolor: item.selected ? "primary.main" : "transparent",
          color: item.selected ? "primary.contrastText" : "inherit",
          "& svg": { width: 19, height: 19 },
        }}
      >
        {item.icon}
      </Box>
      <Box sx={{ ...label, fontWeight: item.selected ? 600 : 400 }}>{item.label}</Box>
    </ButtonBase>
  );
  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{ display: "flex", flexDirection: "column", alignItems: "center", height: "100%", bgcolor: "background.paper" }}
    >
      <ButtonBase onClick={onHome} aria-label="Home" sx={{ height: 72, width: "100%", flexShrink: 0, display: "grid", placeItems: "center", borderBottom: 1, borderColor: "divider" }}>
        <BrandMark size={25} />
      </ButtonBase>

      <Box sx={{ flex: 1, width: "100%", overflowY: "auto", py: 1.5, display: "grid", alignContent: "start", gap: 1 }}>
        {add.length > 0 && (
          <ButtonBase
            onClick={(e) => setAddMenu(e.currentTarget)}
            aria-haspopup="menu"
            aria-expanded={Boolean(addMenu)}
            sx={{ flexDirection: "column", px: 0.5, py: 0.5, borderRadius: 1, mx: 1 }}
          >
            <Box
              sx={{
                width: 44,
                height: 30,
                borderRadius: 1,
                display: "grid",
                placeItems: "center",
                bgcolor: "primary.main",
                color: "primary.contrastText",
                boxShadow: 1,
              }}
            >
              <Plus size={18} />
            </Box>
            <Box sx={{ ...label, color: "text.primary", fontWeight: 600 }}>Add Lead</Box>
          </ButtonBase>
        )}
        <Menu
          anchorEl={addMenu}
          open={Boolean(addMenu)}
          onClose={() => setAddMenu(null)}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "left" }}
          slotProps={{ list: { subheader: <ListSubheader sx={{ lineHeight: "32px", fontSize: 11, fontWeight: 600, letterSpacing: 0.5 }}>ADD A LEAD</ListSubheader> } }}
        >
          {add.includes("single") && (
            <MenuItem onClick={() => pick("single")}>
              <ListItemIcon>
                <UserPlus size={18} />
              </ListItemIcon>
              <ListItemText primary="Add single lead" />
            </MenuItem>
          )}
          {add.includes("bulk") && (
            <MenuItem onClick={() => pick("bulk")}>
              <ListItemIcon>
                <Upload size={18} />
              </ListItemIcon>
              <ListItemText primary="Bulk upload (CSV)" />
            </MenuItem>
          )}
        </Menu>

        {items.map(page)}
      </Box>

      <Box sx={{ pt: 1, pb: 2, gap: 1.5, width: "100%", flexShrink: 0, display: "grid", borderTop: 1, borderColor: "divider" }}>
        <AppDownload
          sx={{ flexDirection: "column", gap: 0, mx: 1, px: 0.5, py: 0.5, whiteSpace: "normal", color: "text.secondary", "& svg": { my: "5.5px" }, "& .label": { ...label, fontWeight: 400 } }}
        />
        {page(settings)}
      </Box>
    </Box>
  );
}
