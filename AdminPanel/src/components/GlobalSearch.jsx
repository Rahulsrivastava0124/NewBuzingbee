import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Search } from "lucide-react";
import { blogAPI, financeAPI, leadAPI } from "../services/api";

const FIND = {
  leads: async (search) =>
    (await leadAPI.getAll({ search })).leads.slice(0, 5).map((l) => ({ group: "Leads", label: l.businessName, note: [l.leadId, l.phone].filter(Boolean).join(", "), to: `/dashboard/crm/leads/${l._id}` })),
  clients: async (search) =>
    (await financeAPI.clients.getAll({ search })).clients.slice(0, 5).map((c) => ({ group: "Clients", label: c.name, note: c.company || c.phone || "", to: `/dashboard/finance/clients/${c._id}` })),
  blogs: async (search) =>
    (await blogAPI.getAll({ search })).slice(0, 5).map((b) => ({ group: "Blogs", label: b.title, note: "", to: `/dashboard/blog/${b._id}` })),
};

// One search for the panel. pages: the menu as { label, to }; within: what this person may
// open, of leads, clients and blogs
export default function GlobalSearch({ pages, within, autoFocus, onDone }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [found, setFound] = useState({ q: "", rows: [] });
  const q = text.trim();
  const kinds = within.join();

  useEffect(() => {
    if (q.length < 2) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      const lists = await Promise.allSettled(kinds.split(",").filter(Boolean).map((k) => FIND[k](q)));
      if (live) setFound({ q, rows: lists.flatMap((l) => l.value || []) });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, kinds]);

  const options =
    q.length < 2
      ? []
      : [...pages.filter((p) => p.label.toLowerCase().includes(q.toLowerCase())).map((p) => ({ group: "Pages", note: "", ...p })), ...(found.q === q ? found.rows : [])];

  return (
    <Autocomplete
      fullWidth
      open={q.length >= 2}
      value={null}
      inputValue={text}
      onInputChange={(_, value, reason) => reason !== "reset" && setText(value)}
      onChange={(_, option) => {
        if (!option) return;
        setText("");
        navigate(option.to);
        onDone?.();
      }}
      onClose={(_, reason) => reason !== "selectOption" && setText("")}
      options={options}
      loading={found.q !== q}
      loadingText="Searching..."
      noOptionsText="Nothing found"
      filterOptions={(all) => all}
      groupBy={(o) => o.group}
      getOptionKey={(o) => o.to}
      isOptionEqualToValue={(a, b) => a.to === b.to}
      autoHighlight
      forcePopupIcon={false}
      slotProps={{ listbox: { sx: { maxHeight: "70vh" } } }}
      renderOption={({ key, ...props }, o) => (
        <Box component="li" key={key} {...props}>
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 14.5 }}>
              {o.label}
            </Typography>
            {o.note && (
              <Typography noWrap color="textSecondary" sx={{ fontSize: 12.5 }}>
                {o.note}
              </Typography>
            )}
          </Box>
        </Box>
      )}
      renderInput={({ slotProps, ...params }) => (
        <TextField
          {...params}
          autoFocus={autoFocus}
          placeholder={`Search ${within.join(", ") || "pages"}...`}
          slotProps={{
            ...slotProps,
            htmlInput: { ...slotProps?.htmlInput, "aria-label": "Search the panel" },
            input: {
              ...slotProps?.input,
              sx: { bgcolor: "#f6f5fa", height: 42 },
              startAdornment: (
                <InputAdornment position="start" sx={{ pl: 0.5, color: "text.primary" }}>
                  <Search size={18} />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  );
}
