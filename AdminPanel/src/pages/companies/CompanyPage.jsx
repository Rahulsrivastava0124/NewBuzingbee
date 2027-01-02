import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CalendarPlus, Database, Ellipsis, Mail, Pause, Pencil, Phone, Play, Presentation, Smartphone } from "lucide-react";
import { companyAPI } from "../../services/api";
import DataTable from "../../components/DataTable";
import { useFeedback } from "../../components/Feedback";
import LogoField from "../../components/LogoField";
import { LoadingState, Panel, WhatsAppIcon } from "../../components/common";
import { fmtDate } from "../finance/format";
import { Bill, ExtraTelecallers, FormDialog, MarkPaid, MonthChoices, OneTime, Page, Paid, PaidInCash, Payment, PlanChoices, Resumes, StateChip, Used } from "./parts";
import { ago, androidText, count, crmUrl, daysLeft, EMPTY_ORDER, paymentToApi, PHONE_STATUS, planText, rupees, timeAgo, timeUsed, useQuote, waLink, welcome } from "./plan";
import UseAnalytics from "./UseAnalytics";

const DAY = 86400000;

// Where today is between the first and the last day of the plan
function TimeBar({ from, to, over }) {
  return (
    <Box>
      <Box sx={{ height: 8, borderRadius: 999, bgcolor: "action.hover", overflow: "hidden" }}>
        <Box sx={{ height: "100%", width: `${timeUsed(from, to)}%`, bgcolor: over ? "error.main" : "primary.main" }} />
      </Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", mt: 1, color: "text.secondary", fontSize: 14 }}>
        <span>{fmtDate(from)}</span>
        <span>{fmtDate(to)}</span>
      </Stack>
    </Box>
  );
}

function Order({ company, plans, onClose, onDone }) {
  const running = company.plan !== "trial" && ["active", "due"].includes(company.state);
  const first = company.plan === "trial" ? "start" : company.plan;
  const has = (key) => plans.list.find((p) => p.key === key).telecallers;
  // A renewal carries on with the extra telecallers they have; another plan only needs room for the ones at work
  const extraFor = (key) => (key === company.plan ? company.extra : Math.max(0, company.usage.telecallers - has(key)));
  const [order, setOrder] = useState({ ...EMPTY_ORDER, plan: first, months: company.plan === "trial" ? 3 : company.months, extraTelecallers: extraFor(first) });
  const [payment, setPayment] = useState(null); // null: they pay later
  const { quote, error } = useQuote(order, company.id);
  const paid = company.own || payment;
  // without months the number is what is added
  const setMonths = (months) => setOrder({ ...order, months, extraTelecallers: months ? extraFor(order.plan) : 0 });
  return (
    <FormDialog
      title={running ? "Renew, change or add" : "Start a plan"}
      save={quote ? (paid ? `Save, ${rupees(quote.total)} received` : `Make bill of ${rupees(quote.total)}`) : "Make bill"}
      busyLabel="Making the bill..."
      disabled={!quote}
      width="md"
      onClose={onClose}
      onSave={async () => {
        await companyAPI.purchase(company.id, { ...order, paid: paymentToApi(payment) });
        await onDone(`${order.months ? "Plan added" : "Added"}. ${paid ? "The bill is paid." : "The bill is ready."}`);
      }}
    >
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { md: "minmax(0, 1fr) 280px" }, alignItems: "start" }}>
        <Box>
          <Box sx={{ mb: 2.5 }}>
            {order.months > 0 && (
              <Box sx={{ mb: 1.5 }}>
                <PlanChoices plans={plans} value={order.plan} onChange={(plan) => setOrder({ ...order, plan, extraTelecallers: extraFor(plan) })} />
              </Box>
            )}
            <MonthChoices
              plans={plans}
              plan={order.plan}
              value={order.months}
              onChange={setMonths}
              none={{ title: "No new months", text: running ? "Only more telecallers or setup work" : "Only setup work" }}
            />
          </Box>
          {(order.months > 0 || running) && (
            <ExtraTelecallers
              plans={plans}
              order={order}
              onChange={setOrder}
              included={order.months ? `${has(order.plan)} are included.` : `They have ${company.limits.telecallers} now. Charged for the months left.`}
            />
          )}
          <OneTime plans={plans} order={order} onChange={setOrder} />
        </Box>
        <Bill quote={quote} gstPct={plans.gstPct} note={error}>
          {quote && (company.own ? <PaidInCash /> : <Payment later value={payment} onChange={setPayment} />)}
          {quote && paid && order.months > 0 && company.state === "paused" && (
            <Resumes />
          )}
        </Bill>
      </Box>
    </FormDialog>
  );
}

function EditDetails({ company, onClose, onDone }) {
  const [form, setForm] = useState({ name: company.name, ...Object.fromEntries(["name", "phone", "email"].map((k) => [`c_${k}`, company.contact[k]])) });
  const field = (k, label) => <TextField label={label} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />;
  return (
    <FormDialog
      title="Edit details"
      onClose={onClose}
      onSave={async () => {
        await companyAPI.update(company.id, { name: form.name, contact: { name: form.c_name, phone: form.c_phone, email: form.c_email } });
        await onDone("Saved");
      }}
    >
      {field("name", "Company name")}
      {field("c_name", "Contact name")}
      {field("c_phone", "Contact mobile")}
      {field("c_email", "Contact email")}
      <Typography color="textSecondary" sx={{ fontSize: 14 }}>
        These are for your records. The owner changes their own sign-in name and email from their profile.
      </Typography>
    </FormDialog>
  );
}

function ExtendTrial({ company, plans, onClose, onDone }) {
  const from = new Date(company.startsAt).getTime();
  const now = Math.round((new Date(company.endsAt) - from) / DAY);
  const [days, setDays] = useState(Math.max(now, plans.trialDays.min));
  return (
    <FormDialog
      title="Free trial"
      onClose={onClose}
      onSave={async () => {
        await companyAPI.extendTrial(company.id, days);
        await onDone("Free trial changed");
      }}
    >
      <Stack direction="row" sx={{ justifyContent: "space-between" }}>
        <Typography sx={{ fontWeight: 600 }}>{count(days, "day")} in all</Typography>
        <Typography color="textSecondary">until {fmtDate(new Date(from + days * DAY))}</Typography>
      </Stack>
      <Box sx={{ px: 1.25 }}>
        <Slider value={days} onChange={(_, v) => setDays(v)} min={plans.trialDays.min} max={plans.trialDays.max} aria-label="Trial days" />
      </Box>
    </FormDialog>
  );
}

// The phones signed in to the app, without whose they are (the server doesn't send it)
function Phones({ phones }) {
  const about = (d) => [androidText(d.osVersion), d.appVersion && `app ${d.appVersion}`].filter(Boolean).join(", ");
  return (
    <DataTable
      rows={phones}
      getRowId={(d) => d.id}
      minWidth={0}
      countLabel="phones"
      toolbar={
        <Box>
          <Typography variant="h6" component="h2">
            Phones signed in to the app
          </Typography>
          <Typography color="textSecondary" sx={{ fontSize: 14.5 }}>
            Whose phone it is and its number stay with the client.
          </Typography>
        </Box>
      }
      columns={[
        {
          key: "phone",
          label: "Phone",
          mobile: "title",
          value: (d) => d.model || "",
          render: (d) => (
            <Box>
              <Typography sx={{ fontWeight: 600, fontSize: 15 }}>{d.model || "Unknown"}</Typography>
              <Typography color="textSecondary" sx={{ fontSize: 13.5, fontWeight: 400 }}>
                {about(d)}
              </Typography>
            </Box>
          ),
        },
        {
          key: "status",
          label: "Status",
          value: (d) => d.status,
          render: (d) => {
            const s = PHONE_STATUS[d.status] || PHONE_STATUS.never;
            return (
              <Tooltip title={d.issues.join(". ")}>
                <Chip size="small" label={s.label} color={s.color} variant={d.status === "ok" ? "filled" : "outlined"} />
              </Tooltip>
            );
          },
        },
        { key: "signedIn", label: "Signed in", align: "right", value: (d) => d.signedInAt || "", render: (d) => fmtDate(d.signedInAt) },
        { key: "active", label: "Last active", align: "right", value: (d) => d.activeAt || "", render: (d) => timeAgo(d.activeAt) },
      ]}
      empty={{ icon: <Smartphone />, title: "No phone yet", text: "A phone shows here once someone signs in to the app on it." }}
    />
  );
}

const FEW_BILLS = 4;

export default function CompanyPage() {
  const { id } = useParams();
  const { notify, confirm } = useFeedback();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState("");
  const [dialog, setDialog] = useState(null); // "order" | "edit" | "trial" | a bill to mark paid
  const [menu, setMenu] = useState(null);
  const [allBills, setAllBills] = useState(false);

  const load = useCallback(
    () =>
      companyAPI.get(id).then(
        (res) => {
          setData(res);
          setNotes(res.company.notes || "");
        },
        (e) => setError(e.message),
      ),
    [id],
  );
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LoadingState text="Loading client..." />;

  const { company: c, bills, phones, plans, signInUrl } = data;
  const done = async (message) => {
    await load();
    notify(message, "success");
  };
  const pick = (what) => {
    setMenu(null);
    setDialog(what);
  };
  const pause = async () => {
    setMenu(null);
    const ok = await confirm(
      c.paused || c.state === "paused"
        ? { title: `Start ${c.name} again?`, message: "Everyone there can sign in and work again.", confirmLabel: "Start again", destructive: false }
        : { title: `Pause ${c.name}?`, message: "Nobody there can sign in until you start it again, and their telecallers' app stops too. Nothing is deleted.", confirmLabel: "Pause" },
    );
    if (!ok) return;
    try {
      await companyAPI.update(c.id, { paused: c.state !== "paused" });
      await done(c.state === "paused" ? `${c.name} can work again` : `${c.name} is paused`);
    } catch (e) {
      notify(e.message, "error");
    }
  };
  const setDemo = async () => {
    setMenu(null);
    const ok = await confirm(
      c.demo
        ? { title: `Stop using ${c.name} as the demo?`, message: "Its example leads, calls, telecallers and forms are deleted, and the example campaign and chats no longer show. What was added by hand stays.", confirmLabel: "Stop", destructive: false }
        : { title: `Use ${c.name} as the demo?`, message: "Its CRM shows an example campaign and example chats where it has none of its own. Only for the one you show to buyers, not for a real client.", confirmLabel: "Use as demo", destructive: false },
    );
    if (!ok) return;
    try {
      await companyAPI.update(c.id, { demo: !c.demo });
      await done(c.demo ? `${c.name} is no longer the demo` : `${c.name} is a demo now`);
    } catch (e) {
      notify(e.message, "error");
    }
  };
  const fillExamples = async () => {
    setMenu(null);
    const ok = await confirm({
      title: `Fill ${c.name} with example data?`,
      message: "Its CRM gets made-up telecallers, phones, leads, calls and forms, up to today. Example data from before is replaced, with any change made to it. What was added by hand stays.",
      confirmLabel: "Fill",
      destructive: false,
    });
    if (!ok) return;
    notify("Filling the demo, it takes a few seconds", "info");
    try {
      const { made } = await companyAPI.fillExamples(c.id);
      await done(`${made.leads} leads, ${made.telecallers} telecallers and ${made.forms} forms are in ${c.name}`);
    } catch (e) {
      notify(e.message, "error");
    }
  };
  const saveNotes = async () => {
    try {
      await companyAPI.update(c.id, { notes });
      await done("Note saved");
    } catch (e) {
      notify(e.message, "error");
    }
  };

  const left = c.endsAt ? daysLeft(c.endsAt) : null;
  const over = c.endsAt && new Date(c.endsAt) < new Date();
  const contact = [
    c.contact.phone && { icon: <Phone size={17} />, text: c.contact.phone, href: `tel:${c.contact.phone}` },
    c.contact.email && { icon: <Mail size={17} />, text: c.contact.email, href: `mailto:${c.contact.email}` },
  ].filter(Boolean);

  return (
    <Page title={c.name}>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 340px" }, alignItems: "start" }}>
        <Stack spacing={1.5}>
          <Panel
            title={
              <Stack direction="row" component="span" sx={{ alignItems: "center", flexWrap: "wrap", columnGap: 1.25, rowGap: 0.5 }}>
                {planText(c)}
                <StateChip state={c.state} />
                {c.demo && <Chip size="small" label="Demo" />}
              </Stack>
            }
            hint={c.plan !== "trial" ? `${rupees(c.perMonth)} a month` : undefined}
            action={
              <Stack direction="row" spacing={1}>
                <Button variant="contained" onClick={() => setDialog("order")} sx={{ flex: 1 }}>
                  {c.plan === "trial" ? "Start a plan" : "Renew"}
                  {/* the short name on phones, where the plan's name is beside it */}
                  {c.plan !== "trial" && (
                    <Box component="span" sx={{ display: { xs: "none", sm: "inline" }, whiteSpace: "pre" }}>
                      , change or add
                    </Box>
                  )}
                </Button>
                <IconButton onClick={(e) => setMenu(e.currentTarget)} aria-label="More" aria-haspopup="menu" sx={{ width: 40, height: 40, border: 1, borderColor: "divider", bgcolor: "#fff" }}>
                  <Ellipsis size={18} />
                </IconButton>
                <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
                  <MenuItem onClick={() => pick("edit")}>
                    <ListItemIcon>
                      <Pencil size={17} />
                    </ListItemIcon>
                    Edit details
                  </MenuItem>
                  {c.plan === "trial" && (
                    <MenuItem onClick={() => pick("trial")}>
                      <ListItemIcon>
                        <CalendarPlus size={17} />
                      </ListItemIcon>
                      Change trial days
                    </MenuItem>
                  )}
                  <MenuItem onClick={setDemo}>
                    <ListItemIcon>
                      <Presentation size={17} />
                    </ListItemIcon>
                    {c.demo ? "Stop using as demo" : "Use as demo"}
                  </MenuItem>
                  {c.demo && (
                    <MenuItem onClick={fillExamples}>
                      <ListItemIcon>
                        <Database size={17} />
                      </ListItemIcon>
                      Fill with example data
                    </MenuItem>
                  )}
                  <MenuItem onClick={pause}>
                    <ListItemIcon>{c.state === "paused" ? <Play size={17} /> : <Pause size={17} />}</ListItemIcon>
                    {c.state === "paused" ? "Start again" : "Pause client"}
                  </MenuItem>
                </Menu>
              </Stack>
            }
          >
            <Stack spacing={3}>
              {c.endsAt && (
                <Box>
                  <Typography sx={{ mb: 1.5, fontWeight: 500 }}>{over ? `Ended ${ago(c.endsAt).toLowerCase()}` : `${count(left, "day")} left`}</Typography>
                  <TimeBar from={c.startsAt} to={c.endsAt} over={over} />
                </Box>
              )}
              <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { sm: "1fr 1fr" } }}>
                <Used label="Telecallers" used={c.usage.telecallers} max={c.limits.telecallers} />
                <Used label="Office logins" used={c.usage.office} max={c.limits.office} />
              </Box>
            </Stack>
          </Panel>

          <Phones phones={phones} />

          <Panel title="Bills" hint={c.own ? "Our own company: each bill is marked as paid in cash." : undefined} sx={{ pb: bills.length ? "8px !important" : undefined }} action={bills.length > FEW_BILLS && <Button size="small" onClick={() => setAllBills(!allBills)}>{allBills ? "Show fewer" : `See all ${bills.length}`}</Button>}>
            {!bills.length && <Typography color="textSecondary">No bills yet. One is made when you start a plan or add setup work.</Typography>}
            {/* the newest, and any still to be paid */}
            {bills.filter((b, i) => allBills || i < FEW_BILLS || !b.paidOn).map((b) => (
              <Stack key={b.id} direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, py: 1.75, borderTop: 1, borderColor: "divider" }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }}>{rupees(b.total)}</Typography>
                  <Typography color="textSecondary" sx={{ fontSize: 14 }}>
                    {[b.number, b.lines.filter((l) => l.amount > 0).map((l) => l.label).join(" + ")].filter(Boolean).join(", ")}
                  </Typography>
                </Box>
                {b.paidOn ? (
                  <Paid bill={b} />
                ) : (
                  <Button variant="outlined" onClick={() => setDialog(b)} sx={{ flexShrink: 0 }}>
                    Mark as paid
                  </Button>
                )}
              </Stack>
            ))}
          </Panel>
        </Stack>

        <Stack spacing={1.5}>
          <Panel title={c.contact.name || "Contact"}>
            <Stack spacing={1.25}>
              {contact.map((x) => (
                <Link key={x.href} href={x.href} underline="hover" color="inherit" sx={{ display: "flex", alignItems: "center", gap: 1.25, overflowWrap: "anywhere" }}>
                  {x.icon} {x.text}
                </Link>
              ))}
            </Stack>
            <Button fullWidth variant="outlined" startIcon={<WhatsAppIcon />} href={waLink(c.contact.phone, welcome(c, crmUrl(signInUrl)))} target="_blank" rel="noopener noreferrer" sx={{ mt: 2.5 }}>
              Send sign-in details
            </Button>
          </Panel>
          <Panel title="Logo">
            <LogoField
              url={c.logoUrl}
              hint="Shows at the top of their CRM. Without it, the company name shows there."
              onUpload={(file) => companyAPI.uploadLogo(c.id, file).then(load)}
              onRemove={() => companyAPI.removeLogo(c.id).then(load)}
            />
          </Panel>
          <Panel title="Use">
            <Stack spacing={1.25} sx={{ "& > *": { display: "flex", justifyContent: "space-between" } }}>
              {[
                ["Leads", c.usage.leads],
                ["Last lead added", ago(c.usage.lastLeadAt)],
                ["Last call", ago(c.usage.lastCallAt)],
                ["With us since", fmtDate(c.createdAt)],
              ].map(([k, v]) => (
                <Box key={k}>
                  <Typography color="textSecondary">{k}</Typography>
                  <Typography sx={{ fontWeight: 500 }}>{v}</Typography>
                </Box>
              ))}
            </Stack>
          </Panel>
          <Panel title="Your note" hint="Only you see this, not the client.">
            <TextField multiline minRows={3} value={notes} onChange={(e) => setNotes(e.target.value)} slotProps={{ htmlInput: { "aria-label": "Note", maxLength: 2000 } }} />
            {notes !== (c.notes || "") && (
              <Button variant="contained" onClick={saveNotes} sx={{ mt: 1.5 }}>
                Save note
              </Button>
            )}
          </Panel>
        </Stack>
      </Box>

      <UseAnalytics company={c.id} telecallers={c.usage.telecallers} phones={c.usage.phones} />

      {dialog === "order" && <Order company={c} plans={plans} onClose={() => setDialog(null)} onDone={done} />}
      {dialog === "edit" && <EditDetails company={c} onClose={() => setDialog(null)} onDone={done} />}
      {dialog === "trial" && <ExtendTrial company={c} plans={plans} onClose={() => setDialog(null)} onDone={done} />}
      {dialog?.id && <MarkPaid bill={dialog} company={c} onClose={() => setDialog(null)} onDone={() => done("Marked as paid")} />}
    </Page>
  );
}
