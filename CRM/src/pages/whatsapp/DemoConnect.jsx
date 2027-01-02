import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MobileStepper from "@mui/material/MobileStepper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { AnimatePresence, motion } from "motion/react";
import { Building2, CircleCheck, KeyRound, LogIn, Phone } from "lucide-react";
import { IconTile } from "../../components/common";
import { joinDemo, nextDemoPhone } from "./demoWhatsapp";

// [icon, title, words, what is filled in there]
const STEPS = [
  [<LogIn />, "Sign in to Facebook", "Meta opens a window of its own. You sign in there, so the CRM never sees your password."],
  [<Building2 />, "Choose your business", "Pick your business at Meta, or make one with its name and address.", "Your business"],
  [<Phone />, "Choose the number", "The number that will send messages. One on the WhatsApp Business app can stay on the phone too.", nextDemoPhone],
  [<KeyRound />, "Enter the code", "Meta sends a code to that number, to check it is yours.", "• • • • • •"],
  [<CircleCheck />, "The number is connected", "Templates, chats, campaigns and automatic messages work from here on."],
];

// in from the side they are going to, out by the other
const slide = { from: (way) => ({ x: way * 60, opacity: 0 }), here: { x: 0, opacity: 1 }, to: (way) => ({ x: way * -60, opacity: 0 }) };

// What a client goes through in Meta's window, shown in the demo. Nothing is typed and nobody is asked
export default function DemoConnect({ onClose, onDone }) {
  const [[at, way], setAt] = useState([0, 1]); // the step, and which way it was reached
  const [phone] = useState(nextDemoPhone);
  const [icon, title, words, filled] = STEPS[at];
  const last = at === STEPS.length - 1;
  const next = () => {
    if (!last) return setAt([at + 1, 1]);
    joinDemo();
    onClose();
    return onDone();
  };
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        Connect WhatsApp
        <Chip size="small" label="Example" />
      </DialogTitle>
      <DialogContent>
        <Box aria-live="polite" sx={{ overflow: "hidden" }}>
          <AnimatePresence mode="wait" initial={false} custom={way}>
            <Stack component={motion.div} key={at} custom={way} variants={slide} initial="from" animate="here" exit="to" transition={{ duration: 0.18 }} spacing={1.5} sx={{ minHeight: 230, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
              <IconTile size={56} color={last ? "success" : "info"}>
                {icon}
              </IconTile>
              <Typography sx={{ fontSize: 17, fontWeight: 500 }}>{title}</Typography>
              <Typography color="textSecondary" sx={{ fontSize: 14.5 }}>{words}</Typography>
              {filled && <Typography sx={{ px: 2, py: 1, border: 1, borderColor: "divider", borderRadius: 1, fontWeight: 500 }}>{filled === nextDemoPhone ? phone : filled}</Typography>}
            </Stack>
          </AnimatePresence>
        </Box>
        <MobileStepper variant="dots" position="static" steps={STEPS.length} activeStep={at} sx={{ justifyContent: "center", bgcolor: "transparent", border: 0, pb: 0 }} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {!last && (
          <Button color="inherit" onClick={at ? () => setAt([at - 1, -1]) : onClose}>
            {at ? "Back" : "Cancel"}
          </Button>
        )}
        <Button variant="contained" onClick={next}>
          {last ? "Open Channels" : "Next"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
