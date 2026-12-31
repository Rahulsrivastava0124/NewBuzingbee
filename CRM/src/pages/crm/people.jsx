import ListSubheader from "@mui/material/ListSubheader";
import { isTelecaller } from "../../services/api";

const heading = (text) => (
  // not a choice: a click on it must not pick anything
  <ListSubheader key={text} sx={{ lineHeight: "32px", fontSize: 12.5, pointerEvents: "none" }}>
    {text}
  </ListSubheader>
);

// Who works a lead: its owner and, where there is one, the second person
export const peopleOf = (lead) => [lead.owner, lead.partner].filter((p) => p?.username);
export const namesOf = (lead) => peopleOf(lead).map((p) => p.username).join(" and ");
export const worksOn = (lead, id) => [lead.owner, lead.partner].some((p) => p && String(p._id || p) === id);

// The people a lead can be given to, for any select or menu: the office, then the
// telecallers, each under its own heading. `item` draws one person.
export const byKind = (people, item) => {
  const office = people.filter((u) => !isTelecaller(u));
  const callers = people.filter(isTelecaller);
  if (!office.length || !callers.length) return people.map(item);
  return [heading("Office"), ...office.map(item), heading("Telecallers"), ...callers.map(item)];
};
