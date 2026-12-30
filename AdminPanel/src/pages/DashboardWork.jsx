import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { ArrowRight, BellRing, Building2, ChevronRight, FileClock, FilePen, Inbox, LifeBuoy, WalletCards } from "lucide-react";
import { LoadingState, Panel } from "../components/common";
import { companyAPI } from "../services/api";
import { figures } from "./companies/plan";

const plain = (n) => n.toLocaleString("en-IN");

// The dashboard's lower half: the day's work. A request is made only by a panel that is shown.
const useLoaded = (load) => {
  const [state, setState] = useState({});
  useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setState({ data }),
      (e) => live && setState({ error: e.message }),
    );
    return () => {
      live = false;
    };
  }, [load]);
  return state;
};

const ViewAll = ({ to }) => (
  <Button component={RouterLink} to={to} endIcon={<ArrowRight />} sx={{ px: 1, flexShrink: 0 }}>
    View all
  </Button>
);

// One line of a panel, with a rule above it; `to`: the page it opens
const Row = ({ to, children }) => (
  <Box
    {...(to && { component: ButtonBase, LinkComponent: RouterLink, to })}
    sx={{
      display: "flex",
      width: "100%",
      alignItems: "center",
      justifyContent: "flex-start",
      textAlign: "left",
      gap: 1.5,
      minHeight: 44,
      py: 0.75,
      borderTop: 1,
      borderColor: "divider",
      ...(to && { "&:hover": { bgcolor: "action.hover" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "secondary.main" } }),
    }}
  >
    {children}
  </Box>
);

const s = (n, one, many = `${one}s`) => (n === 1 ? one : many);
const WAITING = {
  overdue: [FileClock, "#dc2626", (n) => `${s(n, "invoice")} past the due date`, "/dashboard/finance/invoices"],
  enquiries: [Inbox, "#7e40fa", (n) => `new ${s(n, "enquiry", "enquiries")} to answer`, "/dashboard/enquiries"],
  support: [LifeBuoy, "#0d9488", (n) => `support ${s(n, "request")} to answer`, "/dashboard/enquiries?from=support"],
  expenses: [WalletCards, "#e5a800", (n) => `${s(n, "expense")} to approve`, "/dashboard/finance/expenses"],
  drafts: [FilePen, "#6b7280", (n) => `blog ${s(n, "draft")} not published`, "/dashboard/blogs?status=draft"],
};

export function Waiting({ items }) {
  return (
    <Panel icon={<BellRing />} title="Needs your attention" hint="Open one to finish it.">
      {!items.length && <Typography color="textSecondary">Nothing is waiting for you.</Typography>}
      {items.map(({ key, n }) => {
        const [Icon, color, text, to] = WAITING[key];
        return (
          <Row key={key} to={to}>
            <Icon size={20} color={color} aria-hidden />
            <Typography sx={{ flex: 1, minWidth: 0 }}>
              <b>{plain(n)}</b> {text(n)}
            </Typography>
            <ChevronRight size={18} aria-hidden />
          </Row>
        );
      })}
    </Panel>
  );
}

export function CrmClients() {
  const { data, error } = useLoaded(companyAPI.list);
  return (
    <Panel icon={<Building2 />} title="CRM clients" hint="Who uses the CRM, and what they pay." action={<ViewAll to="/dashboard/companies" />}>
      {error ? (
        <Alert severity="error">{error}</Alert>
      ) : !data ? (
        <LoadingState text="Loading clients..." />
      ) : (
        figures(data).map(({ label, value, sub }) => (
          <Row key={label}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {label}{" "}
              <Typography component="span" color="textSecondary" sx={{ fontSize: 13.5 }}>
                ({sub[0].toLowerCase() + sub.slice(1)})
              </Typography>
            </Box>
            <b>{value}</b>
          </Row>
        ))
      )}
    </Panel>
  );
}
