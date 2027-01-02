import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { BatteryFull, Camera, ChevronLeft, Contact, Copy, ExternalLink, FileText, Image, List, Mic, Phone, Play, Plus, Reply, ShoppingBag, Signal, Smile, Video, Wifi } from "lucide-react";
import { BUTTON_SAYS, MARK } from "./words";

const CLOCK = "9:41"; // on a drawn phone
const ICON = { URL: ExternalLink, PHONE_NUMBER: Phone, QUICK_REPLY: Reply, COPY_CODE: Copy, OTP: Copy, REQUEST_CONTACT_INFO: Contact, CATALOG: ShoppingBag, LIST: List };
const MEDIA_ICON = { IMAGE: Image, VIDEO: Video, DOCUMENT: FileText };
const TAG = { "*": "strong", _: "em", "~": "s", "```": "code" };

// *bold*, _italic_, ~struck~ and ```typewriter``` as WhatsApp shows them
function Marked({ text }) {
  const parts = [];
  let from = 0;
  for (const m of text.matchAll(MARK)) {
    const [mark, inner] = m[1] ? ["```", m[1]] : [m[2], m[3]];
    parts.push(text.slice(from, m.index), <Box key={m.index} component={TAG[mark]} sx={mark === "*" ? { fontWeight: 700 } : undefined}>{mark === "```" ? inner : <Marked text={inner} />}</Box>);
    from = m.index + m[0].length;
  }
  return <>{parts}{text.slice(from)}</>;
}

// The photo, video or PDF on top: { type, url, name, demo }. Without one yet the demo picture, marked as an example.
// A real one whose address at Meta has ended shows only its icon: the demo would pass for it
function Media({ type, url, name, demo }) {
  const [broken, setBroken] = useState("");
  const Icon = MEDIA_ICON[type];
  if (type === "DOCUMENT") {
    return (
      <Stack direction="row" sx={{ alignItems: "center", gap: 1, m: 0.5, p: 1.25, borderRadius: 0.75, bgcolor: "var(--soft)", fontSize: 14 }}>
        <FileText size={20} style={{ flexShrink: 0 }} />
        <Box sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name || "Your PDF"}</Box>
      </Stack>
    );
  }
  const look = { display: "block", width: "calc(100% - 8px)", m: 0.5, borderRadius: 0.75, aspectRatio: "1.91", objectFit: "cover", bgcolor: "var(--blank)" };
  if (!url && demo) {
    return (
      <Box sx={{ position: "relative" }}>
        <Box component="img" src={`/demo/${demo}.svg`} alt="" sx={look} />
        {type === "VIDEO" && (
          <Box sx={{ position: "absolute", inset: 0, m: "auto", width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: "50%", bgcolor: "rgba(11,20,26,.6)", color: "#fff" }}>
            <Play size={18} fill="currentColor" />
          </Box>
        )}
        <Box sx={{ position: "absolute", top: 10, left: 10, px: 0.75, borderRadius: 0.75, bgcolor: "rgba(11,20,26,.6)", color: "#fff", fontSize: 11, lineHeight: "18px" }}>Example</Box>
      </Box>
    );
  }
  if (!url || broken === url) return <Box sx={{ ...look, display: "grid", placeItems: "center", color: "text.secondary" }}><Icon size={32} /></Box>;
  return type === "VIDEO" ? <Box component="video" src={url} controls muted preload="metadata" onError={() => setBroken(url)} sx={look} /> : <Box component="img" src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(url)} sx={look} />;
}

// The white card of a message. tail: it hangs on the left, as what a business sends does
// Of more than three buttons WhatsApp shows two, and the rest behind a list
function Message({ media, header, body, footer, buttons = [], tail, clock = true, empty = "Your message shows here" }) {
  const shown = buttons.length > 3 ? [...buttons.slice(0, 2), { type: "LIST", text: "See all options" }] : buttons;
  return (
    <Box sx={{ position: "relative", maxWidth: 320, filter: "drop-shadow(0 1px 0.5px rgba(11,20,26,.13))" }}>
      {tail && <Box aria-hidden sx={{ position: "absolute", top: 0, left: -7, width: 8, height: 12, bgcolor: "var(--chat-theirs)", clipPath: "polygon(0 0, 100% 0, 100% 100%)" }} />}
      <Box sx={{ borderRadius: 1, ...(tail && { borderTopLeftRadius: 0 }), bgcolor: "var(--chat-theirs)", overflow: "hidden" }}>
        {media && <Media {...media} />}
        {(body || empty) && (
          <Stack spacing={0.75} sx={{ px: 1.25, pt: 1, pb: 0.75, overflowWrap: "anywhere" }}>
            {header && <Typography sx={{ fontSize: 15, fontWeight: 500 }}>{header}</Typography>}
            <Typography component="div" color={body ? "textPrimary" : "textSecondary"} sx={{ fontSize: 14, lineHeight: 1.4, whiteSpace: "pre-wrap" }}>
              {body ? <Marked text={body} /> : empty}
            </Typography>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-end", gap: 1, fontSize: 12.5, color: "text.secondary" }}>
              <span>{footer}</span>
              {clock && <Box component="span" aria-hidden sx={{ flexShrink: 0, fontSize: 11 }}>{CLOCK}</Box>}
            </Stack>
          </Stack>
        )}
        {shown.map((b, i) => {
          const Icon = ICON[b.type];
          return (
            <Box key={i}>
              <Divider />
              <Stack direction="row" sx={{ alignItems: "center", justifyContent: "center", gap: 1, minHeight: 40, px: 1.5, color: "var(--sky)", fontSize: 14, fontWeight: 500, overflowWrap: "anywhere" }}>
                {Icon && <Icon size={16} style={{ flexShrink: 0 }} />}
                {b.text || BUTTON_SAYS[b.type] || "Button"}
              </Stack>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

// The cards of a carousel, side by side under the message. at: the one to bring into sight
const CARD_WIDTH = 176;
function Swipe({ cards, at = 0, bleed }) {
  const row = useRef(null);
  useEffect(() => {
    row.current?.scrollTo({ left: at * (CARD_WIDTH + 8), behavior: "smooth" });
  }, [at]);
  return (
    <Stack ref={row} direction="row" sx={{ mt: 1, gap: 1, ...(bleed && { ml: -1.75, pl: 1.75, pr: 1.75, scrollPaddingLeft: 14 }), overflowX: "auto", scrollSnapType: "x proximity", scrollbarWidth: "none", "& > *": { flexShrink: 0, width: CARD_WIDTH, scrollSnapAlign: "start" } }}>
      {cards.map((c, i) => (
        <Message key={i} {...c} clock={false} empty="" />
      ))}
    </Stack>
  );
}

// A template as the customer will see it, where there is no room for the phone
export default function Bubble({ cards, at, ...message }) {
  return (
    <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: "var(--chat)", alignSelf: "flex-start", width: "100%" }}>
      <Message {...message} />
      {cards?.length > 0 && <Swipe cards={cards} at={at} />}
    </Box>
  );
}

// WhatsApp's own paper, faintly drawn on
const PAPER = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" fill="none" stroke="#8a7a5f" stroke-opacity=".11" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18h20v13H23l-6 5v-5h-3zM76 12l3 7 7 1-5 5 1 7-6-3-7 3 2-7-5-5 7-1zM20 74c-5-6 3-11 6-5 3-6 11-1 6 5l-6 7zM70 62h22v15H70zM70 65l11 7 11-7M104 40a6 6 0 1 0 .1 0M50 44l9 4-5 2-2 5zM48 96a7 7 0 1 0 .1 0M48 99v4l3 2M88 98l6-6 6 6v8H88zM8 108h12M14 102v12"/></svg>',
)}")`;
const INK = "#111b21";

// The same on a real phone: a chat with the client. from: the number it goes from, whose name and photo on
// WhatsApp show on top; what it has none of comes from the company, as BuzingBee added it
// taken: how much of the screen's height the dialog around it needs
export function PhoneBubble({ from, cards, at, taken = 216, ...message }) {
  const { company } = useOutletContext().admin;
  const name = from?.name || company?.name;
  return (
    <Box
      role="img"
      aria-label="How it looks on the customer's phone"
      sx={{
        position: { xs: "relative", md: "sticky" },
        top: 0,
        alignSelf: "start",
        display: "flex",
        width: 248,
        maxWidth: "100%",
        height: `min(520px, calc(100dvh - ${taken}px))`,
        minHeight: 440,
        mx: "auto",
        p: "8px",
        // eslint-disable-next-line no-restricted-syntax -- a drawn phone, not one of our boxes (docs/design.md)
        borderRadius: "40px",
        bgcolor: "#0b0b0d",
        boxShadow: "inset 0 0 0 2px #4b4e55, 0 12px 28px -12px rgba(17,27,33,.45)",
      }}
    >
      {/* eslint-disable-next-line no-restricted-syntax -- the phone's screen */}
      <Box data-mui-color-scheme="light" sx={{ position: "relative", flex: 1, minWidth: 0, display: "flex", flexDirection: "column", borderRadius: "32px", overflow: "hidden", bgcolor: "#f6f5f4", color: INK }}>
        <Box sx={{ position: "absolute", top: 9, left: "50%", width: 68, height: 20, ml: "-34px", borderRadius: 999, bgcolor: "#0b0b0d" }} />
        <Stack direction="row" sx={{ flexShrink: 0, justifyContent: "space-between", alignItems: "center", height: 38, px: 2.25, fontSize: 13, fontWeight: 500 }}>
          {CLOCK}
          <Stack direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
            <Signal size={12} />
            <Wifi size={12} />
            <BatteryFull size={16} />
          </Stack>
        </Stack>
        <Stack direction="row" sx={{ flexShrink: 0, alignItems: "center", gap: 0.75, pl: 0.5, pr: 1.5, pb: 1, borderBottom: "1px solid rgba(17,27,33,.08)" }}>
          <ChevronLeft size={20} style={{ flexShrink: 0, marginRight: -4 }} />
          <Avatar
            src={from?.photo || company?.logoUrl || undefined}
            alt=""
            slotProps={{ img: { referrerPolicy: "no-referrer", sx: from?.photo ? undefined : { objectFit: "contain", p: "3px" } } }}
            sx={{ width: 32, height: 32, bgcolor: "#fff", color: INK, border: "1px solid rgba(17,27,33,.1)", fontSize: 15, fontWeight: 500 }}
          >
            {name?.[0]?.toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 13.5, lineHeight: 1.3, fontWeight: 500 }}>{name}</Typography>
            <Typography noWrap sx={{ fontSize: 11.5, lineHeight: 1.3, color: "#667781" }}>Business account</Typography>
          </Box>
          <Video size={18} style={{ flexShrink: 0 }} />
          <Phone size={15} style={{ flexShrink: 0, marginLeft: 4 }} />
        </Stack>
        {/* like a real chat, a long one stays at its end */}
        <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column-reverse", overflowY: "auto", scrollbarWidth: "none", bgcolor: "#efeae2", backgroundImage: PAPER }}>
          <Box sx={{ mb: "auto", pl: 1.75, py: 1.25 }}>
            <Box sx={{ width: "fit-content", mx: "auto", mb: 1.25, px: 1.25, py: 0.25, borderRadius: 0.75, bgcolor: "#fff", color: "#54656f", fontSize: 11.5 }}>Today</Box>
            <Box sx={{ pr: 2.5 }}>
              <Message {...message} tail />
            </Box>
            {cards?.length > 0 && <Swipe cards={cards} at={at} bleed />}
          </Box>
        </Box>
        <Stack direction="row" sx={{ flexShrink: 0, alignItems: "center", gap: 1, px: 1.25, pt: 1, pb: 2.5 }}>
          <Plus size={21} style={{ flexShrink: 0 }} />
          <Stack direction="row" sx={{ flex: 1, height: 30, px: 1.25, alignItems: "center", justifyContent: "flex-end", borderRadius: 999, bgcolor: "#fff", border: "1px solid rgba(17,27,33,.1)", color: "#667781" }}>
            <Smile size={16} />
          </Stack>
          <Camera size={20} style={{ flexShrink: 0 }} />
          <Mic size={20} style={{ flexShrink: 0 }} />
        </Stack>
        <Box sx={{ position: "absolute", bottom: 7, left: "50%", width: 88, height: 4, ml: "-44px", borderRadius: 999, bgcolor: INK }} />
      </Box>
    </Box>
  );
}
