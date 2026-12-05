import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { PhoneIncoming, PhoneMissed, PhoneOutgoing, Play, Smartphone } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { fmtDateTime } from "./labels";

const ICONS = { outbound: PhoneOutgoing, inbound: PhoneIncoming, missed: PhoneMissed };
const DIRECTION = { outbound: "Outgoing", inbound: "Incoming", missed: "Missed" };

const duration = (sec = 0) => (sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`);

// SIM calls captured by the field app for this lead, with recording playback.
// Hidden until the app has synced at least one call for the lead.
// ponytail: first page only (server default limit); add "load more" on nextCursor if leads get long call histories.
export default function LeadCalls({ leadId }) {
  const [calls, setCalls] = useState([]);
  const [audio, setAudio] = useState({}); // callId -> signed url | "loading" | "error"

  useEffect(() => {
    mobileAPI
      .calls({ leadId })
      .then((res) => setCalls(res.calls || []))
      .catch(() => {});
  }, [leadId]);

  const play = async (call) => {
    setAudio((a) => ({ ...a, [call.id]: "loading" }));
    try {
      const res = await mobileAPI.recordingUrl(call.recording.id);
      setAudio((a) => ({ ...a, [call.id]: res.url }));
    } catch {
      setAudio((a) => ({ ...a, [call.id]: "error" }));
    }
  };

  if (calls.length === 0) return null;

  return (
    <Paper sx={{ p: { xs: 2, md: 3 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1.5 }}>
        <Box sx={{ width: 36, height: 36, borderRadius: 1, display: "grid", placeItems: "center", bgcolor: "#dcfce7", color: "#15803d" }}>
          <Smartphone size={18} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" sx={{ lineHeight: 1.3 }}>
            Phone calls
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Captured by the field app
          </Typography>
        </Box>
      </Stack>
      <Box sx={{ "& > div + div": { borderTop: 1, borderColor: "divider" } }}>
        {calls.map((c) => {
          const Icon = ICONS[c.direction] || PhoneOutgoing;
          const src = audio[c.id];
          return (
            <Box key={c.id} sx={{ py: 1.25 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                <Icon size={16} color={c.direction === "missed" ? "#b91c1c" : "#475569"} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {DIRECTION[c.direction]}
                    {c.direction !== "missed" && `, ${duration(c.durationSec)}`}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {fmtDateTime(c.startedAt)}
                  </Typography>
                </Box>
                {c.recording && !src?.startsWith?.("http") && (
                  <Button
                    size="small"
                    startIcon={<Play size={14} />}
                    disabled={src === "loading"}
                    onClick={() => play(c)}
                  >
                    {src === "error" ? "Retry" : "Play"}
                  </Button>
                )}
              </Stack>
              {src?.startsWith?.("http") && (
                <Box component="audio" controls autoPlay src={src} sx={{ width: "100%", mt: 1, height: 36 }} />
              )}
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}
