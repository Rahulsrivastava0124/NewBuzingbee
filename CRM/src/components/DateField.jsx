import dayjs from "dayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import Box from "@mui/material/Box";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Hint } from "./TextField";

const DATE = "YYYY-MM-DD";
const DATE_TIME = "YYYY-MM-DDTHH:mm";

const ICONS = {
  openPickerIcon: () => <CalendarDays size={18} />,
  switchViewIcon: () => <ChevronDown size={18} />,
  leftArrowIcon: () => <ChevronLeft size={20} />,
  rightArrowIcon: () => <ChevronRight size={20} />,
};

/**
 * Calendar date (or date + time with `time`) field for the whole panel.
 * Drop-in for <TextField type="date"> / "datetime-local": the value is the same
 * string ("2026-12-02" or "2026-12-02T14:30", "" when empty) and onChange gets
 * { target: { value } }, so existing handlers like set("dueDate") keep working.
 * helperText: a hint behind a red i. `error`: what is wrong, in words.
 * `wrong` in that target: half typed or no real date. `labelledBy`: the id of a label outside it.
 */
export default function DateField({
  name,
  label,
  value,
  onChange,
  time = false,
  required,
  helperText,
  error,
  disabled,
  disablePast,
  minDate,
  sx,
  size = "small",
  labelledBy,
  onOpen,
  onClose,
}) {
  const fmt = time ? DATE_TIME : DATE;
  const Picker = time ? DateTimePicker : DatePicker;
  const parsed = value ? dayjs(value) : null;

  const hint = !error && helperText?.trim();
  const field = (
    <Picker
      label={label}
      value={parsed?.isValid() ? parsed : null}
      onChange={(d, ctx) => onChange?.({ target: { name, value: d?.isValid() ? d.format(fmt) : "", wrong: Boolean(ctx?.validationError) } })}
      onOpen={onOpen}
      onClose={onClose}
      format={time ? "DD MMM YYYY, hh:mm A" : "DD MMM YYYY"}
      disabled={disabled}
      disablePast={disablePast}
      minDate={minDate ? dayjs(minDate) : undefined}
      {...(time ? { ampm: true } : {})}
      slots={ICONS}
      sx={hint ? undefined : sx}
      slotProps={{
        textField: { name, required, fullWidth: true, size, ...(error && { error: true, helperText: error }), ...(labelledBy && { "aria-labelledby": labelledBy }) },
        actionBar: { actions: time ? ["clear", "today", "accept"] : ["clear", "today"] },
        // honey for the chosen day, a ring for today
        day: { sx: { fontWeight: 500, "&.MuiPickersDay-today:not(.Mui-selected)": { borderColor: "primary.main" } } },
      }}
    />
  );
  if (!hint) return field;
  return (
    <Box sx={[{ position: "relative" }, sx]}>
      {field}
      <Hint sx={{ position: "absolute", top: 7, right: 42 }}>{hint}</Hint>
    </Box>
  );
}
