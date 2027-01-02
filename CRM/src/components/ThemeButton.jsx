import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import { useColorScheme } from "@mui/material/styles";
import { Moon, Sun } from "lucide-react";

// Light or dark, kept in this browser (the colours: theme.js)
export default function ThemeButton() {
  const { mode, setMode } = useColorScheme();
  const dark = mode === "dark";
  const text = dark ? "Light mode" : "Dark mode";
  return (
    <Tooltip title={text}>
      <IconButton aria-label={text} onClick={() => setMode(dark ? "light" : "dark")}>
        {dark ? <Sun size={20} /> : <Moon size={20} />}
      </IconButton>
    </Tooltip>
  );
}
