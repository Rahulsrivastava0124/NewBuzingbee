import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ExternalLink, Globe, ImagePlus, Mail, MapPin, Store, Tag } from "lucide-react";
import { FaInstagram } from "react-icons/fa6";
import TextField, { Hint } from "../../components/TextField";
import { FacebookIcon, LoadingState } from "../../components/common";
import { FormDialog } from "../../components/parts";
import { crmAPI } from "../../services/api";
import { prettyPhone } from "../crm/labels";
import { VERTICAL } from "./words";

const SOCIAL = [
  ["Connect a Page", <FacebookIcon />],
  ["Connect Instagram", <FaInstagram />],
];
const SIDE = 640; // Meta's own advice for the photo
// Any picture, as the square JPG WhatsApp shows: the middle of it
const square = async (file) => {
  const image = await createImageBitmap(file);
  const from = Math.min(image.width, image.height);
  const canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
  const pen = canvas.getContext("2d");
  pen.fillStyle = "#fff"; // a clear background would turn black
  pen.fillRect(0, 0, SIDE, SIDE);
  pen.drawImage(image, (image.width - from) / 2, (image.height - from) / 2, from, from, 0, 0, SIDE, SIDE);
  return new Promise((done, no) => canvas.toBlob((blob) => (blob ? done(blob) : no(new Error("no picture"))), "image/jpeg", 0.92));
};

// As the customer sees it on their phone
function Preview({ number, form, photo }) {
  const lines = [
    [<Store size={16} />, form.description],
    [<Tag size={16} />, VERTICAL[form.vertical]],
    [<MapPin size={16} />, form.address],
    [<Mail size={16} />, form.email],
    [<Globe size={16} />, form.website],
    [<Globe size={16} />, form.website2],
  ].filter(([, text]) => text);
  return (
    <Box sx={{ alignSelf: "start", p: 1.5, borderRadius: 1.5, bgcolor: "var(--chat)" }}>
      <Stack sx={{ alignItems: "center", textAlign: "center", p: 2, borderRadius: 1, bgcolor: "background.paper" }}>
        <Avatar src={photo || undefined} alt="" sx={{ width: 96, height: 96, bgcolor: "var(--blank)", color: "text.secondary" }}>
          <Store size={36} />
        </Avatar>
        <Typography sx={{ mt: 1.5, fontSize: 18, fontWeight: 500, overflowWrap: "anywhere" }}>{number.name || prettyPhone(number.phone)}</Typography>
        <Typography color="textSecondary" sx={{ fontSize: 14 }}>{number.phone}</Typography>
        {form.about && <Typography sx={{ mt: 1, fontSize: 14, overflowWrap: "anywhere" }}>{form.about}</Typography>}
      </Stack>
      {lines.length > 0 && (
        <Stack spacing={1.25} sx={{ mt: 1, p: 2, borderRadius: 1, bgcolor: "background.paper" }}>
          {lines.map(([icon, text], i) => (
            <Stack key={i} direction="row" sx={{ gap: 1.25, color: "text.secondary", "& svg": { mt: 0.25, flexShrink: 0 } }}>
              {icon}
              <Typography color="textPrimary" sx={{ fontSize: 14, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}</Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Box>
  );
}

// What customers see when they open this number on WhatsApp. It is kept at Meta, not here
export default function ProfileDialog({ number, onClose, onDone }) {
  const [form, setForm] = useState(null);
  const [verticals, setVerticals] = useState([]);
  const [photo, setPhoto] = useState(null); // { blob, url } of a new one
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  useEffect(() => {
    crmAPI.whatsappProfile(number.id).then((r) => (setForm(r.profile), setVerticals(r.verticals)), (e) => setError(e.message));
  }, [number.id]);
  const bind = (key, most) => ({
    value: form[key],
    onChange: (e) => (setForm({ ...form, [key]: e.target.value }), setFields({})),
    error: Boolean(fields[key]),
    helperText: fields[key],
    slotProps: most && { htmlInput: { maxLength: most } },
  });
  const choose = async (e) => {
    const [file] = e.target.files;
    e.target.value = ""; // the same one can be chosen again
    if (!file) return;
    try {
      const blob = await square(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setFields({});
    } catch {
      setFields({ photo: "This picture can't be opened. Choose a JPG or PNG" });
    }
  };

  return (
    <FormDialog
      title={`Edit ${prettyPhone(number.phone)}`}
      width="md"
      disabled={!form}
      onClose={onClose}
      onSave={async () => {
        const { photo: _now, ...rest } = form;
        try {
          await crmAPI.saveWhatsappProfile(number.id, { ...rest, ...(photo && { photo: photo.blob }) });
        } catch (e) {
          setFields(e.data?.fields || {});
          throw e;
        }
        onDone();
      }}
    >
      {error && <Alert severity="error">{error}</Alert>}
      {!form && !error && <LoadingState text="Loading the profile..." />}
      {form && (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 300px" }, gap: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" sx={{ alignItems: "center", gap: 2 }}>
              <Avatar src={photo?.url || form.photo || undefined} alt="Profile photo" sx={{ width: 64, height: 64, bgcolor: "var(--blank)", color: "text.secondary" }}>
                <Store size={26} />
              </Avatar>
              <Box>
                <Button component="label" variant="outlined" startIcon={<ImagePlus />}>
                  {photo || form.photo ? "Change photo" : "Add a photo"}
                  <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={choose} />
                </Button>
                <Hint sx={{ ml: 1 }}>Your logo. It is cut to a square</Hint>
                {fields.photo && <Typography color="error" sx={{ mt: 0.5, fontSize: 13 }}>{fields.photo}</Typography>}
              </Box>
            </Stack>
            <TextField label="About" {...bind("about", 139)} helperText={fields.about || "One short line under your name"} />
            <TextField label="Description" multiline minRows={3} maxRows={8} {...bind("description", 512)} />
            <TextField select label="Industry" {...bind("vertical")}>
              {[...new Set([...verticals, form.vertical])].filter(Boolean).map((v) => (
                <MenuItem key={v} value={v}>
                  {VERTICAL[v] || v}
                </MenuItem>
              ))}
            </TextField>
            <TextField label="Address" {...bind("address", 256)} />
            <TextField label="Email" type="email" {...bind("email", 128)} />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "1fr 1fr" }, gap: 2.5 }}>
              <TextField label="Website" type="url" placeholder="https://" {...bind("website", 256)} />
              <TextField label="Second website (optional)" type="url" placeholder="https://" {...bind("website2", 256)} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 500 }}>Facebook and Instagram</Typography>
              <Typography color="textSecondary" sx={{ fontSize: 14 }}>Needed for ads that open a WhatsApp chat. You connect them on Meta&apos;s page for this number, near the bottom.</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "1fr 1fr" }, gap: { xs: 1.25, sm: 2.5 }, mt: 1.5 }}>
                {SOCIAL.map(([label, icon]) => (
                  <Button key={label} variant="outlined" startIcon={icon} endIcon={<ExternalLink size={16} />} href={number.social} target="_blank" rel="noopener noreferrer">
                    {label}
                  </Button>
                ))}
              </Box>
            </Box>
            <Typography color="textSecondary" sx={{ fontSize: 14 }}>
              {"The name is checked by Meta, so change it, or make a username, in "}
              <Link href={number.manager} target="_blank" rel="noopener noreferrer">Meta&apos;s WhatsApp Manager</Link>.
            </Typography>
          </Stack>
          <Preview number={number} form={form} photo={photo?.url || form.photo} />
        </Box>
      )}
    </FormDialog>
  );
}
