import { Children } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { motion } from "motion/react";
import CountUp from "./reactbits/CountUp";
import SpotlightCard from "./reactbits/SpotlightCard";

const card = { hidden: { opacity: 0, y: 14 }, shown: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } } };
const flat = { padding: 0, height: "100%", borderRadius: "12px", "--spotlight-card-shadow": "none", "--spotlight-card-border": "var(--mui-palette-divider)", "--spotlight-card-surface": "var(--mui-palette-background-paper)" };

// Number cards in a row, more than five in two; two and two on a phone, an odd last one as wide as both
export const StatRow = ({ children, sx }) => {
  const n = Children.count(children);
  return (
    <Box component={motion.div} initial="hidden" animate="shown" transition={{ staggerChildren: 0.06 }} sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: `repeat(${n > 5 ? Math.ceil(n / 2) : n}, minmax(0, 1fr))` }, "& > :last-child:nth-of-type(odd)": { gridColumn: { xs: "span 2", lg: "auto" } }, ...sx }}>
      {children}
    </Box>
  );
};

// A number that counts up, and a soft light follows the mouse. tone: its icon's colour (theme.js: "green");
// share: how much of the whole it is, 0 to 100, as a thin line under it
export function Stat({ label, value, note, onClick, icon, tone, share }) {
  return (
    <motion.div variants={card}>
      <SpotlightCard theme="light" spotlightColor="#f5a623" intensity={0.35} spotlightSize={140} borderGlow={1} proximity={0} style={flat}>
        <ButtonBase
          component={onClick ? "button" : "div"}
          onClick={onClick}
          disabled={!onClick}
          sx={{ display: "block", width: "100%", height: "100%", textAlign: "left", p: 2, borderRadius: 1.5 }}
        >
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
            <Typography color="text.secondary" sx={{ fontSize: 14 }}>
              {label}
            </Typography>
            {icon && <Box aria-hidden sx={{ width: 32, height: 32, display: "grid", placeItems: "center", borderRadius: 1, color: `var(--${tone})`, bgcolor: `var(--${tone}-bg)`, "& svg": { width: 17, height: 17 } }}>{icon}</Box>}
          </Stack>
          <Typography sx={{ fontSize: 28, fontWeight: 500, lineHeight: 1.3 }}><CountUp to={value} separator="," duration={0.9} /></Typography>
          <Typography color="text.secondary" noWrap sx={{ fontSize: 13, minHeight: 20 }}>
            {note}
          </Typography>
          {share !== undefined && (
            <Box aria-hidden sx={{ mt: 1, height: 4, borderRadius: 999, bgcolor: "var(--subtle)", overflow: "hidden" }}>
              <Box sx={{ height: "100%", width: `${share}%`, borderRadius: 999, bgcolor: `var(--${tone})` }} />
            </Box>
          )}
        </ButtonBase>
      </SpotlightCard>
    </motion.div>
  );
}
