import dayjs from "dayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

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
 */
export default function DateField({
  name,
  label,
  value,
  onChange,
  time = false,
  required,
  helperText,
  disabled,
  disablePast,
  minDate,
  sx,
  size = "small", // as tall as every other field
}) {
  const fmt = time ? DATE_TIME : DATE;
  const Picker = time ? DateTimePicker : DatePicker;
  const parsed = value ? dayjs(value) : null;

  return (
    <Picker
      label={label}
      value={parsed?.isValid() ? parsed : null}
      onChange={(d) => onChange?.({ target: { name, value: d?.isValid() ? d.format(fmt) : "" } })}
      format={time ? "DD MMM YYYY, hh:mm A" : "DD MMM YYYY"}
      disabled={disabled}
      disablePast={disablePast}
      minDate={minDate ? dayjs(minDate) : undefined}
      {...(time ? { ampm: true } : {})}
      slots={ICONS}
      sx={{ "& .MuiPickersOutlinedInput-root": { bgcolor: "#fff", borderRadius: 1 }, "& .MuiPickersOutlinedInput-notchedOutline": { borderColor: "#e5e2ee" }, ...sx }}
      slotProps={{
        textField: { name, required, helperText, fullWidth: true, size },
        actionBar: { actions: time ? ["clear", "today", "accept"] : ["clear", "today"] },
        // honey for the chosen day, a ring for today
        day: { sx: { fontWeight: 500, "&.MuiPickersDay-today:not(.Mui-selected)": { borderColor: "primary.main" } } },
      }}
    />
  );
}
