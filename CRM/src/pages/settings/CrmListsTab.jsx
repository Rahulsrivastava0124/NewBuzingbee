import Box from "@mui/material/Box";
import { LoadingState } from "../../components/common";
import { Card, OptionRows, SaveBar, useCrmLists } from "./crmShared";

const LISTS = [
  ["sources", "Lead sources", "Where a lead came from", "Add a lead source"],
  ["industries", "Industries", "What kind of business it is", "Add an industry"],
];

// CRM settings → Sources & industries: the choices behind those two on every lead
export default function CrmListsTab() {
  const { lists, set, move, moved, locked, counts, save, ...bar } = useCrmLists(["sources", "industries"]);
  if (!lists) return bar.error ? <SaveBar error={bar.error} /> : <LoadingState />;
  return (
    <Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1.5, alignItems: "start" }}>
        {LISTS.map(([name, title, help, add]) => (
          <Card key={name} title={title} count={lists[name].length} help={help}>
            <OptionRows items={lists[name]} onChange={(items) => set(name, items)} add={add} locked={locked[name]} counts={counts[name] || {}} moved={moved[name]} onMove={(value, to) => move(name, value, to)} canBeNone={name === "industries"} listed />
          </Card>
        ))}
      </Box>
      <SaveBar {...bar} onSave={save} onReset={bar.reset} />
    </Box>
  );
}
