import { useState } from "react";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import { Plus, Upload, UserPlus } from "lucide-react";

export const RAIL_WIDTH = 84;

const label = { fontSize: 11, lineHeight: 1.2, textAlign: "center", mt: 0.5 };

// Narrow icon sidebar for the CRM portal: an "Add lead" button on top, one icon with
// its label underneath per page, and the account avatar pinned at the bottom.
// onAddLead("single" | "bulk")
export default function CrmRail({ items, onNavigate, onAddLead, initial, onAccount, onHome }) {
  const [addMenu, setAddMenu] = useState(null);
  const pick = (kind) => {
    setAddMenu(null);
    onAddLead(kind);
  };
  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{ display: "flex", flexDirection: "column", alignItems: "center", height: "100%", bgcolor: "background.paper" }}
    >
      <ButtonBase onClick={onHome} aria-label="Go to leads" sx={{ height: 64, width: "100%", flexShrink: 0, borderBottom: 1, borderColor: "divider" }}>
        <Box component="img" src="/android-chrome-192x192.png" alt="BuzingBee" sx={{ width: 38, height: 38 }} />
      </ButtonBase>

      <Box sx={{ flex: 1, width: "100%", overflowY: "auto", py: 1.5, display: "grid", alignContent: "start", gap: 1 }}>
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
              borderRadius: 1.5,
              display: "grid",
              placeItems: "center",
              bgcolor: "primary.main",
              color: "primary.contrastText",
              boxShadow: 1,
            }}
          >
            <Plus size={18} />
          </Box>
          <Box sx={{ ...label, color: "primary.dark", fontWeight: 600 }}>Add Lead</Box>
        </ButtonBase>
        <Menu
          anchorEl={addMenu}
          open={Boolean(addMenu)}
          onClose={() => setAddMenu(null)}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "left" }}
          slotProps={{ list: { subheader: <ListSubheader sx={{ lineHeight: "32px", fontSize: 11, fontWeight: 600, letterSpacing: 0.5 }}>ADD A LEAD</ListSubheader> } }}
        >
          <MenuItem onClick={() => pick("single")}>
            <ListItemIcon>
              <UserPlus size={18} />
            </ListItemIcon>
            <ListItemText primary="Add single lead" />
          </MenuItem>
          <MenuItem onClick={() => pick("bulk")}>
            <ListItemIcon>
              <Upload size={18} />
            </ListItemIcon>
            <ListItemText primary="Bulk upload (CSV)" />
          </MenuItem>
        </Menu>

        {items.map((item) => (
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
              color: item.selected ? "primary.dark" : "text.secondary",
              "&:hover .rail-icon": { bgcolor: item.selected ? "primary.main" : "action.hover" },
              "&:hover": { color: item.selected ? "primary.dark" : "text.primary" },
            }}
          >
            <Box
              className="rail-icon"
              sx={{
                width: 44,
                height: 30,
                borderRadius: 1.5,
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
        ))}
      </Box>

      <Box sx={{ py: 2, width: "100%", display: "grid", placeItems: "center", borderTop: 1, borderColor: "divider" }}>
        <Tooltip title="Account" placement="right">
          <ButtonBase onClick={onAccount} aria-label="Open account menu" aria-haspopup="menu" sx={{ borderRadius: "50%" }}>
            <Avatar sx={{ width: 34, height: 34, fontSize: 14, bgcolor: "primary.main", color: "primary.contrastText" }}>{initial}</Avatar>
          </ButtonBase>
        </Tooltip>
      </Box>
    </Box>
  );
}
