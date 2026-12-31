import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Check, Plus, Unplug } from "lucide-react";
import { FaMeta } from "react-icons/fa6";
import { crmAPI, hasAccess } from "../services/api";
import { useKeepFresh } from "../services/useKeepFresh";
import { FacebookIcon, IconTile, LoadingState } from "../components/common";
import DataTable from "../components/DataTable";
import { useFeedback } from "../components/Feedback";
import { fmtDate } from "../utils/format";
import { loadMeta, openPages } from "../utils/metaSignup";
import { daysLeft } from "../utils/plan";
import { fmtDateTime } from "./crm/labels";

const NEEDS = [
  "You are an admin of your business's Facebook Page",
  "Your ads use Meta's instant form, the one that opens inside Facebook or Instagram",
  "In Meta's window, tick every Page that runs your ads",
];

const statusOf = (p) => {
  if (p.lost) return { label: "Connect again", color: "error", why: "Meta no longer lets the CRM in. Connect Facebook again; the leads in between come in too." };
  if (p.problem) return { label: "Needs attention", color: "warning", why: `Meta says: ${p.problem}` };
  return { label: "Working", color: "success" };
};

// A client's Facebook Pages: what people fill in on their Facebook and Instagram ads becomes leads
export default function LeadAds() {
  const { admin } = useOutletContext();
  const { confirm, notify } = useFeedback();
  const may = hasAccess(admin, "leadAds.update");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => crmAPI.facebook().then((d) => (setData(d), setError("")), (e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);
  useKeepFresh(load, 60000);
  const { appId, version } = data?.signup || {};
  useEffect(() => {
    if (appId && may) loadMeta({ appId, version }).then(() => setReady(true), (e) => setError(e.message));
  }, [appId, version, may]);

  if (!data) return error ? <Alert severity="error">{error}</Alert> : <LoadingState text="Loading Facebook Pages..." />;
  const { signup, pages, products } = data;

  const connect = async () => {
    setError("");
    setBusy(true);
    try {
      const code = await openPages(signup);
      if (code) {
        const { added, taken } = await crmAPI.connectFacebook({ code });
        await load();
        if (added.length) notify(`${added.join(", ")} connected`, "success");
        if (taken.length) setError(`${taken.join(", ")} is already connected to another CRM. Disconnect it there first.`);
      }
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  const setProduct = async (p, service) => {
    try {
      await crmAPI.saveFacebookPage(p.id, { service });
      await load();
      notify("Saved", "success");
    } catch (e) {
      notify(e.message, "error");
    }
  };
  const leave = async (p) => {
    if (!(await confirm({ title: `Disconnect ${p.name}?`, message: "New leads from this Page's ads stop coming to the CRM. The leads you have stay.", confirmLabel: "Disconnect" }))) return;
    try {
      await crmAPI.disconnectFacebook(p.id);
      await load();
      notify("Page disconnected", "success");
    } catch (e) {
      notify(e.message, "error");
    }
  };

  const problem = error && (
    <Alert severity="error" sx={{ mb: 1.5, textAlign: "left" }}>
      {error}
    </Alert>
  );

  if (!pages.length) {
    return (
      <Paper sx={{ p: { xs: 3, sm: 5 } }}>
        <Stack spacing={2.5} sx={{ maxWidth: 480, mx: "auto", alignItems: "center", textAlign: "center" }}>
          <IconTile size={56}>
            <FaMeta size={28} />
          </IconTile>
          <Typography variant="h6">Get leads from your Facebook and Instagram ads</Typography>
          <Typography color="textSecondary">When someone fills in the form on your ad, they come in as a new lead, with their answers.</Typography>
          {signup && may && (
            <Stack spacing={1.25} sx={{ alignSelf: "stretch", p: 2, borderRadius: 1.5, bgcolor: "action.hover", textAlign: "left" }}>
              {NEEDS.map((line) => (
                <Stack key={line} direction="row" sx={{ gap: 1.25, color: "success.main", "& svg": { mt: 0.25, flexShrink: 0 } }}>
                  <Check size={18} />
                  <Typography color="textPrimary" sx={{ fontSize: 14.5 }}>
                    {line}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          )}
          {problem}
          {!signup ? (
            <Alert severity="info">Meta leads are not switched on yet. BuzingBee will tell you when they are.</Alert>
          ) : may ? (
            <Button variant="contained" size="large" startIcon={<FacebookIcon />} onClick={connect} disabled={!ready || busy}>
              {busy ? "Finish in Meta's window..." : "Connect Facebook"}
            </Button>
          ) : (
            <Alert severity="info">Ask the owner to connect the Page.</Alert>
          )}
        </Stack>
      </Paper>
    );
  }

  const ending = pages.find((p) => !p.lost && p.endsAt && daysLeft(p.endsAt) <= 10);
  const columns = [
    { key: "name", label: "Page", mobile: "title", value: (p) => p.name, render: (p) => <Typography variant="body2" sx={{ fontWeight: 500, overflowWrap: "anywhere" }}>{p.name}</Typography> },
    {
      key: "status",
      label: "Status",
      value: (p) => statusOf(p).label,
      render: (p) => {
        const { why, ...chip } = statusOf(p);
        return (
          <Box sx={{ whiteSpace: "normal" }}>
            <Chip size="small" {...chip} />
            {why && (
              <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 13, overflowWrap: "anywhere" }}>
                {why}
              </Typography>
            )}
          </Box>
        );
      },
    },
    { key: "leads", label: "Leads", value: (p) => p.leads },
    { key: "last", label: "Last lead", value: (p) => p.lastLeadAt || "", render: (p) => (p.lastLeadAt ? fmtDateTime(p.lastLeadAt) : "None yet") },
    {
      key: "service",
      label: "Product",
      sortable: false,
      render: (p) => (
        <TextField
          select
          size="small"
          value={products.some((o) => o.value === p.service) ? p.service : ""}
          onChange={(e) => setProduct(p, e.target.value)}
          disabled={!may}
          slotProps={{ select: { displayEmpty: true }, htmlInput: { "aria-label": `Product for ${p.name}` } }}
          sx={{ minWidth: 170 }}
        >
          <MenuItem value="">Not chosen</MenuItem>
          {products.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      ),
    },
  ];

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5, mb: 1.5, alignItems: { sm: "center" }, justifyContent: "space-between" }}>
        <Typography color="textSecondary" sx={{ fontSize: 14 }}>
          Each form filled in on your ads becomes a lead. The product decides who gets it.
        </Typography>
        {signup && may && (
          <Button variant="contained" startIcon={<Plus />} onClick={connect} disabled={!ready || busy} sx={{ flexShrink: 0 }}>
            {busy ? "Finish in Meta's window..." : pages.some((p) => p.lost) ? "Connect again" : "Add a Page"}
          </Button>
        )}
      </Stack>
      {problem}
      {ending && (
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          {`Meta's permission for ${ending.name} ends on ${fmtDate(ending.endsAt)}. Connect it again before that.`}
        </Alert>
      )}
      <DataTable
        rows={pages}
        columns={columns}
        getRowId={(p) => p.id}
        minWidth={860}
        countLabel="Pages"
        actions={
          may &&
          ((p) => (
            <Tooltip title="Disconnect">
              <IconButton size="small" aria-label={`Disconnect ${p.name}`} onClick={() => leave(p)}>
                <Unplug size={16} />
              </IconButton>
            </Tooltip>
          ))
        }
      />
    </Box>
  );
}
