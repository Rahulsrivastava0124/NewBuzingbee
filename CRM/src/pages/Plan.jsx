import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Phone } from "lucide-react";
import { crmAPI } from "../services/api";
import { LoadingState, WhatsAppIcon } from "../components/common";
import { fmtDate } from "../utils/format";
import { Panel, StateChip, Used } from "../components/parts";
import { count, daysLeft, planText, rupees, waLink } from "../utils/plan";

// BuzingBee's public number, as on buzingbee.com
const BUZINGBEE = "+91 73608 79787";

// The owner's own plan. Buying is through BuzingBee for now, so this says what they have and whom to call.
export default function Plan() {
  const [c, setCompany] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    crmAPI.company().then((r) => setCompany(r.company), (e) => setError(e.message));
  }, []);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!c) return <LoadingState text="Loading your plan..." />;

  const over = ["due", "ended"].includes(c.state);
  const when = !c.endsAt
    ? "No end date"
    : over
      ? `Ended on ${fmtDate(c.endsAt)}`
      : `${count(daysLeft(c.endsAt), "day")} left, until ${fmtDate(c.endsAt)}`;
  return (
    <Box>
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { lg: "repeat(2, minmax(0, 1fr))" }, alignItems: "start" }}>
        <Panel title={planText(c)} action={<StateChip state={c.state} />}>
          <Typography sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 600, letterSpacing: "-0.02em" }}>{when}</Typography>
          {c.plan === "start" && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {rupees(c.perMonth)} a month, plus GST
            </Typography>
          )}
          <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { sm: "1fr 1fr" }, mt: 3.5 }}>
            <Used label="Telecallers" {...c.telecallers} />
            <Used label="Office logins" {...c.office} />
          </Box>
        </Panel>
        {c.plan !== "own" && (
          <Panel title={over ? "Renew your plan" : "Need more time or telecallers?"} hint="Talk to BuzingBee, Monday to Saturday in office hours.">
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button
                variant="contained"
                size="large"
                startIcon={<WhatsAppIcon />}
                href={waLink(BUZINGBEE, `Hi BuzingBee, this is about the CRM plan of ${c.name}.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Message on WhatsApp
              </Button>
              <Button variant="outlined" size="large" startIcon={<Phone />} href={`tel:${BUZINGBEE.replace(/\s/g, "")}`}>
                {BUZINGBEE}
              </Button>
            </Stack>
          </Panel>
        )}
      </Box>
    </Box>
  );
}
