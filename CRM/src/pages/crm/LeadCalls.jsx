import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { PhoneIncoming, PhoneMissed, PhoneOutgoing, Play, Smartphone } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { LoadingState } from "../../components/common";
import { CALL_RESULTS as RESULT, callDetail as detail, fmtDateTime } from "./labels";

const ICONS = { outbound: PhoneOutgoing, inbound: PhoneIncoming, missed: PhoneMissed };

// The call timeline of a lead, or of a `number` that isn't one: every SIM call the field app
// captured, newest first, with its recording. On a lead it stays hidden until there is a call.
export default function LeadCalls({ leadId, number, device }) {
  const [calls, setCalls] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [error, setError] = useState("");
  const [audio, setAudio] = useState({}); // callId -> signed url | "loading" | "error"

  const load = (after) =>
    mobileAPI
      .calls({ leadId, number, device, limit: 100, cursor: after })
      .then((res) => {
        setCalls((cur) => [...((after && cur) || []), ...(res.calls || [])].sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt)));
        setCursor(res.nextCursor || null);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load the calls"));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId, number, device]);

  const play = async (call) => {
    setAudio((a) => ({ ...a, [call.id]: "loading" }));
    try {
      const res = await mobileAPI.recordingUrl(call.recording.id);
      setAudio((a) => ({ ...a, [call.id]: res.url }));
    } catch {
      setAudio((a) => ({ ...a, [call.id]: "error" }));
    }
  };

  if (error && !calls) {
    return (
      <Typography color="error" variant="body2">
        {error}
      </Typography>
    );
  }
  if (!calls?.length) return calls || leadId ? null : <LoadingState text="Loading calls..." />;

  return (
    <Paper sx={{ p: { xs: 2, md: 3 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2 }}>
        <Box sx={{ width: 36, height: 36, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: "var(--green-bg)", color: "var(--green)" }}>
          <Smartphone size={18} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" sx={{ lineHeight: 1.3 }}>
            {/* the count is right only once every call is here */}
            {cursor ? "Phone calls" : `${calls.length} phone call${calls.length === 1 ? "" : "s"}`}
          </Typography>
          {!cursor && (
            <Typography variant="body2" color="text.secondary">
              {Object.entries(RESULT)
                .map(([key, r]) => [calls.filter((c) => (c.result || "connected") === key).length, r.label])
                .filter(([n]) => n > 0)
                .map(([n, label]) => `${n} ${label.toLowerCase()}`)
                .join(", ")}
            </Typography>
          )}
        </Box>
      </Stack>
      {calls.map((c, i) => {
        const Icon = ICONS[c.direction] || PhoneOutgoing;
        const r = RESULT[c.result] || RESULT.connected;
        const src = audio[c.id];
        const last = i === calls.length - 1;
        return (
          <Stack key={c.id} direction="row" spacing={1.5}>
            {/* the line that joins one call to the one before it */}
            <Stack sx={{ alignItems: "center", flexShrink: 0 }}>
              <Box sx={{ width: 32, height: 32, borderRadius: "50%", display: "grid", placeItems: "center", color: r.color, bgcolor: `color-mix(in srgb, ${r.color} 12%, transparent)` }}>
                <Icon size={15} />
              </Box>
              {!last && <Box sx={{ flex: 1, width: "2px", minHeight: 12, my: 0.5, bgcolor: "divider" }} />}
            </Stack>
            <Box sx={{ flex: 1, minWidth: 0, pb: last ? 0 : 2 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" color="text.secondary">
                    <Box component="span" sx={{ fontWeight: 500, color: r.color }}>
                      {r.label}
                    </Box>
                    , {detail(c)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {fmtDateTime(c.startedAt)}
                    {c.by ? ` by ${c.by}` : ""}
                  </Typography>
                </Box>
                {c.recording && !src?.startsWith?.("http") && (
                  <Button size="small" variant="outlined" startIcon={<Play size={14} />} disabled={src === "loading"} onClick={() => play(c)}>
                    {src === "loading" ? "Loading…" : src === "error" ? "Retry" : "Play"}
                  </Button>
                )}
              </Stack>
              {src?.startsWith?.("http") && (
                <Box component="audio" controls autoPlay src={src} sx={{ width: "100%", mt: 1, height: 36, display: "block" }} />
              )}
            </Box>
          </Stack>
        );
      })}
      {cursor && (
        <Box sx={{ textAlign: "center", mt: 2 }}>
          <Button size="small" onClick={() => load(cursor)}>
            Show older calls
          </Button>
        </Box>
      )}
      {error && (
        <Typography color="error" variant="body2" sx={{ mt: 1 }}>
          {error}
        </Typography>
      )}
    </Paper>
  );
}
