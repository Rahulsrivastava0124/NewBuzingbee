import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { demoJoined } from "../pages/whatsapp/demoWhatsapp";

// What is said on each page, by its name in the menu, in this order
const SAYS = {
  Dashboard: "The day at a glance: new leads, follow-ups, calls and deals won. Below are the graphs, for 7 days, 30 days or 12 weeks.",
  Leads: "Every enquiry in one place. Press one to see its calls and notes, and move it from New to Won with the arrows.",
  Reports: "Numbers by month, day, telecaller or source, ready to download.",
  Channels: "Your own WhatsApp numbers, and how each is doing. Press Connect to see how one joins.",
  Messages: "Customers' replies come here, and the whole team answers from one number.",
  Templates: "Messages Meta has approved, for writing to a customer first. Make your own, or start from the library.",
  Campaigns: "One offer to many leads at once, and who read it and who replied. Press the campaign to see its report.",
  Automation: "A new lead gets your WhatsApp message by itself, the moment it comes in.",
  "Meta leads": "Leads from your Facebook and Instagram ads come straight in, with nothing to download.",
  Telecallers: "Your calling team: calls made, deals won, and the month's salary and incentive.",
  Phones: "The phones your team calls from. Calls made on them are added to the lead by themselves.",
  Forms: "A form for your website or a link to share. Whoever fills it in becomes a lead.",
};
// these show nothing of their own until a number is connected
const AFTER_NUMBER = ["Templates", "Automation"];

// The demo's guided tour: a card that stays while the pages change under it. items: the menu's rows, so it
// only goes where this person may
export default function Tour({ items, onGo, onEnd }) {
  const [at, setAt] = useState(0);
  const stops = Object.keys(SAYS).flatMap((label) => items.filter((i) => i.label === label && (demoJoined() || !AFTER_NUMBER.includes(label))));
  const stop = stops[at - 1];
  const last = at > stops.length;
  const go = (to) => {
    setAt(to);
    if (stops[to - 1]) onGo(stops[to - 1].to);
  };
  useEffect(() => {
    const leave = (e) => e.key === "Escape" && !document.querySelector("[role=dialog], [role=menu]") && onEnd();
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [onEnd]);
  return (
    <Paper
      component={motion.section}
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40 }}
      transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
      aria-label="Tour of the CRM"
      // under a dialog, over the page
      sx={{ position: "fixed", zIndex: 1200, right: { xs: 10, sm: 20 }, bottom: { xs: 10, sm: 20 }, width: { xs: "calc(100% - 20px)", sm: 360 }, p: 2.5, border: 1, borderColor: "divider", boxShadow: "0 12px 40px rgba(0,0,0,.18)" }}
    >
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mt: -1, mr: -1 }}>
        <Typography color="textSecondary" sx={{ fontSize: 13 }}>{stop ? `${at} of ${stops.length}` : "Tour"}</Typography>
        <IconButton size="small" onClick={onEnd} aria-label="Close the tour">
          <X size={18} />
        </IconButton>
      </Stack>
      <div aria-live="polite">
        <motion.div key={at} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
          <Typography sx={{ fontSize: 17, fontWeight: 500 }}>{stop ? stop.label : last ? "That is the CRM" : "Welcome to the CRM"}</Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 14.5 }}>
            {stop ? SAYS[stop.label] : last ? "Look around as you like. The tour is in the menu under your name when you want it again." : "See what each page does, in about two minutes."}
          </Typography>
        </motion.div>
      </div>
      <Stack direction="row" sx={{ justifyContent: "flex-end", gap: 1, mt: 2 }}>
        {!last && (
          <Button color="inherit" onClick={at ? () => go(at - 1) : onEnd}>
            {at ? "Back" : "Not now"}
          </Button>
        )}
        <Button variant="contained" onClick={last ? onEnd : () => go(at + 1)}>
          {last ? "Done" : at ? "Next" : "Start"}
        </Button>
      </Stack>
    </Paper>
  );
}
