import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { STRIPE } from "../theme";

// What the CRM does, one at a time. A new feature is a new line here and its picture in
// public/login/ (4:3, on the same brown as the panel so its edges don't show).
const SLIDES = [
  { image: "easy", title: "Leads, calls and follow-ups in one place.", text: "Simple, clean screens your team can use from the first day." },
  { image: "followups", title: "Follow-ups that set themselves.", text: "Note how the call went. The next date is picked for you, so no lead is forgotten." },
  { image: "calls", title: "Every call saved on its lead.", text: "Your team calls from the phone app. The calls come here by themselves." },
  { image: "whatsapp", title: "WhatsApp messages that send themselves.", text: "Welcome messages, reminders and updates, sent at the right time." },
];
const EVERY_MS = 6000;

// The browser's own sideways scroll: a swipe or a trackpad moves it too
export default function LoginSlides() {
  const track = useRef(null);
  const waiting = useRef(false); // someone is looking at it or using it
  const [now, setNow] = useState(0);
  const show = (i) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => {
      if (!waiting.current) show((now + 1) % SLIDES.length);
    }, EVERY_MS);
    return () => clearInterval(t);
  }, [now]);

  const wait = (on) => () => (waiting.current = on);
  return (
    <Box
      component="section"
      aria-label="What the CRM does"
      onMouseEnter={wait(true)}
      onMouseLeave={wait(false)}
      onFocus={wait(true)}
      onBlur={wait(false)}
      sx={{ flex: 1, minHeight: 0, display: { xs: "none", md: "flex" }, flexDirection: "column", mt: 4 }}
    >
      <Box
        ref={track}
        onScroll={(e) => setNow(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        // as wide as the panel, so a slide leaves at its edge
        sx={{ flex: 1, minHeight: 0, mx: -6, display: "flex", overflowX: "auto", overflowY: "hidden", scrollSnapType: "x mandatory", scrollbarWidth: "none" }}
      >
        {SLIDES.map((s, i) => (
          <Box key={s.image} aria-hidden={i !== now} sx={{ flex: "0 0 100%", minWidth: 0, scrollSnapAlign: "start", scrollSnapStop: "always", px: 6, display: "flex", flexDirection: "column" }}>
            {/* the picture takes the room that is left; without its file the space stays plain */}
            <Box sx={{ position: "relative", flex: 1, minHeight: 0, mb: 4, bgcolor: STRIPE, isolation: "isolate" }}>
              <Box
                component="img"
                src={`/login/${s.image}.webp`}
                alt=""
                onError={(e) => (e.currentTarget.style.display = "none")}
                sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", mixBlendMode: "lighten" }}
              />
            </Box>
            <Typography component="p" sx={{ fontSize: "clamp(30px, 3vw, 46px)", fontWeight: 500, lineHeight: 1.14, letterSpacing: "-0.03em", maxWidth: "15ch", textWrap: "balance", minHeight: "3.42em", display: "flex", alignItems: "flex-end" }}>
              {s.title}
            </Typography>
            <Typography sx={{ mt: 1.5, fontSize: 16, color: "rgba(255,255,255,.72)", maxWidth: 440, minHeight: "3em" }}>{s.text}</Typography>
          </Box>
        ))}
      </Box>
      <Stack direction="row" sx={{ ml: -1, mt: 1.5 }}>
        {SLIDES.map((s, i) => (
          <ButtonBase
            key={s.image}
            aria-label={s.title}
            aria-current={i === now || undefined}
            onClick={() => show(i)}
            sx={{ p: 1, borderRadius: 1, "&.Mui-focusVisible": { outline: "2px solid #fff" } }}
          >
            <Box sx={{ height: 6, width: i === now ? 28 : 6, borderRadius: 999, bgcolor: i === now ? "primary.main" : "rgba(255,255,255,.35)", transition: "width .25s ease, background-color .25s ease" }} />
          </ButtonBase>
        ))}
      </Stack>
    </Box>
  );
}
