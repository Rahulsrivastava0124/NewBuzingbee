import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Switch from "@mui/material/Switch";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Bold, Code, Italic, Plus, Smile, Strikethrough, Trash2, X } from "lucide-react";
import TextField from "../../components/TextField";
import { useFeedback } from "../../components/Feedback";
import { crmAPI } from "../../services/api";
import { prettyPhone } from "../crm/labels";
import { PhoneBubble } from "./Bubble";
import { BUTTON, DEMO_CARDS, FILE, typeOf, VALID, validFor } from "./templateKinds";
import { ButtonFields, Cards, FilePick, Part } from "./TemplateParts";
import TemplateSetup from "./TemplateSetup";
import { Facts } from "./TemplateView";
import { CATEGORY, fill, LANGUAGE, passcode, TOP, varsIn, withBlank, withoutBlank } from "./words";

const STEPS = ["Set up template", "Edit template", "Submit for review"];
const CARD = { body: "", buttons: [{ type: "URL", text: "" }] };
const EMPTY = {
  name: "", category: "MARKETING", kind: "", language: "en", headerType: "", header: "", body: "", footer: "", examples: [], buttons: [], validity: 0,
  cards: [CARD, CARD], // a carousel's
  warn: true, expires: 10, copyText: "", // a passcode's
};
const MARKS = [
  ["Bold", "*", <Bold size={18} />],
  ["Italic", "_", <Italic size={18} />],
  ["Strikethrough", "~", <Strikethrough size={18} />],
  ["Typewriter letters", "```", <Code size={18} />],
];
const EMOJI = [..."😊🙏👍🎉🎁🔥⭐✨💛✅❌⏰📅📍📞💬📦🚚🏠🛒💳💰🧾📄📣🏆💡🔔👋🤝👉🙌"];

// A new template in Meta's three steps: what kind, the words, a last look. Meta approves it before it can
// be sent, so the form asks for what Meta asks. numbers: the ones it can be for, the main one first.
// onLibrary: see the ready ones instead. start.editing: the template to change (editOf). Its kind is chosen already, and Meta keeps its name and language
export default function TemplateDialog({ start: { editing, file: theirs = null, ...start }, numbers, categories, languages, onClose, onDone, onLibrary }) {
  const { confirm, notify } = useFeedback();
  const { company } = useOutletContext().admin;
  const [form, setForm] = useState({ ...EMPTY, numberId: numbers[0].id, ...start });
  const [step, setStep] = useState(start.body ? 1 : 0); // a copy has its kind already
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(theirs); // { file, url, name }: what is on top, or { was, url, name }: the one it has
  const [card, setCard] = useState(0); // the card that is open
  const [fields, setFields] = useState({});
  const [menu, setMenu] = useState(null); // { of: "emoji" | "button", at }
  const box = useRef(null);
  const whole = useRef(null);
  const urls = useRef([]); // of the chosen files, let go at the end

  const first = editing ? 1 : 0;
  const { category, kind } = form;
  const number = numbers.find((n) => n.id === form.numberId);
  const sharing = numbers.filter((n) => n !== number && n.wabaId === number?.wabaId);
  const isCode = kind === "CODE";
  const isCarousel = kind === "CAROUSEL";
  const cardMedia = form.headerType === "VIDEO" ? "VIDEO" : "IMAGE";
  const top = kind === "" && FILE[form.headerType];
  const valid = VALID[category];
  const put = (change) => {
    setForm((now) => ({ ...now, ...change }));
    setFields({});
    setChanged(true);
  };
  const bind = (key) => ({ value: form[key], onChange: (e) => put({ [key]: e.target.value }), error: Boolean(fields[key]), helperText: fields[key] });
  const vars = varsIn(form.body);
  const examples = vars.map((_, i) => form.examples[i] || "");
  const has = (type) => form.buttons.filter((b) => b.type === type).length;
  const keep = (chosen) => (urls.current.push(chosen.url), chosen);

  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  // what is wrong can be out of sight in a form this long
  useEffect(() => {
    if (Object.keys(fields).length) whole.current?.querySelector("[aria-invalid=true], .Mui-error")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [fields, card]);
  useEffect(() => {
    whole.current?.scrollTo({ top: 0 });
  }, [step]);

  const backTo = (from, to = from) =>
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(from, to);
    });
  // Words put where the cursor is, or round what is chosen there
  const write = (before, after = "") => {
    const { selectionStart: from, selectionEnd: to } = box.current;
    const body = form.body.slice(0, from) + before + form.body.slice(from, to) + after + form.body.slice(to);
    if (body.length > 1024) return;
    put({ body });
    backTo(from + before.length, to + before.length);
  };
  const addBlank = () => {
    const at = box.current.selectionEnd;
    const { n, text } = withBlank(form.body, at);
    if (text.length > 1024) return;
    put({ body: text, examples: examples.toSpliced(n - 1, 0, "") });
    backTo(at + `{{${n}}}`.length);
  };
  // Another kind keeps the words, but not what it can't have
  const setUp = (to) => {
    const next = { ...form, ...to };
    if (editing) setChanged(true);
    setForm({ ...next, validity: next.category === category ? form.validity : 0, buttons: next.category === "MARKETING" ? form.buttons : form.buttons.filter((b) => b.type !== "COPY_CODE") });
    setFields({});
  };

  const chosen = isCarousel ? form.cards.map((c) => c.file) : top ? [file] : []; // of each place
  const files = chosen.map((f) => f?.file).filter(Boolean);
  const asked = { ...form, ...(editing && { kept: chosen.map((f) => f?.was ?? null) }), header: form.headerType === "TEXT" ? form.header : "", examples, cards: isCarousel ? form.cards.map(({ body, buttons }) => ({ body, buttons })) : [] };
  // what the server has to know of a file to check it; the one Meta has is fine
  const lookOf = (f) => (f?.file ? { mimetype: f.file.type, size: f.file.size } : f ? { mimetype: FILE[isCarousel ? cardMedia : form.headerType].accept.split(",")[0], size: 1 } : null);
  const showWrong = (e) => {
    const wrong = e.data?.fields;
    if (!wrong) return notify(e.message, "error");
    const first = Object.keys(wrong).find((key) => /^card\d/.test(key));
    if (first) setCard(Number(/\d+/.exec(first)[0]));
    setStep(1);
    return setFields(wrong);
  };
  const next = async (e) => {
    e.preventDefault();
    if (step === 0) return setStep(1);
    setBusy(true);
    try {
      if (step === 1) {
        await crmAPI.checkTemplate({ ...asked, files: chosen.map(lookOf) });
        setStep(2);
      } else {
        await (editing ? crmAPI.updateTemplate(editing.id, asked, files) : crmAPI.createTemplate(asked, files));
        await onDone();
        return onClose();
      }
    } catch (error) {
      showWrong(error);
    }
    return setBusy(false);
  };
  const discard = async (_, after = onClose) => {
    if (busy) return;
    if (!changed || (await confirm({ title: editing ? "Discard your changes?" : "Discard this template?", message: editing ? "The template stays as it is." : "What you wrote here is not kept.", confirmLabel: "Discard" }))) after();
  };

  // as Meta puts them: the quick replies first
  const buttons = [...form.buttons.filter((b) => b.type === "QUICK_REPLY"), ...form.buttons.filter((b) => b.type !== "QUICK_REPLY")];
  const body = fill(form.body, Object.fromEntries(vars.map((v, i) => [v, examples[i]])));
  const preview =
    step === 0
      ? typeOf(category, kind).sample
      : {
          "": { media: top && { type: form.headerType, url: file?.url, name: file?.name, demo: "offer" }, header: form.headerType === "TEXT" ? form.header : "", body, footer: form.footer, buttons },
          CATALOG: { media: { type: "IMAGE", demo: "kurta" }, body, footer: form.footer, buttons: [{ type: "CATALOG" }] },
          CAROUSEL: { body, cards: form.cards.map((c, i) => ({ ...c, media: { type: cardMedia, url: c.file?.url, demo: DEMO_CARDS[i % DEMO_CARDS.length] } })), at: step === 1 ? card : 0 },
          CODE: { ...passcode(form), buttons: [{ type: "OTP", text: form.copyText }] },
        }[kind];

  return (
    <Dialog open onClose={discard} maxWidth="md" slotProps={{ paper: { component: "form", onSubmit: next, noValidate: true } }}>
      <DialogTitle sx={{ pb: 1.5 }}>{editing ? "Edit template" : "New template"}</DialogTitle>
      <Box sx={{ px: 3, pb: 2, borderBottom: "1px solid", borderColor: "divider" }}>
        <Stepper activeStep={step - first} sx={{ "& .MuiStepLabel-label": { fontSize: 14 }, "& .MuiStep-root": { px: { xs: 0.5, sm: 1 } }, "& .MuiStep-root:first-of-type": { pl: 0 }, "& .MuiStep-root:last-of-type": { pr: 0 } }}>
          {STEPS.slice(first).map((label, i) => (
            <Step key={label}>
              {/* on a phone only the step they are on has room for its name */}
              <StepLabel aria-label={label} sx={i === step - first ? undefined : { "& .MuiStepLabel-labelContainer": { display: { xs: "none", sm: "block" } } }}>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Box>
      <DialogContent ref={whole}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 248px" }, gap: 3 }}>
          {step === 0 && <TemplateSetup category={category} kind={kind} categories={categories} onChange={setUp} onReady={(e) => discard(e, onLibrary)} />}

          {step === 1 && (
            <Stack spacing={3}>
              <Stack spacing={2.5}>
                {!editing && (
                  <TextField
                    select
                    label="WhatsApp number"
                    required
                    {...bind("numberId")}
                    value={number ? form.numberId : ""}
                    helperText={
                      fields.numberId ||
                      (sharing.length > 0 && `${sharing.map((n) => prettyPhone(n.phone)).join(", ")} can send it too`) ||
                      (number && number.wabaId !== numbers[0].wabaId && "You send it by hand. Campaigns and Automation use the main number's templates")
                    }
                  >
                    {numbers.map((n, i) => (
                      <MenuItem key={n.id} value={n.id}>
                        {[prettyPhone(n.phone), n.name, numbers.length > 1 && i === 0 && "main number"].filter(Boolean).join(", ")}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) 180px" }, gap: 2.5 }}>
                  <TextField label="Name" required autoFocus={!editing} disabled={Boolean(editing)} {...bind("name")} helperText={fields.name || (editing ? "Meta keeps the name and language of a template. Make a copy to have others" : "Only you see it. English letters, like visit_reminder")} />
                  <TextField select label="Language" required disabled={Boolean(editing)} {...bind("language")}>
                    {languages.map((l) => (
                      <MenuItem key={l} value={l}>
                        {LANGUAGE[l] || l}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
                {/* the kind stays, so only the two that have it */}
                {editing && kind === "" && (
                  <TextField
                    select
                    label="Category"
                    required
                    disabled={editing.status === "APPROVED"}
                    value={category}
                    onChange={(e) => setUp({ category: e.target.value })}
                    helperText={editing.status === "APPROVED" && "Meta keeps the category of an approved template"}
                  >
                    {["MARKETING", "UTILITY"].map((c) => (
                      <MenuItem key={c} value={c}>{CATEGORY[c]}</MenuItem>
                    ))}
                  </TextField>
                )}
                {fields.category && <FormHelperText error>{fields.category}</FormHelperText>}
                {kind === "CATALOG" && <Alert severity="info">This needs a product catalog joined to your number in Meta. It can't work without one. The photo is your first product&apos;s.</Alert>}
              </Stack>

              {kind === "" && (
                <Part title="On top (optional)" count={form.header.length} most={form.headerType === "TEXT" && 60}>
                  <ToggleButtonGroup
                    exclusive
                    value={form.headerType}
                    onChange={(_, headerType) => {
                      if (headerType === null) return;
                      put({ headerType });
                      setFile(null);
                    }}
                    aria-label="What is on top"
                    sx={{ maxWidth: "100%", overflowX: "auto" }}
                  >
                    {[["", "Nothing"], ["TEXT", "Heading"], ...Object.entries(TOP)].map(([value, label]) => (
                      <ToggleButton key={label} value={value}>
                        {label}
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                  {form.headerType === "TEXT" && <TextField label="Heading" {...bind("header")} slotProps={{ htmlInput: { maxLength: 60 } }} sx={{ mt: 2 }} />}
                  {top && (
                    <Box sx={{ mt: 2 }}>
                      <FilePick
                        key={form.headerType}
                        type={form.headerType}
                        value={file}
                        error={fields.file}
                        hint="Everyone gets this same one"
                        onChange={(chosen) => {
                          setFile(keep(chosen));
                          put({});
                        }}
                      />
                    </Box>
                  )}
                </Part>
              )}

              {!isCode && (
                <Part title="Message" hint="A blank is filled in when you send, like the customer's name." count={form.body.length} most={1024}>
                  <TextField
                    required
                    multiline
                    minRows={5}
                    maxRows={12}
                    inputRef={box}
                    placeholder="Hi {{1}}, thank you for your enquiry."
                    {...bind("body")}
                    slotProps={{ htmlInput: { maxLength: 1024, "aria-label": "Message" } }}
                  />
                  <Stack direction="row" sx={{ mt: 1, flexWrap: "wrap", alignItems: "center", gap: 0.5 }}>
                    <Tooltip title="Emoji">
                      <IconButton aria-label="Add an emoji" onClick={(e) => setMenu({ of: "emoji", at: e.currentTarget })}>
                        <Smile size={18} />
                      </IconButton>
                    </Tooltip>
                    {MARKS.map(([label, mark, icon]) => (
                      <Tooltip key={label} title={label}>
                        <IconButton aria-label={label} onClick={() => write(mark, mark)}>
                          {icon}
                        </IconButton>
                      </Tooltip>
                    ))}
                    <Button size="small" variant="outlined" startIcon={<Plus />} onClick={addBlank} sx={{ ml: "auto" }}>
                      Add a blank
                    </Button>
                  </Stack>
                  {vars.length > 0 && (
                    <Stack spacing={1.5} sx={{ mt: 2 }}>
                      <Typography color="textSecondary" sx={{ fontSize: 13.5 }}>
                        An example for each blank. Meta reads these when it checks the template, so don&apos;t use a real customer&apos;s details.
                      </Typography>
                      {vars.map((v, i) => (
                        <TextField
                          key={v}
                          required
                          placeholder={["Asha", "A-1025", "5 January"][i] || "Example"}
                          value={examples[i]}
                          onChange={(e) => put({ examples: examples.with(i, e.target.value) })}
                          error={Boolean(fields[`example${i}`])}
                          helperText={fields[`example${i}`]}
                          slotProps={{
                            htmlInput: { "aria-label": `Example for {{${v}}}` },
                            input: {
                              startAdornment: <InputAdornment position="start">{`{{${v}}}`}</InputAdornment>,
                              endAdornment: (
                                <InputAdornment position="end">
                                  <IconButton size="small" edge="end" aria-label={`Remove blank ${v}`} onClick={() => put({ body: withoutBlank(form.body, v), examples: examples.toSpliced(i, 1) })}>
                                    <X size={16} />
                                  </IconButton>
                                </InputAdornment>
                              ),
                            },
                          }}
                        />
                      ))}
                    </Stack>
                  )}
                </Part>
              )}

              {isCarousel && (
                <Cards
                  cards={form.cards}
                  media={cardMedia}
                  at={card}
                  fields={fields}
                  onAt={setCard}
                  onMedia={(headerType) => put({ headerType, cards: form.cards.map((c) => ({ ...c, file: null })) })}
                  onChange={(cards) => {
                    cards.forEach((c) => c.file && !urls.current.includes(c.file.url) && keep(c.file));
                    put({ cards });
                  }}
                />
              )}

              {(kind === "" || kind === "CATALOG") && (
                <Part title="Small line at the end (optional)" count={form.footer.length} most={60}>
                  <TextField placeholder={`Team ${company.name}`} {...bind("footer")} slotProps={{ htmlInput: { maxLength: 60, "aria-label": "Small line at the end" } }} />
                </Part>
              )}

              {isCode && (
                <>
                  <Part title="Message" hint="Meta writes it in the language you chose, and it can't be changed." />
                  <Part
                    title="Safety line"
                    hint="For your security, do not share this code."
                    action={<Switch checked={form.warn} onChange={(e) => put({ warn: e.target.checked })} slotProps={{ input: { "aria-label": "Safety line" } }} />}
                  />
                  <Part
                    title="Say when the code ends"
                    hint="A small line under the message."
                    action={<Switch checked={form.expires !== ""} onChange={(e) => put({ expires: e.target.checked ? 10 : "" })} slotProps={{ input: { "aria-label": "Say when the code ends" } }} />}
                  >
                    {form.expires !== "" && (
                      <TextField
                        label="Minutes"
                        type="number"
                        {...bind("expires")}
                        helperText={fields.expires || "From 1 to 90. Your own system must end the code at the same time"}
                        slotProps={{ htmlInput: { min: 1, max: 90 } }}
                      />
                    )}
                  </Part>
                  <Part title="Button (optional)" hint="Copies the code." count={form.copyText.length} most={40}>
                    <TextField placeholder="Copy code" {...bind("copyText")} slotProps={{ htmlInput: { maxLength: 40, "aria-label": "What the button says" } }} />
                  </Part>
                </>
              )}

              {kind === "" && (
                <Part title="Buttons (optional)" hint="What the customer can tap. More than 3 open as a list." count={form.buttons.length} most={10}>
                  <Stack spacing={2}>
                    {form.buttons.map((b, i) => {
                      const { icon: Icon, label } = BUTTON[b.type];
                      return (
                        <Box key={i}>
                          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 0.75 }}>
                            <Stack direction="row" sx={{ alignItems: "center", gap: 1, fontSize: 14, color: "text.secondary" }}>
                              <Icon size={18} />
                              {label}
                            </Stack>
                            <IconButton size="small" color="error" aria-label={`Remove button ${i + 1}`} onClick={() => put({ buttons: form.buttons.toSpliced(i, 1) })}>
                              <Trash2 size={16} />
                            </IconButton>
                          </Stack>
                          <ButtonFields button={b} error={fields[`button${i}`]} onChange={(change) => put({ buttons: form.buttons.with(i, { ...b, ...change }) })} />
                        </Box>
                      );
                    })}
                    {fields.buttons && <FormHelperText error>{fields.buttons}</FormHelperText>}
                    {form.buttons.length < 10 && (
                      <Button variant="outlined" startIcon={<Plus />} onClick={(e) => setMenu({ of: "button", at: e.currentTarget })} aria-haspopup="menu" sx={{ alignSelf: "flex-start" }}>
                        Add a button
                      </Button>
                    )}
                  </Stack>
                </Part>
              )}

              {valid && (
                <Part
                  title="Validity period"
                  hint={`If it can't be delivered in this time it is dropped, and not charged. ${form.validity ? "" : valid.off}`}
                  action={<Switch checked={Boolean(form.validity)} onChange={(e) => put({ validity: e.target.checked ? valid.start : 0 })} slotProps={{ input: { "aria-label": "Validity period" } }} />}
                >
                  {form.validity > 0 && (
                    <TextField select label="Deliver within" {...bind("validity")}>
                      {/* one made in Meta can have a time of its own */}
                      {!valid.times.some(([seconds]) => seconds === form.validity) && <MenuItem value={form.validity}>{validFor(category, form.validity)}</MenuItem>}
                      {valid.times.map(([seconds, label]) => (
                        <MenuItem key={seconds} value={seconds}>{label}</MenuItem>
                      ))}
                    </TextField>
                  )}
                </Part>
              )}
            </Stack>
          )}

          {step === 2 && (
            <Stack spacing={2.5}>
              <Facts
                rows={[
                  ["Name", form.name.trim().toLowerCase().replace(/[\s-]+/g, "_")],
                  ["Number", prettyPhone(number?.phone)],
                  ["Category", CATEGORY[category]],
                  ["Type", typeOf(category, kind).label],
                  ["Language", LANGUAGE[form.language] || form.language],
                  isCarousel && ["Cards", form.cards.length],
                  vars.length > 0 && !isCode && ["Blanks", vars.length],
                  form.validity > 0 && ["Deliver within", validFor(category, form.validity)],
                ]}
              />
              <Alert severity="info">
                {editing?.status === "APPROVED"
                  ? "Meta checks it again, and it may not be sent until that is done. An approved template can be changed once a day, and 10 times in 30 days."
                  : "Meta checks most templates within a day. You can send it once its status says Approved."}
              </Alert>
            </Stack>
          )}

          <PhoneBubble key={step === 0 ? category + kind : "mine"} from={number} taken={268} {...preview} />
        </Box>

        <Menu open={menu?.of === "button"} anchorEl={menu?.at} onClose={() => setMenu(null)}>
          {Object.keys(BUTTON).map((type) => {
            const { icon: Icon, label, hint, most, soon } = BUTTON[type];
            return (
              <MenuItem
                key={type}
                disabled={soon || has(type) >= most || (type === "COPY_CODE" && category !== "MARKETING")}
                onClick={() => {
                  put({ buttons: [...form.buttons, { type, text: "" }] });
                  setMenu(null);
                }}
                sx={{ gap: 1.5, whiteSpace: "normal" }}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                <Box>
                  <Typography sx={{ fontSize: 14.5 }}>{soon ? `${label} (soon)` : label}</Typography>
                  <Typography color="textSecondary" sx={{ fontSize: 13 }}>{hint}</Typography>
                </Box>
              </MenuItem>
            );
          })}
        </Menu>
        <Popover open={menu?.of === "emoji"} anchorEl={menu?.at} onClose={() => setMenu(null)} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(8, 36px)", p: 1 }}>
            {EMOJI.map((e) => (
              <IconButton
                key={e}
                aria-label={`Add ${e}`}
                onClick={() => {
                  setMenu(null);
                  write(e);
                }}
                sx={{ width: 36, height: 36, fontSize: 20, color: "text.primary" }}
              >
                {e}
              </IconButton>
            ))}
          </Box>
        </Popover>
      </DialogContent>
      <DialogActions sx={{ px: 3, pt: 2, pb: 2, borderTop: "1px solid", borderColor: "divider" }}>
        <Button color="inherit" onClick={discard} disabled={busy} sx={{ mr: "auto" }}>
          Discard
        </Button>
        {step > first && (
          <Button variant="outlined" onClick={() => setStep(step - 1)} disabled={busy}>
            Back
          </Button>
        )}
        <Button type="submit" variant="contained" disabled={busy || Boolean(editing && !changed)}>
          {step < 2 ? (busy ? "Checking..." : "Next") : busy ? "Sending..." : "Send for approval"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
