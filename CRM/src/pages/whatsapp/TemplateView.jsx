import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CircleCheck, CirclePause, CircleX, Clock, Copy, Pencil, Send, X } from "lucide-react";
import { IconTile } from "../../components/common";
import { useFeedback } from "../../components/Feedback";
import { prettyPhone } from "../crm/labels";
import { PhoneBubble } from "./Bubble";
import { BUTTON, VALID, validFor } from "./templateKinds";
import { BUTTON_SAYS, CATEGORY, fill, KIND, LANGUAGE, QUALITY, reasonText, templateStatus, TOP } from "./words";

// Names and values under each other: [["Name", "offer"]]; what is not a pair is left out
export function Facts({ rows }) {
  return (
    <Box component="dl" sx={{ display: "grid", gridTemplateColumns: "minmax(90px, auto) minmax(0, 1fr)", columnGap: 3, rowGap: 1.5, m: 0, fontSize: 14.5 }}>
      {rows.filter(Boolean).map(([label, value], i) => (
        <Box key={i} sx={{ display: "contents" }}>
          <Box component="dt" sx={{ color: "text.secondary", overflowWrap: "anywhere" }}>{label}</Box>
          <Box component="dd" sx={{ m: 0, overflowWrap: "anywhere" }}>{value}</Box>
        </Box>
      ))}
    </Box>
  );
}

// What the status means for them: [icon, heading, what comes next]
const NEWS = {
  APPROVED: [CircleCheck, "Ready to send"],
  PENDING: [Clock, "Meta is checking it", "Most are done within a day. You can send or change it after that."],
  IN_APPEAL: [Clock, "Meta is looking at it again", "You can send or change it after that."],
  PAUSED: [CirclePause, "Paused by Meta", "Customers did not like it, so it can't be sent for now."],
  REJECTED: [CircleX, "Meta did not approve it", "Change it and send it again."],
  DISABLED: [CircleX, "Stopped by Meta", "It can't be sent any more."],
};

const box = { borderRadius: 1.5, border: "1px solid", borderColor: "divider" };
// A heading and its lines in one card: [[what, value]]
function Lines({ title, rows }) {
  return (
    <Box component="section">
      <Typography component="h3" sx={{ mb: 1, fontSize: 15, fontWeight: 500 }}>{title}</Typography>
      <Box sx={{ ...box, "& > * + *": { borderTop: "1px solid", borderColor: "divider" } }}>
        {rows.map(([what, value], i) => (
          <Stack key={i} direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, px: 2, py: 1.25, fontSize: 14.5 }}>
            <Stack direction="row" sx={{ flexShrink: 0, maxWidth: "60%", alignItems: "center", gap: 1, color: "text.secondary", overflowWrap: "anywhere" }}>{what}</Stack>
            <Box sx={{ minWidth: 0, textAlign: "right", overflowWrap: "anywhere" }}>{value}</Box>
          </Stack>
        ))}
      </Box>
    </Box>
  );
}

// One template: how it is doing at Meta, and as the customer sees it, with the examples in its blanks.
// number: one it goes from. many: the client has more than one, so say whose it is. onEdit, onCopy, onSend: only what they may do
export default function TemplateView({ template: t, number, many, onEdit, onCopy, onSend, onClose }) {
  const { notify } = useFeedback();
  const status = templateStatus(t.status);
  const [Icon, heading, next] = NEWS[t.status] || [Clock, status.label];
  const waits = t.status === "PENDING" || t.status === "IN_APPEAL"; // why it can't be changed is said already
  const about = [t.reason && `${reasonText(t.reason)}.`, next, t.status === "APPROVED" && t.cannotSend, !waits && onEdit && t.cannotEdit && `${t.cannotEdit}.`].filter(Boolean).join(" ");
  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(t.id);
      notify("WID copied", "success");
    } catch {
      notify("Copy failed; select the WID and copy it", "error");
    }
  };
  const details = [
    [
      "WID",
      <Stack key="id" direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
        {t.id}
        <Tooltip title="Copy">
          <IconButton size="small" aria-label="Copy the WID" onClick={copyId} sx={{ my: -0.75, mr: -0.75 }}>
            <Copy size={15} />
          </IconButton>
        </Tooltip>
      </Stack>,
    ],
    many && ["Number", t.phones.map(prettyPhone).join(", ")],
    ["Quality", QUALITY[t.quality] || "Not rated yet"],
    !t.kind && ["On top", t.media ? TOP[t.media.type] : t.header ? "Heading" : "Nothing"],
    t.cards.length > 0 && ["Cards", t.cards.length],
    t.validity > 0 && VALID[t.category] && ["Deliver within", validFor(t.category, t.validity)],
  ].filter(Boolean);
  return (
    <Dialog open onClose={onClose} maxWidth="md">
      <DialogTitle component="div" sx={{ pr: 7, pb: 2 }}>
        <Typography component="h2" sx={{ fontSize: 18, fontWeight: 500, overflowWrap: "anywhere" }}>{t.name}</Typography>
        <Stack direction="row" sx={{ mt: 1, flexWrap: "wrap", gap: 0.75 }}>
          <Chip size="small" {...status} />
          {[CATEGORY[t.category] || t.category, KIND[t.kind], LANGUAGE[t.language] || t.language].filter(Boolean).map((label) => (
            <Chip key={label} size="small" label={label} />
          ))}
        </Stack>
        <IconButton aria-label="Close" onClick={onClose} sx={{ position: "absolute", right: 12, top: 12 }}>
          <X />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 304px" }, gap: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" sx={{ ...box, alignItems: "center", gap: 1.5, p: 2 }}>
              <IconTile color={status.color === "default" ? "primary" : status.color} size={40}>
                <Icon size={20} />
              </IconTile>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 500 }}>{heading}</Typography>
                {about && <Typography color="textSecondary" sx={{ fontSize: 14 }}>{about}</Typography>}
              </Box>
            </Stack>
            <Lines title="Details" rows={details} />
            {t.bodyVars.length > 0 && t.kind !== "CODE" && <Lines title="Blanks" rows={t.bodyVars.map((v, i) => [`{{${v}}}`, t.examples[i] || "No example"])} />}
            {t.buttons.length > 0 && (
              <Lines
                title="Buttons"
                rows={t.buttons.map((b) => {
                  const Of = BUTTON[b.type]?.icon;
                  return [
                    <>
                      {Of && <Of size={16} style={{ flexShrink: 0 }} />}
                      <Box component="span" sx={{ color: "text.primary" }}>{b.text || BUTTON_SAYS[b.type]}</Box>
                    </>,
                    (t.kind !== "CODE" && (b.url || b.phone || b.code)) || BUTTON[b.type]?.hint.split(". ")[0] || "",
                  ];
                })}
              />
            )}
          </Stack>
          <Box sx={{ alignSelf: "stretch", p: { md: 3.5 }, borderRadius: 1.5, bgcolor: { md: "var(--soft)" } }}>
            <PhoneBubble
              from={number}
              taken={290}
              media={t.media}
              header={t.header}
              body={fill(t.body, Object.fromEntries(t.bodyVars.map((v, i) => [v, t.examples[i]])))}
              footer={t.footer}
              buttons={t.buttons}
              cards={t.cards}
            />
          </Box>
        </Box>
      </DialogContent>
      {(onCopy || onEdit || onSend) && (
        <DialogActions sx={{ px: 3, pt: 2, pb: 2, borderTop: "1px solid", borderColor: "divider", "& .MuiButton-startIcon": { display: { xs: "none", sm: "inherit" } } }}>
          {onCopy && (
            <Button variant="outlined" startIcon={<Copy />} onClick={onCopy}>
              Make a copy
            </Button>
          )}
          {onEdit && (
            <Button variant={onSend ? "outlined" : "contained"} startIcon={<Pencil />} disabled={Boolean(t.cannotEdit)} onClick={onEdit}>
              Edit
            </Button>
          )}
          {onSend && (
            <Button variant="contained" startIcon={<Send />} onClick={onSend}>
              Send
            </Button>
          )}
        </DialogActions>
      )}
    </Dialog>
  );
}
