import { useEffect, useState } from "react";
import { useFeedback } from "../components/Feedback";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import { adminAPI, authHelper, PORTAL } from "../services/api";
import { STRIPE } from "../theme";
import { FrameLogo } from "../components/Brand";
import OtpInput from "../components/OtpInput";

// Set by the dashboard when an account was signed out for using the wrong portal
const readPortalNotice = () => {
  try {
    const notice = JSON.parse(sessionStorage.getItem("portalNotice") || "null");
    sessionStorage.removeItem("portalNotice");
    return notice;
  } catch {
    return null;
  }
};

// There are no passwords: every sign-in is a one-time code, sent to the WhatsApp
// number saved on the account, or to its email address for those who'd rather
const CHANNELS = {
  whatsapp: {
    tab: "WhatsApp",
    send: (id) => adminAPI.sendLoginOtp(id),
    verify: (id, code) => adminAPI.verifyLoginOtp(id, code),
    field: {
      label: "Mobile number",
      placeholder: "98765 43210",
      autoComplete: "tel",
      inputMode: "tel",
      type: "tel",
      adornment: "+91",
    },
    change: "Change number",
    sent: "Code sent to your WhatsApp.",
    other: "Use email instead",
  },
  email: {
    tab: "Email",
    send: (id) => adminAPI.sendEmailLoginOtp(id),
    verify: (id, code) => adminAPI.verifyEmailLoginOtp(id, code),
    field: {
      label: "Email address",
      placeholder: "you@company.com",
      autoComplete: "email",
      inputMode: "email",
      type: "email",
    },
    change: "Change email",
    sent: "Code sent to your email.",
    other: "Use mobile number instead",
  },
};

// Who each address is for
const FOR = {
  "admin.crm": "For owners and admins",
  "team.crm": "For your office team",
};

// The bee and one line about the product on one side, the form on the other
function Frame({ children }) {
  return (
    <Box sx={{ minHeight: "100dvh", display: "grid", gridTemplateColumns: { md: "minmax(0, 5fr) minmax(0, 6fr)" }, gridTemplateRows: { xs: "auto 1fr", md: "1fr" } }}>
      <Box
        sx={{
          bgcolor: STRIPE,
          color: "#fff",
          p: { xs: 2.5, md: 6 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <FrameLogo sub="CRM" height={48} />
        <Typography
          sx={{ display: { xs: "none", md: "block" }, fontSize: "clamp(34px, 3.6vw, 54px)", fontWeight: 600, lineHeight: 1.12, letterSpacing: "-0.03em", maxWidth: "11ch" }}
        >
          Leads, calls and follow-ups in one place.
        </Typography>
      </Box>
      <Box sx={{ display: "grid", placeItems: { xs: "start center", md: "center" }, px: 2.5, py: { xs: 5, md: 6 }, bgcolor: "#fff" }}>
        <Box sx={{ width: "100%", maxWidth: 400 }}>{children}</Box>
      </Box>
    </Box>
  );
}

const EMPTY_STEP = { id: "", code: "", codeSent: false, resendIn: 0 };

export default function Login() {
  const navigate = useNavigate();
  const { notify } = useFeedback();

  // Deferred (and cancelled on cleanup) so it fires exactly once, after the
  // toast container is ready, even when React runs effects twice in dev
  useEffect(() => {
    if (!sessionStorage.getItem("sessionExpired")) return undefined;
    const t = setTimeout(() => {
      sessionStorage.removeItem("sessionExpired");
      notify("Your session expired. Please sign in again.", "warning");
    }, 0);
    return () => clearTimeout(t);
  }, [notify]);

  const [portalNotice] = useState(readPortalNotice);
  const [channel, setChannel] = useState("whatsapp");
  // Each way keeps its own progress, so switching never loses what was typed
  // or a code that was already sent
  const [steps, setSteps] = useState({ whatsapp: { ...EMPTY_STEP }, email: { ...EMPTY_STEP } });
  const [loading, setLoading] = useState(false);
  const [choice, setChoice] = useState(null); // { choose: [{ id, company }], ticket }: one number, two companies

  const ch = CHANNELS[channel];
  const { id, code, codeSent, resendIn } = steps[channel];
  const update = (key, patch) => setSteps((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));

  // One tick drives the resend countdown of both ways
  const counting = steps.whatsapp.resendIn > 0 || steps.email.resendIn > 0;
  useEffect(() => {
    if (!counting) return undefined;
    const t = setInterval(() => {
      setSteps((prev) => {
        const next = { ...prev };
        for (const key of Object.keys(prev)) {
          if (prev[key].resendIn > 0) next[key] = { ...prev[key], resendIn: prev[key].resendIn - 1 };
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [counting]);

  const switchChannel = () => setChannel((c) => (c === "whatsapp" ? "email" : "whatsapp"));

  // A different number/email has its own cooldown on the server, so the timer restarts
  const changeId = () => update(channel, { codeSent: false, code: "", resendIn: 0 });

  const handleSend = async (e) => {
    e?.preventDefault();
    if (resendIn > 0) return;
    const key = channel;
    setLoading(true);
    try {
      const response = await ch.send(id.trim());
      update(key, { codeSent: true, code: "", resendIn: response.resendAfterSeconds || 60 });
      // the server's own words, e.g. "Code sent on WhatsApp to +91 ••••••1942."
      notify(response.message || ch.sent, "success");
    } catch (err) {
      // A code went out moments ago: go to the code step and count down instead
      if (err.status === 429 && err.data?.retryAfter) {
        update(key, { codeSent: true, resendIn: err.data.retryAfter });
        notify(`A code was sent less than a minute ago. Use that code, or ask for a new one in ${err.data.retryAfter}s.`, "info");
      } else {
        // e.g. "No account uses +91 ••••••3210…" or authkey.io's refusal
        notify(err.message || "Could not send the code.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  const enter = (response) => {
    if (!response.token) return;
    authHelper.saveToken(response.token, response.expiresAt);
    notify(`Welcome back${response.data?.username ? `, ${response.data.username}` : ""}!`, "success");
    navigate("/dashboard");
  };

  const pickCompany = async (accountId) => {
    setLoading(true);
    try {
      enter(await adminAPI.loginCompany(choice.ticket, accountId));
    } catch (err) {
      // the ticket is short-lived: a new code gives a new one
      setChoice(null);
      changeId();
      notify(err.message || "Could not sign in.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e, typed = code) => {
    e?.preventDefault();
    if (!/^\d{6}$/.test(typed) || loading) return;
    const key = channel;
    setLoading(true);
    try {
      const response = await ch.verify(id.trim(), typed);
      if (response.choose) setChoice(response);
      else enter(response);
    } catch (err) {
      // wrong or expired: clear the boxes so the next try starts from the first one
      update(key, { code: "" });
      notify(err.message || "Could not verify the code.", "error");
    } finally {
      setLoading(false);
    }
  };

  const content = (
    <>
        {portalNotice?.appOnly && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            Telecallers sign in from the BuzingBee app only, not on the web.
          </Alert>
        )}
        {portalNotice?.office && !portalNotice.appOnly && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            That account is for BuzingBee&apos;s admin panel. The CRM has a login of its own.
          </Alert>
        )}
        {portalNotice && !portalNotice.appOnly && !portalNotice.office && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            This account signs in at{" "}
            <Link href={`${window.location.protocol}//${portalNotice.host}/login`} sx={{ fontWeight: 600 }}>
              {portalNotice.host}
            </Link>
            .
          </Alert>
        )}

        {choice ? (
          <Stack spacing={1.5}>
            <Typography sx={{ fontWeight: 500 }}>This number is in more than one company. Which one do you want to open?</Typography>
            {choice.choose.map((c) => (
              <Button key={c.id} variant="outlined" size="large" disabled={loading} onClick={() => pickCompany(c.id)} sx={{ justifyContent: "flex-start", minHeight: 56, fontSize: 16 }}>
                {c.company}
              </Button>
            ))}
          </Stack>
        ) : (
        <Box component="form" onSubmit={codeSent ? handleVerify : handleSend}>
          <Stack spacing={3}>
            <TextField
              key={channel}
              size="medium"
              label={ch.field.label}
              type={ch.field.type}
              value={id}
              onChange={(e) => update(channel, { id: e.target.value })}
              placeholder={ch.field.placeholder}
              required
              autoFocus
              autoComplete={ch.field.autoComplete}
              inputMode={ch.field.inputMode}
              disabled={loading || codeSent}
              slotProps={
                ch.field.adornment
                  ? { input: { startAdornment: <InputAdornment position="start">{ch.field.adornment}</InputAdornment> } }
                  : undefined
              }
            />

            {!codeSent && (
              <Link
                component="button"
                type="button"
                underline="hover"
                onClick={switchChannel}
                disabled={loading}
                sx={{ alignSelf: "flex-start", mt: "10px !important", fontSize: 14, fontWeight: 600 }}
              >
                {ch.other}
              </Link>
            )}

            {codeSent && (
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                  Enter the 6-digit code
                </Typography>
                <OtpInput
                  value={code}
                  onChange={(v) => update(channel, { code: v })}
                  onComplete={(v) => handleVerify(null, v)}
                  disabled={loading}
                  autoFocus
                />
              </Box>
            )}

            {codeSent && (
              <Stack direction="row" sx={{ justifyContent: "space-between", mt: -1 }}>
                <Link
                  component="button"
                  type="button"
                  underline="hover"
                  sx={{ fontSize: 14, fontWeight: 600 }}
                  onClick={changeId}
                >
                  {ch.change}
                </Link>
                <Link
                  component="button"
                  type="button"
                  underline="hover"
                  sx={{
                    fontSize: 14,
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                    ...(resendIn > 0 && { color: "text.disabled", cursor: "default", textDecoration: "none" }),
                  }}
                  disabled={resendIn > 0 || loading}
                  onClick={handleSend}
                >
                  {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                </Link>
              </Stack>
            )}

            <Button
              type="submit"
              variant="contained"
              size="large"
              sx={{ minHeight: 52, fontSize: 16 }}
              disabled={loading || (codeSent && !/^\d{6}$/.test(code))}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
            >
              {loading ? "Please wait..." : codeSent ? "Sign in" : "Send code"}
            </Button>
          </Stack>
        </Box>
        )}
    </>
  );

  return (
    <Frame>
      <Typography component="h1" sx={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em" }}>
        Sign in
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 4 }}>
        {FOR[PORTAL]}
      </Typography>
      {content}
    </Frame>
  );
}
