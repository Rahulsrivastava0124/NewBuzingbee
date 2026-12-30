import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ArrowRight, BellRing, Building2, CalendarOff, ChevronRight, FileClock, FilePen, Funnel as FunnelIcon, Headset, Inbox, LifeBuoy, PhoneMissed, UserPlus, WalletCards } from "lucide-react";
import { Funnel } from "../components/charts";
import { LoadingState, Panel } from "../components/common";
import { companyAPI, leadAPI } from "../services/api";
import { figures } from "./companies/plan";
import { callDuration, timeAgo } from "./crm/labels";
import LeadMarks from "./crm/LeadMarks";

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
  enquiries: [Inbox, "#7e40fa", (n) => `new ${s(n, "enquiry", "enquiries")} to answer`],
  support: [LifeBuoy, "#0d9488", (n) => `support ${s(n, "request")} to answer`, "/dashboard/enquiries?from=support"],
  followUps: [PhoneMissed, "#ea580c", (n) => `${s(n, "follow-up")} missed`, "/dashboard/crm/leads?view=today"],
  expenses: [WalletCards, "#e5a800", (n) => `${s(n, "expense")} to approve`, "/dashboard/finance/expenses"],
  leaves: [CalendarOff, "#2563eb", (n) => `leave ${s(n, "request")} to answer`, "/dashboard/crm/telecallers"],
  drafts: [FilePen, "#6b7280", (n) => `blog ${s(n, "draft")} not published`, "/dashboard/blogs?status=draft"],
};

export function Waiting({ items, enquiriesAt }) {
  return (
    <Panel icon={<BellRing />} title="Needs your attention" hint="Open one to finish it.">
      {!items.length && <Typography color="textSecondary">Nothing is waiting for you.</Typography>}
      {items.map(({ key, n }) => {
        const [Icon, color, text, to = enquiriesAt] = WAITING[key];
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

export function NewestLeads({ leads }) {
  return (
    <Panel icon={<UserPlus />} title="Newest leads" hint="The last five that came in." action={<ViewAll to="/dashboard/crm/leads?view=open" />}>
      {!leads.length && <Typography color="textSecondary">No lead yet.</Typography>}
      {leads.map((l) => (
        <Row key={l._id} to={`/dashboard/crm/leads/${l._id}`}>
          <Typography noWrap sx={{ fontWeight: 500, minWidth: 0 }}>
            {l.businessName}
          </Typography>
          <LeadMarks lead={l} />
          <Typography noWrap color="textSecondary" sx={{ fontSize: 13.5, ml: "auto", flexShrink: 0 }}>
            {timeAgo(l.createdAt)}
          </Typography>
        </Row>
      ))}
    </Panel>
  );
}

const loadMonth = () => leadAPI.analytics(30);
export function CrmFunnel() {
  const { data, error } = useLoaded(loadMonth);
  return (
    <Panel sx={{ height: "100%" }} icon={<FunnelIcon />} title="CRM Funnel" hint={`How far ${data && !data.everyone ? "your own" : "the"} new leads of the last 30 days got.`}>
      {error ? (
        <Alert severity="error">{error}</Alert>
      ) : !data ? (
        <LoadingState text="Loading leads..." />
      ) : !data.now.leads ? (
        <Typography color="textSecondary">No new leads in the last 30 days.</Typography>
      ) : (
        <Funnel steps={data.steps} />
      )}
    </Panel>
  );
}

const loadWeek = () => leadAPI.analytics(7);
export function Telecallers({ to }) {
  const { data, error } = useLoaded(loadWeek);
  const people = data?.people.filter((p) => p.caller);
  return (
    <Panel icon={<Headset />} title="Telecallers" hint="Calls made in the last 7 days." action={to && <ViewAll to={to} />}>
      {error ? (
        <Alert severity="error">{error}</Alert>
      ) : !people ? (
        <LoadingState text="Loading calls..." />
      ) : !people.length ? (
        <Typography color="textSecondary">No telecaller yet.</Typography>
      ) : (
        <Table sx={{ "& th, & td": { px: { xs: 0.75, sm: 1.5 } }, "& td": { py: 1.1 }, "& th:first-of-type": { borderRadius: "8px 0 0 8px" }, "& th:last-of-type": { borderRadius: "0 8px 8px 0" } }}>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell align="right">Calls</TableCell>
              <TableCell align="right">Answered</TableCell>
              <TableCell align="right">Talk time</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {people.slice(0, 5).map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.name}</TableCell>
                <TableCell align="right">{plain(p.calls)}</TableCell>
                <TableCell align="right">{plain(p.answered)}</TableCell>
                <TableCell align="right">{callDuration(p.talkSec)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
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
        figures(data).map(([label, value, note]) => (
          <Row key={label}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {label}{" "}
              <Typography component="span" color="textSecondary" sx={{ fontSize: 13.5 }}>
                ({note[0].toLowerCase() + note.slice(1)})
              </Typography>
            </Box>
            <b>{value}</b>
          </Row>
        ))
      )}
    </Panel>
  );
}
