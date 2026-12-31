import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import { X } from "lucide-react";

// busy: a save is in flight, so the dialog can't be closed (its result would land
// on whatever form is open next)
export function Modal({ title, onClose, children, wide, busy }) {
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth={wide === true ? "md" : wide || "sm"} scroll="paper">
      <DialogTitle sx={{ pr: 6 }}>
        {title}
        <IconButton
          aria-label="Close"
          onClick={onClose}
          disabled={busy}
          sx={{ position: "absolute", right: 12, top: 12 }}
        >
          <X />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>{children}</DialogContent>
    </Dialog>
  );
}
