import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Paper from "@mui/material/Paper";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Check, Copy } from "lucide-react";
import { companyAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { LoadingState, Panel, WhatsAppIcon } from "../../components/common";
import { fmtDate } from "../finance/format";
import { Bill, Choice, ExtraTelecallers, MonthChoices, OneTime, Page, PaidInCash, Payment, Row } from "./parts";
import { count, crmUrl, EMPTY_ORDER, inDays, paymentToApi, useQuote, waLink, welcome } from "./plan";

// Made: hand the owner their sign-in address
function Ready({ company, signInUrl }) {
  const navigate = useNavigate();
  const { notify } = useFeedback();
  const text = welcome(company, signInUrl);
  const copy = () => navigator.clipboard.writeText(text).then(() => notify("Message copied", "success"), () => notify("Could not copy. Select the message and copy it.", "error"));
  return (
    <Paper sx={{ p: { xs: 3, sm: 5 }, maxWidth: 680 }}>
      <Box sx={{ width: 52, height: 52, borderRadius: "50%", bgcolor: "success.main", color: "#fff", display: "grid", placeItems: "center", mb: 2.5 }}>
        <Check size={26} />
      </Box>
      <Typography component="h1" sx={{ fontSize: { xs: 26, sm: 30 }, fontWeight: 600, letterSpacing: "-0.02em" }}>
        {company.name} is ready
      </Typography>
      <Typography color="textSecondary" sx={{ fontSize: 16, mt: 1 }}>
        Send {company.contact.name} this message so they can sign in.
      </Typography>
      <Typography component="pre" sx={{ my: 3, p: 2.5, borderRadius: 1.5, bgcolor: "background.default", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "inherit", fontSize: 15, lineHeight: 1.6 }}>
        {text}
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
        <Button size="large" variant="contained" startIcon={<WhatsAppIcon />} href={waLink(company.contact.phone, text)} target="_blank" rel="noopener noreferrer">
          Send on WhatsApp
        </Button>
        <Button size="large" variant="outlined" startIcon={<Copy />} onClick={copy}>
          Copy message
        </Button>
        <Button size="large" onClick={() => navigate(`/dashboard/companies/${company.id}`)}>
          Open client
        </Button>
      </Stack>
    </Paper>
  );
}

export default function NewCompany() {
  const { notify } = useFeedback();
  const [base, setBase] = useState(null); // prices
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [owner, setOwner] = useState({ name: "", phone: "", email: "" });
  const [own, setOwn] = useState(false); // BuzingBee itself: a plan like any client, paid in cash
  const [picked, setPlan] = useState("trial");
  const plan = own ? "start" : picked;
  const [trialDays, setTrialDays] = useState(7);
  const [order, setOrder] = useState(EMPTY_ORDER);
  const [payment, setPayment] = useState(null); // null: they pay later
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [made, setMade] = useState(null);

  useEffect(() => {
    companyAPI.list().then(setBase, (e) => setLoadError(e.message));
  }, []);

  // A trial pays for one-time work only
  const paying = plan === "start" ? order : { ...EMPTY_ORDER, telecallerSetup: order.telecallerSetup, whatsappSetup: order.whatsappSetup, templates: order.templates };
  // a trial with no setup has nothing to bill
  const { quote } = useQuote(Object.values(paying).some(Boolean) ? paying : null);

  if (loadError) return <Alert severity="error">{loadError}</Alert>;
  if (!base) return <LoadingState text="Loading..." />;
  if (made) return <Ready {...made} />;

  const { plans } = base;
  const clear = (k) => setFields((f) => ({ ...f, [k]: undefined }));
  const ownerField = (key, field, label, props) => (
    <TextField
      label={label}
      value={owner[key]}
      onChange={(e) => {
        setOwner({ ...owner, [key]: e.target.value });
        clear(field);
      }}
      error={Boolean(fields[field])}
      helperText={fields[field]}
     
      required
      {...props}
    />
  );

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await companyAPI.create({ name, own, owner, plan, trialDays, ...paying, paid: quote && !own ? paymentToApi(payment) : null });
      setMade({ signInUrl: crmUrl(res.signInUrl), company: { id: res.id, name: name.trim(), contact: owner } });
    } catch (err) {
      setFields(err.data?.fields || {});
      setError(err.data?.fields ? "" : err.message); // field errors show at the field
      if (err.data?.fields) notify("Check the fields marked in red", "error");
      setSaving(false);
    }
  };

  const until = fmtDate(inDays(trialDays));
  return (
    <Page
    >
      <Box component="form" noValidate onSubmit={submit} sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { md: "minmax(0, 1fr) 340px" }, alignItems: "start" }}>
        <Stack spacing={1.5}>
          <Panel title="Company">
            <TextField
              label="Company name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clear("name");
              }}
              error={Boolean(fields.name)}
              helperText={fields.name}
              required
              autoFocus
              sx={{ mb: 2 }}
            />
            <Row title="This is our own company" text="It takes a plan like any client. Each bill is marked as paid in cash.">
              <Checkbox
                checked={own}
                onChange={(e) => {
                  setOwn(e.target.checked);
                  if (e.target.checked && !order.months) setOrder({ ...order, months: 3 });
                }}
                slotProps={{ input: { "aria-label": "This is our own company" } }}
              />
            </Row>
          </Panel>

          <Panel
            title="Owner"
            hint={
              own
                ? "A new login, only for the CRM. Use an email that isn't already used in this panel."
                : "They sign in with a one-time code on WhatsApp or email, so there is no password to share."
            }
          >
            <Stack spacing={2.5}>
              {ownerField("name", "ownerName", "Owner's name")}
              <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { sm: "1fr 1fr" } }}>
                {ownerField("phone", "ownerPhone", "Mobile number", { type: "tel", placeholder: "98765 43210" })}
                {ownerField("email", "ownerEmail", "Email", { type: "email" })}
              </Box>
            </Stack>
          </Panel>

          <Panel title="Plan">
            <Stack role="radiogroup" aria-label="Plan" direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              {!own && <Choice on={plan === "trial"} onClick={() => setPlan("trial")} title="Free trial" text={`${plans.trialDays.min} to ${plans.trialDays.max} days`} />}
              <Choice
                on={plan === "start"}
                onClick={() => {
                  setPlan("start");
                  if (!order.months) setOrder({ ...order, months: 3 });
                }}
                title="Start plan"
                text={`${count(plans.start.telecallers, "telecaller")}, ${plans.start.officeLogins} office logins`}
              />
            </Stack>
            {plan === "trial" && (
              <Box sx={{ mt: 3 }}>
                <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                  <Typography sx={{ fontWeight: 600 }}>{count(trialDays, "day")}</Typography>
                  <Typography color="textSecondary">until {until}</Typography>
                </Stack>
                <Box sx={{ px: 1.25 }}>
                  <Slider
                    value={trialDays}
                    onChange={(_, v) => setTrialDays(v)}
                    min={plans.trialDays.min}
                    max={plans.trialDays.max}
                    aria-label="Trial days"
                    getAriaValueText={(v) => `${v} days`}
                  />
                </Box>
              </Box>
            )}
            {plan === "start" && (
              <Box sx={{ mt: 3 }}>
                <Box sx={{ mb: 2.5 }}>
                  <MonthChoices plans={plans} value={order.months} onChange={(months) => setOrder({ ...order, months })} />
                </Box>
                <ExtraTelecallers plans={plans} order={order} onChange={setOrder} included={`${plans.start.telecallers} are included.`} />
              </Box>
            )}
          </Panel>

          <Panel title="Setup by us" hint="Charged once. Leave it out if they do it themselves." sx={{ pb: "12px !important" }}>
            <OneTime plans={plans} order={order} onChange={setOrder} />
          </Panel>
        </Stack>

        <Box sx={{ position: { md: "sticky" }, top: 0 }}>
          <Bill
            gstPct={plans.gstPct}
            quote={quote}
            note={plan === "trial" ? `Nothing to pay. The free trial runs until ${until}.` : "Choose the months to see the bill."}
          >
            {quote && <Box sx={{ mb: 2.5 }}>{own ? <PaidInCash /> : <Payment later value={payment} onChange={setPayment} />}</Box>}
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <Button type="submit" variant="contained" size="large" fullWidth disabled={saving}>
              {saving ? "Setting up..." : "Onboard client"}
            </Button>
          </Bill>
        </Box>
      </Box>
    </Page>
  );
}
