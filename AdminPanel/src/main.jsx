import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/600.css";
import "@fontsource/roboto/700.css";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { LucideProvider } from "lucide-react";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import "dayjs/locale/en-gb"; // day before month, weeks start on Monday
import theme from "./theme";
import { FeedbackProvider } from "./components/Feedback";
import ErrorBoundary from "./components/ErrorBoundary";
import App from "./App.jsx";
import { crmUrl } from "./pages/companies/plan";

// crm. used to be this panel's own leads; it is the CRM app now, and
// admin.crm. opens the same app while crm. still points at this panel
if (window.location.hostname.startsWith("crm.")) window.location.replace(crmUrl("https://admin.crm.buzingbee.com"));
else createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
        <LucideProvider size={20} strokeWidth={1.75}>
          <ErrorBoundary>
            <FeedbackProvider>
              <App />
            </FeedbackProvider>
          </ErrorBoundary>
        </LucideProvider>
      </LocalizationProvider>
    </ThemeProvider>
  </StrictMode>,
);
