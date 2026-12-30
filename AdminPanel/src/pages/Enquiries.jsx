import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Drawer from "@mui/material/Drawer";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { SERVICE_LABELS, enquiryAPI } from "../services/api";
import { useKeepFresh } from "../services/useKeepFresh";
import { useFeedback } from "../components/Feedback";
import useMay from "../utils/useMay";
import { LoadingState, SearchField, TableToolbar } from "../components/common";
import DataTable from "../components/DataTable";
import { CalendarClock, Eye, Inbox, LifeBuoy, Mail, MessagesSquare, Search, Target, Trash2, X } from "lucide-react";

// The website's forms, as tabs. The keys are the API's
const FROM = [
  { key: "all", label: "All", icon: <Inbox size={17} /> },
  { key: "contact", label: "Contact us", icon: <Mail size={17} /> },
  { key: "support", label: "Support", icon: <LifeBuoy size={17} /> },
  { key: "audit", label: "Free audit", icon: <Search size={17} /> },
  { key: "call", label: "Book a call", icon: <CalendarClock size={17} /> },
];
const FORMS = { "audit-popup": "Free audit", "book-call-section": "Book a call" };
const serviceName = (v) => (v === "support" ? "Support" : SERVICE_LABELS[v] || v);

const STATUS_COLORS = {
  new: "success",
  read: "info",
  replied: "warning",
  archived: "default",
};

const STATUS_LABELS = {
  new: "New",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};

const BUDGET_LABELS = {
  "below-5k": "Below ₹5,000",
  "5k-10k": "₹5,000 – ₹10,000",
  "10k-25k": "₹10,000 – ₹25,000",
  "25k-50k": "₹25,000 – ₹50,000",
  "50k-1l": "₹50,000 – ₹1,00,000",
  "above-1l": "Above ₹1,00,000",
};

const formatDate = (d) =>
  new Date(d).toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function Field({ label, children }) {
  return (
    <Box>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 600 }}
      >
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 600 }}>{children}</Typography>
    </Box>
  );
}

// WhatsApp OTP result for the lead's phone number
function VerifiedChip({ verified, at }) {
  const chip = (
    <Chip
      size="small"
      variant={verified ? "filled" : "outlined"}
      color={verified ? "success" : "default"}
      label={verified ? "Verified" : "Unverified"}
    />
  );
  return verified && at ? (
    <Tooltip title={`Verified by WhatsApp OTP on ${new Date(at).toLocaleString()}`}>{chip}</Tooltip>
  ) : (
    chip
  );
}

// Prefills the CRM's New lead form; the Leads page reads it from the route state
const leadFromEnquiry = (e) => ({
  enquiry: e._id,
  businessName: e.name,
  contactPerson: e.name,
  phone: e.phone,
  email: e.email,
  source: "website",
  services: e.service && SERVICE_LABELS[e.service] ? [e.service] : [],
  mainProblem: [e.message, e.budget && `Budget on the form: ${BUDGET_LABELS[e.budget] || e.budget}`]
    .filter(Boolean)
    .join("\n"),
});

export default function Enquiries() {
  const navigate = useNavigate();
  const may = useMay();
  const canUpdate = may("enquiries.update");
  const { confirm, notify } = useFeedback();
  const [params, setParams] = useSearchParams();
  const from = FROM.some((f) => f.key === params.get("from")) ? params.get("from") : "all";
  const [counts, setCounts] = useState({});
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterVerified, setFilterVerified] = useState("all");
  const [selected, setSelected] = useState(null);
  const [closing, setClosing] = useState(false); // sliding out, with the enquiry still in it
  const [detailLoading, setDetailLoading] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [saving, setSaving] = useState(false);

  const latest = useRef(0); // only the newest request may update the list

  const fetchEnquiries = useCallback(
    async () => {
      const req = ++latest.current;
      try {
        const filters = { limit: 1000 }; // ponytail: all at once, the table pages them; page on the server past a few thousand
        if (from !== "all") filters.from = from;
        if (filterStatus !== "all") filters.status = filterStatus;
        if (filterVerified !== "all") filters.verified = String(filterVerified === "verified");
        if (searchTerm.trim()) filters.search = searchTerm.trim();
        const [data, stats] = await Promise.all([enquiryAPI.getAll(filters), enquiryAPI.getStats()]);
        if (req !== latest.current) return;
        setEnquiries(data.enquiries || []);
        setCounts({ all: stats.total, ...stats.from });
        setError("");
      } catch (err) {
        if (req === latest.current) setError(err.message);
      } finally {
        if (req === latest.current) setLoading(false);
      }
    },
    [from, filterStatus, filterVerified, searchTerm],
  );

  // Loading starts true for the first fetch; later searches keep the table (and the
  // search box's focus) on screen and wait for a pause in typing
  useEffect(() => {
    const t = setTimeout(fetchEnquiries, 250);
    return () => clearTimeout(t);
  }, [fetchEnquiries]);
  useKeepFresh(fetchEnquiries);

  const handleOpen = async (enquiry) => {
    setClosing(false);
    setSelected(enquiry);
    setNoteText(enquiry.adminNotes || "");
    setDetailLoading(enquiry.status === "new");
    try {
      const updated = await enquiryAPI.getById(enquiry._id); // marks it read, and says which lead it is
      // another enquiry may have been opened meanwhile
      setSelected((cur) => (cur?._id === updated._id ? updated : cur));
      setEnquiries((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
    } catch {
      /* ignore */
    } finally {
      setDetailLoading(false);
    }
  };

  const handleClose = () => {
    setSelected(null);
    setClosing(false);
    setNoteText("");
  };

  const handleStatusChange = async (id, status) => {
    try {
      const updated = await enquiryAPI.update(id, { status });
      setEnquiries((prev) => prev.map((e) => (e._id === id ? updated : e)));
      if (selected?._id === id) setSelected({ ...updated, lead: selected.lead });
    } catch (err) {
      notify("Failed to update status: " + err.message, "error");
    }
  };

  const handleSaveNote = async () => {
    if (!selected) return;
    try {
      setSaving(true);
      const updated = await enquiryAPI.update(selected._id, { adminNotes: noteText });
      setSelected({ ...updated, lead: selected.lead });
      setEnquiries((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
      notify("Note saved", "success");
    } catch (err) {
      notify("Failed to save note: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete enquiry",
      message: "Delete this enquiry permanently?",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await enquiryAPI.delete(id);
      setEnquiries((prev) => prev.filter((e) => e._id !== id));
      if (selected?._id === id) setClosing(true);
      notify("Enquiry deleted", "success");
    } catch (err) {
      notify("Failed to delete: " + err.message, "error");
    }
  };

  if (loading) return <LoadingState text="Loading enquiries..." />;


  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <DataTable
        rows={enquiries}
        minWidth={860}
        onRowClick={handleOpen}
        empty={{ icon: <MessagesSquare />, title: "No enquiries", text: "No enquiries match these filters." }}
        toolbar={
          <>
          <Tabs
            value={from}
            onChange={(_, v) => setParams(v === "all" ? {} : { from: v }, { replace: true })}
            variant="scrollable"
            scrollButtons={false}
            aria-label="Which form"
            sx={{ borderBottom: 1, borderColor: "divider", mx: "-10px", mt: { xs: -1.5, sm: -2 }, mb: { xs: 1.5, sm: 2 }, px: 1 }} // to the card's edges
          >
            {FROM.map((f) => (
              <Tab
                key={f.key}
                value={f.key}
                icon={f.icon}
                iconPosition="start"
                label={
                  <span>
                    {f.label}
                    <Box component="span" sx={{ ml: 0.75, fontSize: 13, fontWeight: 500, color: "text.secondary" }}>
                      {counts[f.key] ?? ""}
                    </Box>
                  </span>
                }
              />
            ))}
          </Tabs>
          <TableToolbar>
            <SearchField value={searchTerm} onChange={setSearchTerm} placeholder="Search name, email or service..." />
            <ToggleButtonGroup exclusive size="small" value={filterStatus} onChange={(_, v) => v && setFilterStatus(v)}>
              {["all", "new", "read", "replied", "archived"].map((s) => (
                <ToggleButton key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <ToggleButtonGroup exclusive size="small" value={filterVerified} onChange={(_, v) => v && setFilterVerified(v)}>
              <ToggleButton value="all">All numbers</ToggleButton>
              <ToggleButton value="verified">Verified</ToggleButton>
              <ToggleButton value="unverified">Unverified</ToggleButton>
            </ToggleButtonGroup>
          </TableToolbar>
          </>
        }
        columns={[
          {
            key: "name",
            label: "Name",
            mobile: "title",
            value: (enq) => enq.name,
            render: (enq) => (
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                {enq.status === "new" && (
                  <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "primary.main", flexShrink: 0 }} />
                )}
                <Typography sx={{ fontWeight: enq.status === "new" ? 700 : 500 }}>{enq.name}</Typography>
              </Stack>
            ),
          },
          { key: "email", label: "Email", mobile: "subtitle", value: (enq) => enq.email },
          {
            key: "service",
            label: "Service",
            value: (enq) => serviceName(enq.service) || "",
            render: (enq) => serviceName(enq.service) || "—",
          },
          {
            key: "budget",
            label: "Budget",
            value: (enq) => BUDGET_LABELS[enq.budget] || enq.budget || "",
            render: (enq) => BUDGET_LABELS[enq.budget] || enq.budget || "—",
          },
          {
            key: "phoneVerified",
            label: "Number",
            value: (enq) => (enq.phoneVerified ? 1 : 0),
            render: (enq) => <VerifiedChip verified={enq.phoneVerified} />,
          },
          {
            key: "status",
            label: "Status",
            value: (enq) => enq.status,
            render: (enq) => (
              <Chip size="small" label={STATUS_LABELS[enq.status] || enq.status} color={STATUS_COLORS[enq.status] || "default"} />
            ),
          },
          {
            key: "createdAt",
            label: "Date",
            value: (enq) => new Date(enq.createdAt).getTime(),
            render: (enq) => formatDate(enq.createdAt),
          },
        ]}
        actions={(enq) => (
          <>
            <Tooltip title="View">
              <IconButton size="small" color="info" aria-label="View" onClick={() => handleOpen(enq)}>
                <Eye />
              </IconButton>
            </Tooltip>
            {may("enquiries.delete") && (
              <Tooltip title="Delete enquiry">
                <IconButton size="small" color="error" aria-label={`Delete enquiry from ${enq.name}`} onClick={() => handleDelete(enq._id)}>
                  <Trash2 />
                </IconButton>
              </Tooltip>
            )}
          </>
        )}
      />

      <Drawer
        anchor="right"
        open={Boolean(selected) && !closing}
        onClose={() => setClosing(true)}
        slotProps={{ transition: { onExited: handleClose }, paper: { sx: { width: { xs: "100%", sm: 480 } } } }}
      >
        {selected && (
          <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
            <Stack
              direction="row"
              sx={{
                p: 2,
                px: 3,
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: 1,
                borderColor: "divider",
              }}
            >
              <Typography variant="h6">Enquiry detail</Typography>
              <IconButton onClick={() => setClosing(true)} aria-label="Close">
                <X />
              </IconButton>
            </Stack>

            {detailLoading ? (
              <Box sx={{ display: "grid", placeItems: "center", flex: 1 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Stack spacing={3} sx={{ p: 3, overflowY: "auto" }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Status
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1, mt: 0.5 }}>
                    {Object.entries(STATUS_LABELS).map(([val, label]) => (
                      <Chip
                        key={val}
                        label={label}
                        clickable={canUpdate}
                        color={selected.status === val ? "primary" : "default"}
                        variant={selected.status === val ? "filled" : "outlined"}
                        onClick={canUpdate ? () => handleStatusChange(selected._id, val) : undefined}
                      />
                    ))}
                  </Stack>
                </Box>

                <Paper sx={{ p: 2 }}>
                  <Grid container spacing={2}>
                    <Grid size={6}>
                      <Field label="Name">{selected.name}</Field>
                    </Grid>
                    <Grid size={6}>
                      <Field label="Email">
                        <Link href={`mailto:${selected.email}`} underline="hover">
                          {selected.email}
                        </Link>
                      </Field>
                    </Grid>
                    {selected.phone && (
                      <Grid size={6}>
                        <Field label="Phone">
                          <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
                            <Link href={`tel:${selected.phone}`} underline="hover">
                              {selected.phone}
                            </Link>
                            <VerifiedChip verified={selected.phoneVerified} at={selected.phoneVerifiedAt} />
                          </Stack>
                        </Field>
                      </Grid>
                    )}
                    {selected.service && (
                      <Grid size={6}>
                        <Field label="Service">
                          {serviceName(selected.service)}
                        </Field>
                      </Grid>
                    )}
                    {selected.budget && (
                      <Grid size={6}>
                        <Field label="Budget">
                          {BUDGET_LABELS[selected.budget] || selected.budget}
                        </Field>
                      </Grid>
                    )}
                    <Grid size={6}>
                      <Field label="Received">{formatDate(selected.createdAt)}</Field>
                    </Grid>
                    <Grid size={6}>
                      <Field label="Form">{FORMS[selected.source] || "Contact us"}</Field>
                    </Grid>
                  </Grid>
                </Paper>

                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Message
                  </Typography>
                  <Paper sx={{ p: 2, mt: 0.5, whiteSpace: "pre-wrap", lineHeight: 1.7 }}>
                    {selected.message}
                  </Paper>
                </Box>

                <Button
                  variant="contained"
                  href={`mailto:${selected.email}?subject=${encodeURIComponent("Re: Your Enquiry at BuzingBee")}`}
                  onClick={canUpdate ? () => handleStatusChange(selected._id, "replied") : undefined}
                >
                  Reply via email
                </Button>
                {selected.lead !== undefined && may(selected.lead ? "leads.read" : "leads.create") && (
                  <Button
                    variant="outlined"
                    startIcon={<Target size={16} />}
                    onClick={() =>
                      selected.lead
                        ? navigate(`/dashboard/crm/leads?lead=${selected.lead}`)
                        : navigate("/dashboard/crm/leads", { state: { prefill: leadFromEnquiry(selected) } })
                    }
                  >
                    {selected.lead ? "Open lead" : "Make it a lead"}
                  </Button>
                )}

                <Stack spacing={1}>
                  <TextField
                    label="Admin notes"
                    multiline
                    minRows={3}
                    placeholder="Add internal notes about this enquiry..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    disabled={!canUpdate}
                  />
                  <Box>
                    <Button variant="outlined" onClick={handleSaveNote} disabled={saving || !canUpdate}>
                      {saving ? "Saving..." : "Save note"}
                    </Button>
                  </Box>
                </Stack>
              </Stack>
            )}
          </Box>
        )}
      </Drawer>
    </Box>
  );
}
