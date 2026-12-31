import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { LoadingState } from "../../components/common";
import { crmAPI } from "../../services/api";
import { prettyPhone } from "../crm/labels";
import { HEALTH, HEALTH_OF } from "./words";

// Can this number send right now, asked of Meta, and what to do if it can't
export default function HealthDialog({ number, onClose }) {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    crmAPI.whatsappHealth(number.id).then(setHealth, (e) => setError(e.message));
  }, [number.id]);
  const state = health && (HEALTH[health.state] || HEALTH.unknown);
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{`Health of ${prettyPhone(number.phone)}`}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!health && !error && <LoadingState text="Asking Meta..." />}
        {health && (
          <Stack spacing={2}>
            <Alert severity={state.color}>{state.text}</Alert>
            {health.problems.map((p, i) => (
              <Box key={i}>
                <Typography sx={{ fontWeight: 500 }}>{HEALTH_OF[p.of] || "WhatsApp"}</Typography>
                <Typography sx={{ fontSize: 14.5, overflowWrap: "anywhere" }}>{p.text}</Typography>
                {p.fix && <Typography color="textSecondary" sx={{ fontSize: 14, overflowWrap: "anywhere" }}>{p.fix}</Typography>}
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {health?.problems.length > 0 && (
          <Button variant="outlined" href={number.manager} target="_blank" rel="noopener noreferrer">
            Open Meta
          </Button>
        )}
        <Button variant="contained" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
