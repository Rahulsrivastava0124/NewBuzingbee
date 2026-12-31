import Box from "@mui/material/Box";
import { LoadingState } from "../../components/common";
import { Card, OptionRows, SaveBar, useCrmLists } from "./crmShared";

// CRM settings → Products: what the company sells. A lead's "Required services" are picked from
// this list. A hidden one stays on the leads that have it but can't be picked again.
export default function ProductsTab() {
  const { lists, set, locked, counts, save, ...bar } = useCrmLists(["products"]);
  if (!lists) return bar.error ? <SaveBar error={bar.error} /> : <LoadingState />;
  return (
    <Box>
      <Card title="Products and services" count={lists.products.length} help="What a lead can ask for. A new name shows on every lead that has it.">
        <OptionRows
          items={lists.products}
          onChange={(items) => set("products", items)}
          add="Add a product or service"
          fresh={{ archived: false }}
          locked={locked.products}
          counts={counts.products || {}}
          canHide
        />
      </Card>
      <SaveBar {...bar} onSave={save} onReset={bar.reset} />
    </Box>
  );
}
