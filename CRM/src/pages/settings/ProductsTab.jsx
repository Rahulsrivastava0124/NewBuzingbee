import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { LoadingState } from "../../components/common";
import { adminAPI, hasAccess } from "../../services/api";
import { EmptyIcon, PersonIcon } from "../crm/Assigned";
import { byKind } from "../crm/people";
import { Card, OptionRows, SaveBar, useCrmLists } from "./crmShared";

const MOST = 4; // icons side by side

// Who new leads for a product go to, as the round icons of the Leads page; a click ticks people on and off
function People({ product, team, onChange }) {
  const [anchor, setAnchor] = useState(null);
  const ids = product.people || [];
  const people = team.filter((u) => ids.includes(u._id));
  const names = people.map((u) => u.username).join(", ");
  const toggle = (id) => onChange({ people: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="menu"
        aria-label={`Who gets leads for ${product.label}${names && `, now ${names}`}`}
        sx={{ display: "flex", justifyContent: "flex-start", gap: 0.5, minHeight: 36, px: 0.5, ml: { xs: -0.5, sm: "auto" }, borderRadius: 1, "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover" } }}
      >
        {people.slice(0, MOST).map((u) => (
          <PersonIcon key={u._id} name={u.username} />
        ))}
        {people.length > MOST && (
          <Box component="span" title={names} sx={{ px: 0.5, fontSize: 13, fontWeight: 600, color: "text.secondary" }}>
            +{people.length - MOST}
          </Box>
        )}
        <EmptyIcon title={people.length ? "Add or remove people" : "Choose who gets these leads"} more={people.length > 0} />
      </ButtonBase>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { minWidth: 220 } } }}>
        {byKind(team, (u) => (
          <MenuItem dense key={u._id} role="menuitemcheckbox" aria-checked={ids.includes(u._id)} onClick={() => toggle(u._id)}>
            <Checkbox size="small" checked={ids.includes(u._id)} disableRipple tabIndex={-1} sx={{ p: 0, mr: 1.25 }} />
            <ListItemText primary={u.username} />
          </MenuItem>
        ))}
        {!team.length && <MenuItem disabled>No one to choose</MenuItem>}
      </Menu>
    </>
  );
}

// CRM settings → Products: what the company sells. A lead's services are picked from this list, and
// a new lead goes to the people chosen here, in turn. A hidden one stays on the leads that have it
// but can't be picked again; deleting one asks what its leads get instead.
export default function ProductsTab() {
  const { lists, set, move, moved, locked, counts, save, ...bar } = useCrmLists(["products"]);
  const [team, setTeam] = useState([]);
  useEffect(() => {
    adminAPI
      .listUsers()
      // only people who can open leads can be given one
      .then((list) => setTeam(list.filter((u) => hasAccess(u, "leads.read"))))
      .catch(() => {});
  }, []);
  if (!lists) return bar.error ? <SaveBar error={bar.error} /> : <LoadingState />;
  return (
    <Box>
      <Card title="Products and services" count={lists.products.length} help="What a lead can ask for. Choose people on one, and its new leads go to them automatically, in turn.">
        <OptionRows
          items={lists.products}
          onChange={(items) => set("products", items)}
          add="Add a product or service"
          fresh={{ archived: false, people: [] }}
          locked={locked.products}
          counts={counts.products || {}}
          moved={moved.products}
          onMove={(value, to) => move("products", value, to)}
          canBeNone
          canHide
          extra={(o, update) => <People product={o} team={team} onChange={update} />}
        />
      </Card>
      <SaveBar {...bar} onSave={save} onReset={bar.reset} />
    </Box>
  );
}
