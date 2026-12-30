import ListSubheader from "@mui/material/ListSubheader";
import { isTelecaller } from "../../services/api";

const heading = (text) => (
  // not a choice: a click on it must not pick anything
  <ListSubheader key={text} sx={{ lineHeight: "32px", fontSize: 12.5, pointerEvents: "none" }}>
    {text}
  </ListSubheader>
);

// The people a lead can be given to, for any select or menu: the office, then the
// telecallers, each under its own heading. `item` draws one person.
export const byKind = (people, item) => {
  const office = people.filter((u) => !isTelecaller(u));
  const callers = people.filter(isTelecaller);
  if (!office.length || !callers.length) return people.map(item);
  return [heading("Office"), ...office.map(item), heading("Telecallers"), ...callers.map(item)];
};
