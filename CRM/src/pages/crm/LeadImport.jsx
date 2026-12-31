import { useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { FileUp } from "lucide-react";
import { leadAPI } from "../../services/api";
import { parseCsv } from "../../services/csv";
import { Modal } from "../../components/Modal";
import { downloadTemplate } from "./leadCsv";
import { useLeadOptions } from "./useLeadOptions";

const MAX_ROWS = 1000;

export default function ImportLeadsDialog({ onClose, onImported }) {
  const options = useLeadOptions();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null); // { name, headers, rows }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const choose = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = ""; // picking the same file again still fires
    setError("");
    setResult(null);
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) {
      setFile(null);
      setError("Choose a .csv file. In Excel or Google Sheets: File → Save as / Download → CSV.");
      return;
    }
    const parsed = parseCsv(await f.text());
    if (!parsed.rows.length) setError("No rows found under the header row.");
    else if (parsed.rows.length > MAX_ROWS) setError(`The file has ${parsed.rows.length} rows; import at most ${MAX_ROWS} at a time.`);
    setFile({ name: f.name, ...parsed });
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await leadAPI.import(file.rows);
      setResult(res);
      if (res.created) onImported();
    } catch (err) {
      setError(err.message || "Import failed");
    } finally {
      setBusy(false);
    }
  };

  const canImport = file && file.rows.length && file.rows.length <= MAX_ROWS && !result;
  const problems = result ? [...result.failed, ...result.skipped].sort((a, b) => a.row - b.row) : [];

  return (
    <Modal title="Import leads" busy={busy} onClose={onClose}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Upload a CSV with a header row. Only <b>Business name</b> (or Company) is required. Columns such as Contact
        person, Phone, Email, Source, Industry, Services, Owner, Temperature, Stage, Budget and Next follow-up fill those
        fields; <b>any other column is saved as a note</b> on the lead. Leads whose phone or email is already in the CRM
        are skipped. You become the owner unless an Owner column names someone.{" "}
        <Link component="button" type="button" onClick={() => downloadTemplate(options)} sx={{ verticalAlign: "baseline" }}>
          Download a template
        </Link>
        .
      </Typography>

      <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={choose} />
      <Button variant="outlined" startIcon={<FileUp size={16} />} onClick={() => fileRef.current?.click()} disabled={busy}>
        {file ? "Choose another file" : "Choose CSV file"}
      </Button>

      {file && !error && !result && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2">
            <b>{file.name}</b>: {file.rows.length} {file.rows.length === 1 ? "lead" : "leads"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Columns: {file.headers.join(", ")}
          </Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {result && (
        <Box sx={{ mt: 2 }}>
          <Alert severity={result.created ? "success" : "warning"}>
            Imported {result.created} {result.created === 1 ? "lead" : "leads"}
            {result.skipped.length ? `, skipped ${result.skipped.length} already in the CRM` : ""}
            {result.failed.length ? `, ${result.failed.length} could not be imported` : ""}.
          </Alert>
          {problems.length > 0 && (
            <Box component="ul" sx={{ mt: 1.5, pl: 2.5, maxHeight: 220, overflow: "auto", typography: "body2" }}>
              {problems.map((p) => (
                <li key={p.row}>
                  Row {p.row}: {p.message}
                </li>
              ))}
            </Box>
          )}
        </Box>
      )}

      <DialogActions sx={{ px: 0, pt: 3, pb: 0 }}>
        <Button color="inherit" onClick={onClose} disabled={busy}>
          {result ? "Close" : "Cancel"}
        </Button>
        {!result && (
          <Button variant="contained" onClick={submit} disabled={!canImport || busy}>
            {busy ? "Importing..." : file?.rows.length ? `Import ${file.rows.length}` : "Import"}
          </Button>
        )}
      </DialogActions>
    </Modal>
  );
}
