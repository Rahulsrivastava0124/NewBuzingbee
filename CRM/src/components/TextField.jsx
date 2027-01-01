import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
// eslint-disable-next-line no-restricted-imports -- the one place it is wrapped
import MuiTextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { Info } from "lucide-react";

const isBlank = (text) => !text || (typeof text === "string" && !text.trim());

// A red i that says more when pointed at, tapped or reached with Tab
export function Hint({ children, sx }) {
  return (
    <Tooltip title={children} placement="top" enterTouchDelay={0} leaveTouchDelay={6000} slotProps={{ tooltip: { sx: { fontSize: 13, lineHeight: 1.45, "& a": { color: "inherit", textDecorationColor: "currentcolor" } } } }}>
      <IconButton size="small" color="error" aria-label={typeof children === "string" ? children : "More about this"} sx={{ width: 26, height: 26, p: 0, "&, &:hover": { bgcolor: "transparent" }, ...sx }}>
        <Info size={17} />
      </IconButton>
    </Tooltip>
  );
}

// MUI's field, for the whole CRM: its helperText is a hint behind a red i inside the box. Only what is
// wrong (error) is written under it
export default function TextField({ helperText, slotProps, ...props }) {
  const hint = !props.error && !isBlank(helperText) && helperText;
  const own = slotProps?.input?.endAdornment;
  return (
    <MuiTextField
      {...props}
      helperText={hint || isBlank(helperText) ? undefined : helperText}
      slotProps={
        hint
          ? {
              ...slotProps,
              input: {
                ...slotProps?.input,
                endAdornment: (
                  <>
                    {own}
                    {/* beside the arrow of a select, on the first line of a long box */}
                    <InputAdornment position="end" sx={{ ml: own ? 0.5 : 0, mr: props.select ? 2 : -0.75, ...(props.multiline && { alignSelf: "flex-start" }) }}>
                      <Hint>{hint}</Hint>
                    </InputAdornment>
                  </>
                ),
              },
            }
          : slotProps
      }
    />
  );
}
