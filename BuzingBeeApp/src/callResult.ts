// How a captured call is described in the app: what happened (detected by the
// server from the phone's call log) in its colour, plus direction and length.
import { colors } from "./theme";
import type { CallRow } from "./types";

export const fmtDuration = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

export function callSummary(c: Pick<CallRow, "direction" | "durationSec" | "result">) {
  const way = c.direction === "outbound" ? "outgoing" : "incoming";
  switch (c.result) {
    case "not-answered":
      return { label: "Not answered", detail: "outgoing call", color: colors.brandDark };
    case "missed":
      return { label: "Missed", detail: "incoming call", color: colors.danger };
    case "rejected":
      return { label: "Declined", detail: "you rejected the incoming call", color: colors.danger };
    case "blocked":
      return { label: "Blocked", detail: "incoming call", color: colors.textFaint };
    default:
      return { label: "Connected", detail: `${way}, ${fmtDuration(c.durationSec)}`, color: colors.success };
  }
}
