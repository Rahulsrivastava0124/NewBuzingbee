import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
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
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CalendarOff, Download, FileText, IndianRupee, RefreshCw, Trash2, Trophy } from "lucide-react";
import { adminAPI, mobileAPI, settingsAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, PageHeader, StatCard } from "../../components/common";
import { Modal } from "../finance/shared";
import { money } from "../finance/format";
import { simText, thisMonth } from "./labels";

// One telecaller: their details, salary setup, phone rules, the month's leaves
// and pay, and their salary slips (made on their salary date, or here).

const GRID = { display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, columnGap: 2, rowGap: 2.5 };
const FULL = { gridColumn: "1 / -1" };
const EMPTY = {
  who: "new",
  username: "",
  email: "",
  phone: "",
  designation: "",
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

function Section({ title, subtitle, action, children }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", mb: 2.5, gap: 2 }}>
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
  const [month, setMonth] = useState(thisMonth);
  const [data, setData] = useState(null); // { telecaller, leaves, payslips }
  const [form, setForm] = useState(isNew ? EMPTY : null);
  const [users, setUsers] = useState([]);
  const [devices, setDevices] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [leave, setLeave] = useState({ date: "", half: false, reason: "" });
  const [slip, setSlip] = useState(null);
  const [company, setCompany] = useState({});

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
              designation: t.designation,
              joinedOn: t.joinedOn ? t.joinedOn.slice(0, 10) : "",
              salary: t.salary,
              incentivePct: t.incentivePct,
              salaryDay: t.salaryDay,
              paidLeaves: t.paidLeaves,
              weekOffs: t.weekOffs || [],
              bind: Boolean(t.device),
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

  useEffect(() => {
    Promise.all([adminAPI.listUsers(), mobileAPI.devices(), settingsAPI.get()])
      .then(([u, d, s]) => {
        setUsers(u);
        setDevices((d.devices || []).filter((x) => !x.revokedAt));
        setCompany(s.company || {});
      })
      .catch(() => {});
  }, []);

  if (!form || (!isNew && !data)) return <LoadingState text="Loading telecaller..." />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const ownerId = isNew ? form.who : id;
  const userPhones = devices.filter((d) => d.owner?.id === ownerId);
  const sims = devices.find((d) => d.id === form.device)?.sims || [];
  const t = data?.telecaller;

  const pickWho = (who) => {
    const u = users.find((x) => String(x._id) === who);
    setForm({
      ...form,
      who,
      device: "",
      simId: "",
      username: u?.username || "",
      email: u?.email || "",
      phone: u?.phone || "",
    });
  };

  const save = async () => {
    setSaving(true);
    setError("");
    const body = {
      username: form.username.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      designation: form.designation,
      joinedOn: form.joinedOn || null,
      salary: Number(form.salary) || 0,
      incentivePct: Number(form.incentivePct) || 0,
      salaryDay: Number(form.salaryDay) || 1,
      paidLeaves: Number(form.paidLeaves) || 0,
      weekOffs: form.weekOffs,
      device: (form.bind && form.device) || null,
      simId: form.bind ? form.simId : "",
      appCallsOnly: form.appCallsOnly,
    };
    try {
      if (isNew) {
        const res = await (form.who === "new"
          ? mobileAPI.createTelecaller(body)
          : mobileAPI.setTelecaller(form.who, body));
        notify("Telecaller added", "success");
        navigate(`/dashboard/crm/telecallers/${res.id}`, { replace: true });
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

  const makeSlip = async (m) => {
    try {
      await mobileAPI.makePayslip(id, m);
      notify(`Salary slip for ${monthName(m)} made`, "success");
      await load();
    } catch (err) {
      notify(err.message || "Could not make the slip", "error");
    }
  };

  const slipForMonth = data?.payslips.find((p) => p.month === month);

  return (
    <Box sx={{ maxWidth: 1100 }}>
      <PageHeader
        title={isNew ? "Add telecaller" : t.username}
        subtitle={
          isNew
            ? undefined
            : [
                t.empId,
                t.designation,
                t.phone,
                t.joinedOn && `joined ${new Date(t.joinedOn).toLocaleDateString("en-IN")}`,
              ]
                .filter(Boolean)
                .join(" · ")
        }
        actions={
          !isNew && (
            <TextField
              type="month"
              size="small"
              label="Month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          )
        }
      />

      {!isNew && data.pendingLeaves > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {data.pendingLeaves} leave request(s) from the app are waiting for approval. Pending leaves are shown in their
          month below and don&apos;t cut salary until approved.
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {!isNew && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard label="Salary" value={money(t.salary)} icon={<IndianRupee />} />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard
              label="Leave cut"
              value={money(t.leaveDeduction)}
              caption={`${t.leaveDays} leave day(s), ${t.paidLeaves} free`}
              icon={<CalendarOff />}
              color="error"
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard
              label="Incentive"
              value={money(t.incentive)}
              caption={`${t.converted.length} converted · ${money(t.wonValue)}`}
              icon={<Trophy />}
              color="success"
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <StatCard
              label="Net pay"
              value={money(t.net)}
              caption={monthName(month)}
              icon={<IndianRupee />}
              color="info"
            />
          </Grid>
        </Grid>
      )}

      <Section title="User details" subtitle="They sign in to the field app with a code sent to this email or WhatsApp">
        <Box sx={GRID}>
          {isNew && (
            <TextField
              select
              label="Person"
              value={form.who}
              onChange={(e) => pickWho(e.target.value)}
              sx={FULL}
              helperText="Add a new person, or make an existing user a telecaller"
            >
              <MenuItem value="new">New person</MenuItem>
              {users.map((u) => (
                <MenuItem key={u._id} value={String(u._id)}>
                  {u.username}
                  {u.phone ? ` · ${u.phone}` : ""}
                </MenuItem>
              ))}
            </TextField>
          )}
          <TextField
            label="Username"
            required
            value={form.username}
            onChange={set("username")}
            helperText="Letters, numbers and underscore"
          />
          <TextField label="Email" type="email" required value={form.email} onChange={set("email")} />
          <TextField
            label="Phone number"
            type="tel"
            value={form.phone}
            onChange={set("phone")}
            placeholder="+91 98765 43210"
          />
          <TextField
            label="Designation"
            value={form.designation}
            onChange={set("designation")}
            placeholder="Telecaller"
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

      <Section title="Salary details" subtitle="Net pay = salary − leaves beyond the free leaves + incentive">
        <Box sx={GRID}>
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
                  Calls from any other phone or SIM are rejected
                </Typography>
              </Box>
            }
          />
          {form.bind && (
            <>
              <TextField
                select
                label="Allotted phone"
                value={form.device}
                disabled={!userPhones.length}
                onChange={(e) => setForm({ ...form, device: e.target.value, simId: "" })}
                helperText={!userPhones.length ? "Pick after they sign in to the field app on their phone" : " "}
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
        <Button onClick={() => navigate("/dashboard/crm/telecallers")} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} disabled={saving || !form.username.trim() || !form.email.trim()}>
          {isNew ? "Add telecaller" : "Save changes"}
        </Button>
      </Stack>

      {!isNew && (
        <>
          <Section
            title="Leave details"
            subtitle={`${monthName(month)}: ${t.leaveDays} day(s) of leave, ${t.paidLeaves} free, ${t.unpaidLeaves} cut (${money(t.leaveDeduction)})`}
          >
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
              <TextField
                type="date"
                size="small"
                label="Date"
                value={leave.date}
                onChange={(e) => setLeave({ ...leave, date: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                select
                size="small"
                label="Length"
                value={leave.half ? "half" : "full"}
                onChange={(e) => setLeave({ ...leave, half: e.target.value === "half" })}
                sx={{ minWidth: 130 }}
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
                sx={{ whiteSpace: "nowrap" }}
              >
                Add leave
              </Button>
            </Stack>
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
                        {l.status === "pending" ? (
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
                            label={l.status === "rejected" ? "Rejected" : "Approved"}
                            color={l.status === "rejected" ? "error" : "success"}
                            variant="outlined"
                          />
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton size="small" color="error" aria-label="Remove leave" onClick={() => removeLeave(l)}>
                          <Trash2 size={16} />
                        </IconButton>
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

          <Section
            title="Salary slips"
            subtitle={`Made automatically on the ${ordinal(t.salaryDay)} of every month for the month before`}
            action={
              <Button
                variant="outlined"
                startIcon={slipForMonth ? <RefreshCw size={16} /> : <FileText size={16} />}
                onClick={() => makeSlip(month)}
                sx={{ whiteSpace: "nowrap" }}
              >
                {slipForMonth ? `Remake ${monthName(month)}` : `Make for ${monthName(month)}`}
              </Button>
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
                    <TableCell>Made</TableCell>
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
                      <TableCell>
                        <Tooltip title={p.auto ? "Made on the salary date" : "Made by a manager"}>
                          <span>{new Date(p.generatedAt).toLocaleDateString("en-IN")}</span>
                        </Tooltip>
                      </TableCell>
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
                No salary slips yet. The first one is made on the {ordinal(t.salaryDay)}, or make one now.
              </Typography>
            )}
          </Section>
        </>
      )}

      {slip && <SlipDialog slip={slip} person={t} company={company} onClose={() => setSlip(null)} />}
    </Box>
  );
}

// The printable salary slip, with Download PDF
function SlipDialog({ slip, person, company, onClose }) {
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
      pdf.save(`salary-slip_${person.username}_${slip.month}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  const row = (label, value, opts = {}) => (
    <Stack direction="row" sx={{ justifyContent: "space-between", py: 0.75, ...(opts.strong && { fontWeight: 700 }) }}>
      <span>{label}</span>
      <span style={{ color: opts.color }}>{value}</span>
    </Stack>
  );

  return (
    <Modal wide title={`Salary slip · ${monthName(slip.month)}`} onClose={onClose} busy={busy}>
      <Box ref={sheetRef} sx={{ p: 4, bgcolor: "#fff", color: "#111", width: { md: 720 }, fontSize: 14 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", mb: 3 }}>
          <Box>
            <Typography sx={{ fontSize: 20, fontWeight: 800 }}>{company.name || "BuzingBee"}</Typography>
            <Typography sx={{ fontSize: 12, color: "#555" }}>
              {[company.address, company.city, company.state].filter(Boolean).join(", ")}
            </Typography>
          </Box>
          <Box sx={{ textAlign: "right" }}>
            <Typography sx={{ fontSize: 18, fontWeight: 700 }}>Salary slip</Typography>
            <Typography sx={{ fontSize: 12, color: "#555" }}>{monthName(slip.month)}</Typography>
          </Box>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 1,
            mb: 3,
            p: 2,
            bgcolor: "#f6f6f6",
            borderRadius: 1,
          }}
        >
          <span>
            <b>Name:</b> {person.username}
          </span>
          <span>
            <b>Designation:</b> {person.designation || "Telecaller"}
          </span>
          <span>
            <b>Phone:</b> {person.phone || "—"}
          </span>
          <span>
            <b>Days in month:</b> {slip.daysInMonth}
          </span>
        </Box>

        {row("Monthly salary", money(slip.salary))}
        {row(
          `Leave: ${slip.leaveDays} day(s), ${slip.paidLeaves} free, ${slip.unpaidLeaves} unpaid`,
          slip.leaveDeduction ? `−${money(slip.leaveDeduction)}` : money(0),
          { color: slip.leaveDeduction ? "#c62828" : undefined },
        )}
        {row(
          `Incentive: ${slip.incentivePct}% of ${money(slip.wonValue)} (${slip.converted.length} converted)`,
          `+${money(slip.incentive)}`,
          { color: "#2e7d32" },
        )}
        <Divider sx={{ my: 1, borderColor: "#ccc" }} />
        {row("Net pay", money(slip.net), { strong: true })}

        {slip.converted.length > 0 && (
          <Box sx={{ mt: 3 }}>
            <Typography sx={{ fontWeight: 700, mb: 0.5 }}>Converted clients</Typography>
            {slip.converted.map((c) => (
              <Stack key={c.leadId} direction="row" sx={{ justifyContent: "space-between", fontSize: 13, py: 0.25 }}>
                <span>
                  {c.leadId} · {c.businessName}
                </span>
                <span>{money(c.value)}</span>
              </Stack>
            ))}
          </Box>
        )}
        {slip.leaves.length > 0 && (
          <Box sx={{ mt: 3 }}>
            <Typography sx={{ fontWeight: 700, mb: 0.5 }}>Leaves</Typography>
            <Typography sx={{ fontSize: 13 }}>
              {slip.leaves.map((l) => `${dayName(l.date)}${l.half ? " (half)" : ""}`).join(", ")}
            </Typography>
          </Box>
        )}
        <Typography sx={{ mt: 4, fontSize: 11, color: "#777" }}>
          Generated on {new Date(slip.generatedAt).toLocaleDateString("en-IN")}. This is a computer-generated slip.
        </Typography>
      </Box>
      <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 2 }}>
        <Button variant="contained" startIcon={<Download size={16} />} onClick={download} disabled={busy}>
          Download PDF
        </Button>
      </Stack>
    </Modal>
  );
}
