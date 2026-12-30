import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { CalendarClock, CalendarOff, CircleX, Clock, Download, FileText, IndianRupee, Pencil, PhoneCall, PhoneOutgoing, Trash2, Trophy, UserMinus, UsersRound } from "lucide-react";
import { mobileAPI, settingsAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";
import { LoadingState, PageHeader, SummaryCard, SummaryRow } from "../../components/common";
import { Modal } from "../../components/Modal";
import { money } from "../../utils/format";
import { simText, thisMonth } from "./labels";
import TelecallerDocuments from "./TelecallerDocuments";
import { useLeadOptions } from "./useLeadOptions";
import BrandMark from "../../components/Brand";
import companyStamp from "../../assets/stamp.png";

// One telecaller: their details, salary setup, phone rules, the month's leaves
// and pay, and their salary slips (made on their salary date, or here).

const GRID = { display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, columnGap: 2, rowGap: 2.5 };
const FULL = { gridColumn: "1 / -1" };
const EMPTY = {
  username: "",
  email: "",
  phone: "",
  callingNumber: "",
  joinedOn: "",
  salary: "",
  incentivePct: "",
  salaryDay: 1,
  paidLeaves: 0,
  weekOffs: [0],
  bind: true,
  device: "",
  simId: "",
  appCallsOnly: false,
};
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const monthName = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const dayName = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" });
const ordinal = (n) =>
  `${n}${n === 1 || n === 21 ? "st" : n === 2 || n === 22 ? "nd" : n === 3 || n === 23 ? "rd" : "th"}`;

function Section({ id, title, subtitle, action, children }) {
  return (
    <Paper id={id} variant="outlined" sx={{ p: { xs: 2, sm: 3 }, mb: 1.5, overflowX: "auto", scrollMarginTop: 80 }}>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: "flex-start", mb: 2.5, gap: { xs: 1.5, sm: 2 } }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        {action}
      </Stack>
      {children}
    </Paper>
  );
}

export default function TelecallerDetail() {
  const { id } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const { notify, confirm } = useFeedback();
  const may = useMay();
  const editing = useLocation().hash === "#details" && may("telecallers.update"); // opened with Edit: only the setup form
  const setsPay = may("salary.update");
  const { stages: stageNames, lists: leadLists } = useLeadOptions();
  const [month, setMonth] = useState(thisMonth);
  const [data, setData] = useState(null); // { telecaller, leaves, payslips }
  const [form, setForm] = useState(isNew ? EMPTY : null);
  const [papers, setPapers] = useState([]); // a new telecaller's files, uploaded once they are saved
  const [devices, setDevices] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [leave, setLeave] = useState({ date: "", half: false, reason: "" });
  const [slip, setSlip] = useState(null);
  const [company, setCompany] = useState({});
  // A client's payslip carries their own name, never BuzingBee's logo or stamp
  const { admin } = useOutletContext() || {};
  const clientName = admin?.crmOnly ? admin.company?.name : "";

  const load = useCallback(async () => {
    if (isNew) return;
    try {
      const res = await mobileAPI.telecaller(id, { month });
      setData(res);
      const t = res.telecaller;
      setForm((f) =>
        f && f.id === t.id
          ? f
          : {
              id: t.id,
              username: t.username,
              email: t.email || "",
              phone: t.phone || "",
              callingNumber: t.callingNumber || "",
              joinedOn: t.joinedOn ? t.joinedOn.slice(0, 10) : "",
              salary: t.salary,
              incentivePct: t.incentivePct,
              salaryDay: t.salaryDay,
              paidLeaves: t.paidLeaves,
              weekOffs: t.weekOffs || [],
              bind: t.bindPhone,
              device: t.device?.id || "",
              simId: t.sim?.id || "",
              appCallsOnly: t.appCallsOnly,
            },
      );
    } catch (err) {
      notify(err.message || "Could not load the telecaller", "error");
    }
  }, [id, isNew, month, notify]);

  useEffect(() => {
    load();
  }, [load]);

  // Edit from the list (#details): jump to the form once it's on screen
  const loaded = Boolean(data);
  useEffect(() => {
    if (loaded && window.location.hash === "#details") document.getElementById("details")?.scrollIntoView({ behavior: "smooth" });
  }, [loaded]);

  const seesPhones = may("devices.read");
  useEffect(() => {
    if (!seesPhones) return;
    mobileAPI
      .devices()
      .then((d) => setDevices((d.devices || []).filter((x) => !x.revokedAt)))
      .catch(() => {});
  }, [seesPhones]);
  useEffect(() => {
    if (admin?.crmOnly) return;
    settingsAPI
      .get()
      .then((s) => setCompany(s.company || {}))
      .catch(() => {});
  }, [admin?.crmOnly]);

  if (!form || (!isNew && !data)) return <LoadingState text="Loading telecaller..." />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const userPhones = isNew ? [] : devices.filter((d) => d.owner?.id === id);
  const sims = devices.find((d) => d.id === form.device)?.sims || [];
  const t = data?.telecaller;
  const viewing = !isNew && !editing; // View: the overview (CRM, conversions, payments), no setup form
  const documents = may(isNew ? "papers.create" : "papers.read") && (
    <Section title="Documents" subtitle="Private: only people whose role allows it can open them. PDF or photo, up to 8 MB each.">
      <TelecallerDocuments
        id={isNew ? null : id}
        documents={data?.documents}
        onDocuments={(list) => setData((d) => ({ ...d, documents: list }))}
        pending={papers}
        onPending={setPapers}
      />
    </Section>
  );

  const save = async () => {
    setSaving(true);
    setError("");
    const body = {
      username: form.username.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      callingNumber: form.callingNumber.trim(),
      joinedOn: form.joinedOn || null,
      salary: Number(form.salary) || 0,
      incentivePct: Number(form.incentivePct) || 0,
      salaryDay: Number(form.salaryDay) || 1,
      paidLeaves: Number(form.paidLeaves) || 0,
      weekOffs: form.weekOffs,
      bind: form.bind,
      device: (form.bind && form.device) || null,
      simId: form.bind ? form.simId : "",
      appCallsOnly: form.appCallsOnly,
    };
    try {
      if (isNew) {
        const res = await mobileAPI.createTelecaller(body);
        const failed = [];
        for (const p of papers) await mobileAPI.addTelecallerDocument(res.id, p.kind, p.file).catch(() => failed.push(p.file.name));
        setPapers([]); // this page stays open, now for the telecaller just added
        if (failed.length) notify(`Telecaller added, but these files were not saved: ${failed.join(", ")}. Add them again here.`, "error");
        else notify("Telecaller added", "success");
        navigate(`/dashboard/crm/telecallers/${res.id}${failed.length ? "#details" : ""}`, { replace: true });
      } else {
        await mobileAPI.setTelecaller(id, body);
        notify("Saved", "success");
        await load();
      }
    } catch (err) {
      setError(err.message || "Could not save");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  const addLeave = async () => {
    try {
      await mobileAPI.addLeave(id, leave);
      setLeave({ date: "", half: false, reason: "" });
      await load();
    } catch (err) {
      notify(err.message || "Could not add the leave", "error");
    }
  };

  const setLeaveStatus = async (l, status) => {
    try {
      await mobileAPI.setLeaveStatus(id, l.id, status);
      notify(status === "approved" ? "Leave approved" : "Leave rejected", "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not update the leave", "error");
    }
  };

  const removeLeave = async (l) => {
    if (
      !(await confirm({
        title: "Remove leave",
        message: `Remove the leave on ${dayName(l.date)}?`,
        confirmLabel: "Remove",
      }))
    )
      return;
    try {
      await mobileAPI.removeLeave(id, l.id);
      await load();
    } catch (err) {
      notify(err.message || "Could not remove the leave", "error");
    }
  };

  const removeTelecaller = async () => {
    const ok = await confirm({
      title: "Remove telecaller",
      message: `${t.username} stays a user (their leaves and salary slips are kept), but stops being a telecaller and calls from any phone are accepted again.`,
      confirmLabel: "Remove",
    });
    if (!ok) return;
    try {
      await mobileAPI.removeTelecaller(id);
      notify("Telecaller removed", "success");
      navigate("/dashboard/crm/telecallers");
    } catch (err) {
      notify(err.message || "Could not remove", "error");
    }
  };

  const paySalary = async () => {
    const d = t.payDue;
    const ok = await confirm({
      title: "Pay salary",
      message: `Pay ${money(d.net)} to ${t.username} for ${monthName(d.month)}? Their salary slip is made now.`,
      confirmLabel: "Pay",
    });
    if (!ok) return;
    try {
      await mobileAPI.paySalary(id, d.month);
      notify(`${monthName(d.month)} salary paid; slip made`, "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not pay", "error");
    }
  };


  return (
    <Box>
      <PageHeader
        title={isNew ? undefined : t.username}
        subtitle={
          isNew
            ? undefined
            : [
                t.empId,
                t.callingNumber && `calls from ${t.callingNumber}`,
                t.joinedOn && `joined ${new Date(t.joinedOn).toLocaleDateString("en-IN")}`,
              ]
                .filter(Boolean)
                .join(" · ")
        }
        actions={
          viewing && (
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <TextField
                type="month"
                size="small"
                label="Month"
                value={month}
                onChange={(e) => e.target.value && setMonth(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              {may("telecallers.update") && (
                <Button
                  variant="outlined"
                  startIcon={<Pencil size={16} />}
                  onClick={() => navigate(`/dashboard/crm/telecallers/${id}#details`)}
                  sx={{ whiteSpace: "nowrap" }}
                >
                  Edit
                </Button>
              )}
            </Stack>
          )
        }
      />

      {!isNew && data.pendingLeaves > 0 && (
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          {data.pendingLeaves} leave request(s) from the app are waiting for approval. Pending leaves are shown in their
          month below and don&apos;t cut salary until approved.
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 1.5 }}>
          {error}
        </Alert>
      )}

      {viewing && may("salary.read") && (
        <SummaryRow>
          <SummaryCard label="Salary" value={money(t.salary)} icon={<IndianRupee />} tone="violet" />
          <SummaryCard
            label="Leave cut"
            value={money(t.leaveDeduction)}
            sub={`${t.leaveDays} leave day(s), ${t.paidLeaves} free`}
            icon={<CalendarOff />}
            tone="red"
          />
          <SummaryCard
            label="Incentive"
            value={money(t.incentive)}
            sub={`${t.converted.length} converted · ${money(t.wonValue)}`}
            icon={<Trophy />}
            tone="green"
          />
          <SummaryCard
            label="Net pay"
            value={money(t.net)}
            sub={monthName(month)}
            icon={<IndianRupee />}
            tone="blue"
          />
        </SummaryRow>
      )}

      {!viewing && (
        <>
      <Section id="details" title="User details" subtitle="They sign in to the field app with a code sent to this email or WhatsApp">
        <Box sx={GRID}>
          <TextField
            label="Name"
            required
            value={form.username}
            onChange={set("username")}
            helperText="Full name, e.g. Shivani Kumari"
          />
          <TextField label="Email" type="email" required value={form.email} onChange={set("email")} />
          <TextField
            label="Personal number"
            type="tel"
            value={form.phone}
            onChange={set("phone")}
            placeholder="+91 98765 43210"
            helperText="Their own number, for sign-in codes on WhatsApp"
          />
          <TextField
            label="Calling number"
            type="tel"
            value={form.callingNumber}
            onChange={set("callingNumber")}
            placeholder="+91 98765 43210"
            helperText="The work SIM they call leads from. It also signs them in to the app, so change it when the SIM goes to someone else"
          />
          <TextField
            label="Joined on"
            type="date"
            value={form.joinedOn}
            onChange={set("joinedOn")}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Box>
      </Section>

      {documents}

      <Section title={setsPay ? "Salary details" : "Days off"} subtitle={setsPay && "Net pay = salary − leaves beyond the free leaves + incentive"}>
        <Box sx={GRID}>
          {setsPay && (
            <>
              <TextField
                label="Monthly salary"
                type="number"
                value={form.salary}
                onChange={set("salary")}
                slotProps={{
                  input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
                  htmlInput: { min: 0 },
                }}
              />
              <TextField
                label="Incentive"
                type="number"
                value={form.incentivePct}
                onChange={set("incentivePct")}
                helperText="% of the deal value of the leads they win"
                slotProps={{
                  input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
                  htmlInput: { min: 0, max: 100 },
                }}
              />
              <TextField
                select
                label="Salary date"
                value={form.salaryDay}
                onChange={set("salaryDay")}
                helperText="Last month's salary slip is made on this day every month"
              >
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <MenuItem key={d} value={d}>
                    {ordinal(d)} of every month
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Free leaves per month"
                type="number"
                value={form.paidLeaves}
                onChange={set("paidLeaves")}
                helperText="Each leave day beyond these cuts one day's salary"
                slotProps={{ htmlInput: { min: 0, max: 31, step: 0.5 } }}
              />
            </>
          )}
          <Box sx={FULL}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
              Week off
            </Typography>
            <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
              {WEEKDAYS.map((name, d) => {
                const on = form.weekOffs.includes(d);
                return (
                  <Chip
                    key={name}
                    label={name}
                    color={on ? "primary" : "default"}
                    variant={on ? "filled" : "outlined"}
                    onClick={() =>
                      setForm({
                        ...form,
                        weekOffs: on ? form.weekOffs.filter((x) => x !== d) : [...form.weekOffs, d].sort(),
                      })
                    }
                  />
                );
              })}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Paid days off every week. Leave can&apos;t be taken on these days.
            </Typography>
          </Box>
        </Box>
      </Section>

      <Section title="Phone & calls">
        <Box sx={GRID}>
          <FormControlLabel
            sx={FULL}
            control={<Switch checked={form.bind} onChange={(e) => setForm({ ...form, bind: e.target.checked })} />}
            label={
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Bind to one phone &amp; SIM
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Calls from any other phone or SIM are rejected. They sign in to the BuzingBee app with a code sent to
                  their personal number; the phone whose SIM has the calling number is picked here on its own.
                </Typography>
              </Box>
            }
          />
          {form.bind && seesPhones && (
            <>
              <TextField
                select
                label="Allotted phone"
                value={form.device}
                disabled={!userPhones.length}
                onChange={(e) => setForm({ ...form, device: e.target.value, simId: "" })}
                helperText={
                  form.device
                    ? " "
                    : form.callingNumber
                      ? "Binds itself when they sign in to the app on the phone with this calling number's SIM"
                      : "Add the calling number above, or pick after they sign in to the app"
                }
              >
                {userPhones.map((d) => (
                  <MenuItem key={d.id} value={d.id}>
                    {[d.deviceName || d.model, ...(d.phoneNumbers || [])].filter(Boolean).join(" · ")}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Allotted SIM"
                value={form.simId}
                disabled={!form.device}
                onChange={set("simId")}
                helperText={form.device && !sims.length ? "Open the app on the phone and sync to list its SIMs" : " "}
              >
                <MenuItem value="">Any SIM in this phone</MenuItem>
                {sims.map((x) => (
                  <MenuItem key={x.id} value={x.id}>
                    {simText(x)}
                  </MenuItem>
                ))}
              </TextField>
            </>
          )}
          <Divider sx={FULL} />
          <FormControlLabel
            sx={FULL}
            control={
              <Switch
                checked={form.appCallsOnly}
                onChange={(e) => setForm({ ...form, appCallsOnly: e.target.checked })}
              />
            }
            label={
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Only calls placed from the BuzingBee app
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Calls from the phone&apos;s own dialer and incoming calls are left out of call history
                </Typography>
              </Box>
            }
          />
        </Box>
      </Section>

      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", mb: 4 }}>
        {!isNew && may("telecallers.delete") && (
          <Button
            color="error"
            startIcon={<UserMinus size={16} />}
            onClick={removeTelecaller}
            disabled={saving}
            sx={{ mr: "auto" }}
          >
            Remove as telecaller
          </Button>
        )}
        <Button onClick={() => navigate("/dashboard/crm/telecallers")} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving || !form.username.trim() || !form.email.trim()}>
          {isNew ? "Add telecaller" : "Save changes"}
        </Button>
      </Stack>
        </>
      )}

      {viewing && (
        <>
          <CrmOverview crm={data.crm} month={month} stageNames={stageNames} stageOrder={leadLists.stages} />

          <Section
            title="Conversions"
            subtitle={`${data.crm.leads.won} converted of ${data.crm.leads.total} leads · ${data.crm.conversionRate}% conversion rate · ${money(
              data.crm.conversions.reduce((sum, c) => sum + c.value, 0),
            )} won`}
          >
            {data.crm.conversions.length ? (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Lead</TableCell>
                    <TableCell>Business</TableCell>
                    <TableCell align="right">Deal value</TableCell>
                    <TableCell>Won on</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.crm.conversions.map((c) => (
                    <TableRow
                      key={c.id}
                      hover
                      sx={{ cursor: "pointer" }}
                      onClick={() => navigate(`/dashboard/crm/leads/${c.id}`)}
                    >
                      <TableCell sx={{ color: "text.secondary" }}>{c.leadId}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{c.businessName}</TableCell>
                      <TableCell align="right">{money(c.value)}</TableCell>
                      <TableCell>{new Date(c.wonAt).toLocaleDateString("en-IN")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No converted leads yet.
              </Typography>
            )}
          </Section>

          {may("leaves.read") && (
            <Section
              title="Leave details"
              subtitle={
                may("salary.read")
                  ? `${monthName(month)}: ${t.leaveDays} day(s) of leave, ${t.paidLeaves} free, ${t.unpaidLeaves} cut (${money(t.leaveDeduction)})`
                  : `${monthName(month)}: ${t.leaveDays} day(s) of leave`
              }
            >
              {may("leaves.create") && (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
                  <TextField
                    type="date"
                    size="small"
                    label="Date"
                    value={leave.date}
                    onChange={(e) => setLeave({ ...leave, date: e.target.value })}
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ width: { sm: 190 }, flexShrink: 0 }}
                  />
                  <TextField
                    select
                    size="small"
                    label="Length"
                    value={leave.half ? "half" : "full"}
                    onChange={(e) => setLeave({ ...leave, half: e.target.value === "half" })}
                    sx={{ width: { sm: 150 }, flexShrink: 0 }}
                  >
                    <MenuItem value="full">Full day</MenuItem>
                    <MenuItem value="half">Half day</MenuItem>
                  </TextField>
                  <TextField
                    size="small"
                    label="Reason"
                    value={leave.reason}
                    onChange={(e) => setLeave({ ...leave, reason: e.target.value })}
                    sx={{ flex: 1 }}
                  />
                  <Button
                    variant="outlined"
                    onClick={addLeave}
                    disabled={!leave.date || (t.weekOffs || []).includes(new Date(`${leave.date}T00:00:00`).getDay())}
                    sx={{ flexShrink: 0 }}
                  >
                    Add leave
                  </Button>
                </Stack>
              )}
              {data.leaves.length ? (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Length</TableCell>
                      <TableCell>Reason</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.leaves.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell>{dayName(l.date)}</TableCell>
                        <TableCell>{l.half ? "Half day" : "Full day"}</TableCell>
                        <TableCell>{l.reason || "—"}</TableCell>
                        <TableCell>
                          {l.status === "pending" && may("leaves.update") ? (
                            <Stack direction="row" spacing={1}>
                              <Button
                                size="small"
                                variant="contained"
                                color="success"
                                onClick={() => setLeaveStatus(l, "approved")}
                              >
                                Approve
                              </Button>
                              <Button size="small" color="error" onClick={() => setLeaveStatus(l, "rejected")}>
                                Reject
                              </Button>
                            </Stack>
                          ) : (
                            <Chip
                              size="small"
                              label={{ rejected: "Rejected", pending: "Waiting" }[l.status] || "Approved"}
                              color={{ rejected: "error", pending: "warning" }[l.status] || "success"}
                              variant="outlined"
                            />
                          )}
                        </TableCell>
                        <TableCell align="right">
                          {may("leaves.delete") && (
                            <IconButton size="small" color="error" aria-label="Remove leave" onClick={() => removeLeave(l)}>
                              <Trash2 size={16} />
                            </IconButton>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No leaves in {monthName(month)}.
                </Typography>
              )}
            </Section>
          )}

          {may("salary.read") && (
            <Section
              title="Payment history"
              subtitle={`${money(data.payslips.reduce((sum, p) => sum + (p.paidAt ? p.net : 0), 0))} paid in ${
                data.payslips.length
              } month(s). Pay from the ${ordinal(t.salaryDay)} of each month for the month before; the salary slip is made then.`}
              action={
                t.payDue &&
                may("salary.create") && (
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<IndianRupee size={16} />}
                    onClick={paySalary}
                    sx={{ whiteSpace: "nowrap" }}
                  >
                    Pay {money(t.payDue.net)} for {monthName(t.payDue.month)}
                  </Button>
                )
              }
            >
              {data.payslips.length ? (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Month</TableCell>
                      <TableCell align="right">Salary</TableCell>
                      <TableCell align="right">Leave cut</TableCell>
                      <TableCell align="right">Incentive</TableCell>
                      <TableCell align="right">Net pay</TableCell>
                      <TableCell>Paid on</TableCell>
                      <TableCell />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.payslips.map((p) => (
                      <TableRow key={p.id} hover sx={{ cursor: "pointer" }} onClick={() => setSlip(p)}>
                        <TableCell sx={{ fontWeight: 600 }}>{monthName(p.month)}</TableCell>
                        <TableCell align="right">{money(p.salary)}</TableCell>
                        <TableCell align="right">{p.leaveDeduction ? `−${money(p.leaveDeduction)}` : "—"}</TableCell>
                        <TableCell align="right">{money(p.incentive)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {money(p.net)}
                        </TableCell>
                        <TableCell>{new Date(p.paidAt || p.generatedAt).toLocaleDateString("en-IN")}</TableCell>
                        <TableCell align="right">
                          <Button size="small" startIcon={<FileText size={14} />}>
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No payments yet. Pay their salary from the {ordinal(t.salaryDay)} of next month to make the first one.
                </Typography>
              )}
            </Section>
          )}

          {documents}
        </>
      )}

      {slip && (
        <SlipDialog
          slip={slip}
          person={t}
          company={clientName ? { name: clientName } : company}
          own={!clientName}
          onClose={() => setSlip(null)}
        />
      )}
    </Box>
  );
}

// The month's calls and leads, and every lead of theirs by stage
function CrmOverview({ crm, month, stageNames, stageOrder }) {
  const m = crm.month;
  const order = stageOrder.map((s) => s.value);
  const stages = Object.entries(crm.leads.stages).sort(
    ([a], [b]) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99),
  );
  return (
    <Box component="section" sx={{ mb: 3 }}>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>
        CRM
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Calls in {monthName(month)} and all their leads
      </Typography>
      <SummaryRow>
        <SummaryCard label="Calls made" value={m.calls} icon={<PhoneCall />} tone="violet" />
        <SummaryCard label="Connected" value={m.connected} icon={<PhoneOutgoing />} tone="green" />
        <SummaryCard label="Calling time" value={duration(m.talkSec)} sub={`${duration(m.avgSec)} for each call`} icon={<Clock />} tone="blue" />
        <SummaryCard label="Leads called" value={m.leadsCalled} sub={`${m.newLeads} new ${m.newLeads === 1 ? "lead" : "leads"}`} icon={<UsersRound />} tone="amber" />
        <SummaryCard label="All leads" value={crm.leads.total} icon={<UsersRound />} tone="violet" />
        <SummaryCard label="Open" value={crm.leads.open} sub={`${crm.leads.followUpsDue} ${crm.leads.followUpsDue === 1 ? "follow-up" : "follow-ups"} due`} icon={<CalendarClock />} tone="blue" />
        <SummaryCard label="Won" value={crm.leads.won} icon={<Trophy />} tone="green" />
        <SummaryCard label="Lost" value={crm.leads.lost} icon={<CircleX />} tone="red" />
      </SummaryRow>
      {stages.length > 0 && (
        <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
          {stages.map(([stage, n]) => (
            <Chip key={stage} variant="outlined" label={`${stageNames[stage] || stage}: ${n}`} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

// 4520 -> "1h 15m 20s", 95 -> "1m 35s"
const duration = (sec) => {
  const s = Math.round(sec || 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return [h && `${h}h`, (h || m) && `${m}m`, `${s % 60}s`].filter(Boolean).join(" ");
};

// ₹ amount in words, Indian system: 6000 -> "Rupees Six Thousand Only"
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const twoDigits = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim());
const threeDigits = (n) =>
  [n >= 100 && `${ONES[Math.floor(n / 100)]} Hundred`, twoDigits(n % 100)].filter(Boolean).join(" ");
const rupeesInWords = (amount) => {
  let n = Math.round(Math.abs(amount || 0));
  if (!n) return "Rupees Zero Only";
  const parts = [];
  for (const [size, name] of [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]]) {
    if (n >= size) {
      parts.push(`${n >= size * 100 ? threeDigits(Math.floor(n / size)) : twoDigits(Math.floor(n / size))} ${name}`);
      n %= size;
    }
  }
  if (n) parts.push(threeDigits(n));
  return `Rupees ${parts.join(" ")} Only`;
};

const INK = "#1f2937";
const MUTED = "#6b7280";
const LINE = "#d1d5db";
const SOFT = "#f3f4f6";
const GREEN = "#15803d";

// A label : value line in the employee summary
const SlipRow = ({ label, value }) => (
  <Box sx={{ display: "grid", gridTemplateColumns: "130px 12px 1fr", py: 0.4 }}>
    <Box component="span" sx={{ color: MUTED }}>
      {label}
    </Box>
    <Box component="span" sx={{ color: MUTED }}>
      :
    </Box>
    <Box component="span" sx={{ fontWeight: 600 }}>
      {value}
    </Box>
  </Box>
);

// The salary slip in the standard payslip layout (what the PDF is made from):
// company, employee summary with net pay, earnings and deductions side by side,
// total net payable with the amount in words, leave details, stamp.
function SlipDialog({ slip, person, company, own, onClose }) {
  const sheetRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
      const canvas = await html2canvas(sheetRef.current, { scale: 2, backgroundColor: "#ffffff" });
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const width = 190;
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 10, 10, width, (canvas.height * width) / canvas.width);
      pdf.save(`Payslip_${person.username.replace(/\s+/g, "-")}_${slip.month}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  const date = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
  const lopDays = slip.unpaidLeaves || 0;
  const gross = slip.salary + slip.incentive;
  const earnings = [
    ["Basic Salary", slip.salary],
    ["Incentive", slip.incentive],
  ];
  const deductions = [[`Loss of Pay (${lopDays} day${lopDays === 1 ? "" : "s"})`, slip.leaveDeduction]];
  const lines = Math.max(earnings.length, deductions.length);
  const th = { py: 1, px: 1.5, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: MUTED, bgcolor: SOFT };
  const td = { py: 0.9, px: 1.5, fontSize: 13 };
  const num = { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" };
  const amount = (v) => (v == null ? "" : money(v));

  return (
    <Modal wide title={`Payslip · ${monthName(slip.month)}`} onClose={onClose} busy={busy}>
      <Box sx={{ overflowX: "auto" }}>
        <Box ref={sheetRef} sx={{ px: 5, py: 4.5, bgcolor: "#fff", color: INK, width: 760, fontSize: 13 }}>
          {/* Company and period */}
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 3 }}>
            <Stack direction="row" sx={{ gap: 2, alignItems: "center" }}>
              {own && <BrandMark size={50} />}
              <Box>
                <Typography sx={{ fontSize: 16, fontWeight: 700 }}>{company.legalName || company.name || "BuzingBee"}</Typography>
                <Typography sx={{ fontSize: 11.5, color: MUTED, maxWidth: 340, lineHeight: 1.5 }}>
                  {[company.address, company.city, company.state, company.postalCode].filter(Boolean).join(", ")}
                </Typography>
                {company.gstin && <Typography sx={{ fontSize: 11.5, color: MUTED }}>GSTIN: {company.gstin}</Typography>}
              </Box>
            </Stack>
            <Box sx={{ textAlign: "right", flexShrink: 0 }}>
              <Typography sx={{ fontSize: 11.5, color: MUTED }}>Payslip for the month</Typography>
              <Typography sx={{ fontSize: 17, fontWeight: 700 }}>{monthName(slip.month)}</Typography>
            </Box>
          </Stack>
          <Divider sx={{ my: 2.5, borderColor: LINE }} />

          {/* Employee summary and net pay */}
          <Stack direction="row" sx={{ justifyContent: "space-between", gap: 3, alignItems: "flex-start" }}>
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: MUTED, mb: 1 }}>
                EMPLOYEE SUMMARY
              </Typography>
              <SlipRow label="Employee Name" value={person.username} />
              <SlipRow label="Employee ID" value={person.empId || "—"} />
              <SlipRow label="Designation" value="Telecaller" />
              <SlipRow label="Date of Joining" value={date(person.joinedOn)} />
              <SlipRow label="Pay Period" value={monthName(slip.month)} />
              <SlipRow label="Pay Date" value={date(slip.paidAt)} />
            </Box>
            <Box sx={{ width: 250, border: `1px solid ${LINE}`, borderRadius: "8px", overflow: "hidden" }}>
              <Box sx={{ p: 2, bgcolor: "#f0fdf4", borderLeft: `4px solid ${GREEN}` }}>
                <Typography sx={{ fontSize: 24, fontWeight: 700, ...num, textAlign: "left" }}>{money(slip.net)}</Typography>
                <Typography sx={{ fontSize: 12, color: MUTED }}>Employee Net Pay</Typography>
              </Box>
              <Box sx={{ px: 2, py: 1.25, borderTop: `1px dashed ${LINE}` }}>
                <SlipRow label="Paid Days" value={slip.daysInMonth - lopDays} />
                <SlipRow label="LOP Days" value={lopDays} />
              </Box>
            </Box>
          </Stack>

          {/* Earnings | Deductions */}
          <Box sx={{ mt: 3, border: `1px solid ${LINE}`, borderRadius: "8px", overflow: "hidden" }}>
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 120px 1fr 120px" }}>
              <Box sx={th}>EARNINGS</Box>
              <Box sx={{ ...th, ...num }}>AMOUNT</Box>
              <Box sx={{ ...th, borderLeft: `1px solid ${LINE}` }}>DEDUCTIONS</Box>
              <Box sx={{ ...th, ...num }}>AMOUNT</Box>
              {Array.from({ length: lines }, (_, i) => [earnings[i], deductions[i]]).map(([e, d], i) => (
                <Box key={i} sx={{ display: "contents" }}>
                  <Box sx={td}>{e?.[0]}</Box>
                  <Box sx={{ ...td, ...num }}>{amount(e?.[1])}</Box>
                  <Box sx={{ ...td, borderLeft: `1px solid ${LINE}` }}>{d?.[0]}</Box>
                  <Box sx={{ ...td, ...num }}>{amount(d?.[1])}</Box>
                </Box>
              ))}
              <Box sx={{ ...td, fontWeight: 700, borderTop: `1px solid ${LINE}` }}>Gross Earnings</Box>
              <Box sx={{ ...td, ...num, fontWeight: 700, borderTop: `1px solid ${LINE}` }}>{money(gross)}</Box>
              <Box sx={{ ...td, fontWeight: 700, borderTop: `1px solid ${LINE}`, borderLeft: `1px solid ${LINE}` }}>
                Total Deductions
              </Box>
              <Box sx={{ ...td, ...num, fontWeight: 700, borderTop: `1px solid ${LINE}` }}>{money(slip.leaveDeduction)}</Box>
            </Box>
          </Box>

          {/* Total net payable */}
          <Stack
            direction="row"
            sx={{
              mt: 2,
              px: 2,
              py: 1.5,
              border: `1px solid ${LINE}`,
              borderRadius: "8px",
              bgcolor: "#f0fdf4",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em" }}>TOTAL NET PAYABLE</Typography>
              <Typography sx={{ fontSize: 11.5, color: MUTED }}>Gross Earnings − Total Deductions</Typography>
            </Box>
            <Typography sx={{ fontSize: 20, fontWeight: 700, ...num }}>{money(slip.net)}</Typography>
          </Stack>
          <Typography sx={{ mt: 1.5, textAlign: "right", fontSize: 12.5 }}>
            <Box component="span" sx={{ color: MUTED }}>
              Amount in words :{" "}
            </Box>
            <b>{rupeesInWords(slip.net).replace(/^Rupees/, "Indian Rupee")}</b>
          </Typography>

          {/* Leaves */}
          <Typography sx={{ mt: 2.5, fontSize: 12, color: MUTED }}>
            Leaves: {slip.leaveDays} day(s) taken, {slip.paidLeaves} free per month, {lopDays} loss of pay
            {slip.leaves.length > 0 && ` (${slip.leaves.map((l) => `${dayName(l.date)}${l.half ? " half" : ""}`).join(", ")})`}
          </Typography>

          {/* Stamp and footer */}
          <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 2 }}>
            {own && (
              <Box
                component="img"
                src={companyStamp}
                alt=""
                sx={{ width: 92, transform: "rotate(-8deg)", mixBlendMode: "multiply", opacity: 0.9 }}
              />
            )}
          </Stack>
          <Typography sx={{ mt: 1.5, pt: 1.5, borderTop: `1px solid ${LINE}`, textAlign: "center", fontSize: 11, color: MUTED }}>
            — This is a system-generated payslip and does not require a signature. —
          </Typography>
        </Box>
      </Box>
      <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 2 }}>
        <Button variant="contained" startIcon={<Download size={16} />} onClick={download} disabled={busy}>
          Download PDF
        </Button>
      </Stack>
    </Modal>
  );
}
