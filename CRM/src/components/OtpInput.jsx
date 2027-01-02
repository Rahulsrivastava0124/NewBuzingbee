import { useEffect, useLayoutEffect, useRef } from "react";
import Box from "@mui/material/Box";

// One box per digit. Typing moves to the next box, Backspace to the previous one,
// arrows move between boxes, and pasting (or the phone's SMS autofill) fills them all.
export default function OtpInput({ value, onChange, length = 6, disabled, autoFocus, onComplete }) {
  const boxes = useRef([]);
  // Fast typing can fire the next key before React re-renders, so edits start from
  // the latest code we sent up, not from this render's (possibly stale) value
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = value;
  }, [value]);
  // after a wrong code the boxes are cleared: put the cursor back in the first one
  useEffect(() => {
    if (!disabled && !value) boxes.current[0]?.focus();
  }, [disabled, value]);
  // an emptied box in the middle is kept as a space, so later digits keep their place
  const split = (code) => Array.from({ length }, (_, i) => (code[i] || "").trim());
  const digits = split(value);
  const join = (list) => list.map((d) => d || " ").join("").trimEnd();
  const send = (code) => {
    latest.current = code;
    onChange(code);
  };
  const focus = (i) => boxes.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const setFrom = (start, text) => {
    const clean = text.replace(/\D/g, "");
    if (!clean) return;
    const next = split(latest.current);
    clean
      .slice(0, length - start)
      .split("")
      .forEach((d, k) => (next[start + k] = d));
    const code = join(next);
    send(code);
    focus(start + clean.length);
    if (next.every(Boolean)) onComplete?.(code);
  };

  const onKeyDown = (i) => (e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = split(latest.current);
      // clear this box, or step back and clear the one before when it's already empty
      const at = next[i] ? i : i - 1;
      if (at < 0) return;
      next[at] = "";
      send(join(next));
      focus(at);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    }
  };

  return (
    <Box role="group" aria-label="One-time code" sx={{ display: "flex", gap: { xs: 1, sm: 1.25 }, justifyContent: "center" }}>
      {digits.map((d, i) => (
        <Box
          key={i}
          component="input"
          ref={(el) => (boxes.current[i] = el)}
          value={d}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={i === 0 ? length : 1}
          aria-label={`Digit ${i + 1} of ${length}`}
          onFocus={(e) => e.target.select()}
          onKeyDown={onKeyDown(i)}
          onPaste={(e) => {
            e.preventDefault();
            setFrom(i, e.clipboardData.getData("text"));
          }}
          // the first box takes a whole code too, for SMS / password-manager autofill
          onChange={(e) => setFrom(i, e.target.value)}
          sx={{
            flex: "1 1 0", // the row is as wide as the form
            minWidth: 0,
            height: { xs: 52, sm: 60 },
            p: 0,
            textAlign: "center",
            fontSize: 24,
            fontWeight: 500,
            fontFamily: "inherit",
            fontVariantNumeric: "tabular-nums",
            color: "text.primary",
            bgcolor: d ? "var(--amber-soft)" : "background.paper",
            border: "1.5px solid",
            borderColor: d ? "primary.main" : "grey.400",
            borderRadius: 1,
            outline: "none",
            caretColor: "transparent",
            transition: "border-color .15s, box-shadow .15s, background-color .15s",
            "&:hover:not(:disabled)": { borderColor: "primary.light" },
            "&:focus": { borderColor: "primary.main", boxShadow: "0 0 0 3px rgba(245,166,35,0.25)" },
            "&:disabled": { opacity: 0.6 },
          }}
        />
      ))}
    </Box>
  );
}
