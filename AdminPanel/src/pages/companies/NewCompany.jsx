import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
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
import { Bill, Choice, ExtraTelecallers, MonthChoices, OneTime, Page, Payment } from "./parts";
import { count, crmUrl, EMPTY_ORDER, inDays, paymentToApi, useQuote, waLink, welcome } from "./plan";

// Made: hand the owner their sign-in address
function Ready({ company, signInUrl, home }) {
  const navigate = useNavigate();
  const { notify } = useFeedback();
  const text = welcome(company, signInUrl);
  const copy = () => navigator.clipboard.writeText(text).then(() => notify("Message copied", "success"), () => notify("Could not copy. Select the message and copy it.", "error"));
  const open = <Button size="large" variant={home ? "contained" : "text"} onClick={() => navigate(`/dashboard/companies/${company.id}`)}>{home ? "Open BuzingBee" : "Open client"}</Button>;
  return (
    <Paper sx={{ p: { xs: 3, sm: 5 }, maxWidth: 680 }}>
      <Box sx={{ width: 52, height: 52, borderRadius: "50%", bgcolor: "success.main", color: "#fff", display: "grid", placeItems: "center", mb: 2.5 }}>
        <Check size={26} />
      </Box>
      <Typography component="h1" sx={{ fontSize: { xs: 26, sm: 30 }, fontWeight: 600, letterSpacing: "-0.02em" }}>
        {company.name} is ready
      </Typography>
      {home ? (
        <>
          <Typography color="textSecondary" sx={{ fontSize: 16, mt: 1, mb: 3.5 }}>
            Sign in at <Link href={signInUrl} target="_blank" rel="noopener">{signInUrl}</Link> to see your leads the way a client sees theirs. You can onboard clients now.
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            {open}
            <Button size="large" variant="outlined" onClick={() => navigate("/dashboard/companies")}>
              See all clients
            </Button>
          </Stack>
        </>
      ) : (
        <>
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
            {open}
          </Stack>
        </>
      )}
    </Paper>
  );
}

export default function NewCompany() {
  const { notify } = useFeedback();
  const [base, setBase] = useState(null); // prices, and whether BuzingBee is in yet
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [owner, setOwner] = useState({ name: "", phone: "", email: "" });
  const [plan, setPlan] = useState("trial");
  const [trialDays, setTrialDays] = useState(7);
  const [order, setOrder] = useState(EMPTY_ORDER);
  const [payment, setPayment] = useState(null); // null: they pay later
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [made, setMade] = useState(null);

  useEffect(() => {
    companyAPI.list().then(
      (d) => {
        setBase(d);
        if (!d.ready) {
          setName("BuzingBee");
          setPlan("own");
        }
      },
      (e) => setLoadError(e.message),
    );
  }, []);

  // A trial pays for one-time work only
  const paying = plan === "start" ? order : { ...EMPTY_ORDER, telecallerSetup: order.telecallerSetup, whatsappSetup: order.whatsappSetup, templates: order.templates };
  // a trial with no setup has nothing to bill
  const { quote } = useQuote(Object.values(paying).some(Boolean) ? paying : null);

  if (loadError) return <Alert severity="error">{loadError}</Alert>;
  if (!base) return <LoadingState text="Loading..." />;
  if (made) return <Ready {...made} />;

  const home = !base.ready;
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
      const res = await companyAPI.create({ home, name, owner, plan, trialDays, ...(plan === "own" ? {} : { ...paying, paid: quote ? paymentToApi(payment) : null }) });
      setMade({ home, signInUrl: crmUrl(res.signInUrl), company: { id: res.id, name: name.trim(), contact: owner } });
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
              autoFocus={!home}
            />
          </Panel>

          {home ? (
            <Panel title="Owner" hint="You, with the account you are signed in with now. Your team keeps signing in where they do today." />
          ) : (
            <Panel title="Owner" hint="They sign in with a one-time code on WhatsApp or email, so there is no password to share.">
              <Stack spacing={2.5}>
                {ownerField("name", "ownerName", "Owner's name")}
                <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { sm: "1fr 1fr" } }}>
                  {ownerField("phone", "ownerPhone", "Mobile number", { type: "tel", placeholder: "98765 43210" })}
                  {ownerField("email", "ownerEmail", "Email", { type: "email" })}
                </Box>
              </Stack>
            </Panel>
          )}

          <Panel title="Plan">
            <Stack role="radiogroup" aria-label="Plan" direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              {home && <Choice on={plan === "own"} onClick={() => setPlan("own")} title="Own use" text="No bill, no limit, no end date" />}
              <Choice on={plan === "trial"} onClick={() => setPlan("trial")} title="Free trial" text={`${plans.trialDays.min} to ${plans.trialDays.max} days`} />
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

          {plan !== "own" && (
            <Panel title="Setup by us" hint="Charged once. Leave it out if they do it themselves." sx={{ pb: "12px !important" }}>
              <OneTime plans={plans} order={order} onChange={setOrder} />
            </Panel>
          )}
        </Stack>

        <Box sx={{ position: { md: "sticky" }, top: 0 }}>
          <Bill
            gstPct={plans.gstPct}
            quote={plan === "own" ? null : quote}
            note={plan === "own" ? "No bill. This is your own company." : plan === "trial" ? `Nothing to pay. The free trial runs until ${until}.` : "Choose the months to see the bill."}
          >
            {quote && plan !== "own" && (
              <Box sx={{ mb: 2.5 }}>
                <Payment later value={payment} onChange={setPayment} />
              </Box>
            )}
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <Button type="submit" variant="contained" size="large" fullWidth disabled={saving}>
              {saving ? "Setting up..." : home ? "Onboard BuzingBee" : "Onboard client"}
            </Button>
          </Bill>
        </Box>
      </Box>
    </Page>
  );
}
