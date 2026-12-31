import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// "94%" with a green bar; a dash before anything went out
export default function Rate({ value }) {
  if (value === null) return "—";
  return (
    <Stack direction="row" sx={{ alignItems: "center", justifyContent: { xs: "flex-end", sm: "flex-start" }, gap: 1.25, minWidth: 130 }}>
      <Typography component="span" sx={{ width: 40, fontSize: 14, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{`${value}%`}</Typography>
      <LinearProgress variant="determinate" color="success" value={value} aria-label="Delivery rate" sx={{ flex: 1, maxWidth: 90, height: 6, borderRadius: 999, bgcolor: "action.selected" }} />
    </Stack>
  );
}
