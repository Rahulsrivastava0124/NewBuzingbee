import { useState } from "react";

// For a drawer its owner puts on the page only while it is open: `close` slides it out first,
// and the owner hears of it once it is gone
export function useSlideOut(onClose) {
  const [open, setOpen] = useState(true);
  return { open, close: () => setOpen(false), slide: { onExited: onClose } };
}
