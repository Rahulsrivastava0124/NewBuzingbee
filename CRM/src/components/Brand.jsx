import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { settingsAPI } from "../services/api";

// One request per page load, shared by every BrandMark on screen
let brandPromise = null;
const loadLogoUrl = () => {
  brandPromise ??= settingsAPI
    .getBrand()
    .then((res) => res?.logoUrl || "")
    .catch(() => "");
  return brandPromise;
};

// The logo on the dark sign-in page, with a line under it: the product
export function FrameLogo({ sub, height = 38 }) {
  return (
    <Box sx={{ flexShrink: 0 }}>
      <Box component="img" src="/buzingbee-logo-dark.webp" alt="BuzingBee" width={334} height={88} sx={{ height, width: "auto", display: "block" }} />
      <Typography noWrap sx={{ fontSize: 13.5, lineHeight: 1.35, color: "rgba(255,255,255,.78)" }}>
        {sub}
      </Typography>
    </Box>
  );
}

// Whose CRM it is: its logo (Settings, or added by BuzingBee), or its name. small: a phone's header
export function CompanyMark({ company, small }) {
  const [broken, setBroken] = useState("");
  if (!company?.logoUrl || broken === company.logoUrl) {
    return (
      <Typography noWrap sx={{ minWidth: 0, fontSize: small ? 15 : 17, fontWeight: 500 }}>
        {company?.name}
      </Typography>
    );
  }
  return (
    <Box
      component="img"
      src={company.logoUrl}
      alt={company.name}
      onError={() => setBroken(company.logoUrl)}
      sx={[
        { minWidth: 0, height: small ? 24 : 40, maxWidth: small ? 120 : 200, objectFit: "contain", objectPosition: "left", display: "block" },
        // most logos are made for white paper
        (t) => t.applyStyles("dark", { bgcolor: "#fff", p: 0.5, borderRadius: 0.75 }),
      ]}
    />
  );
}

// BuzingBee's own logo: the frame, and its own salary slips
export default function BrandMark({ size = 44 }) {
  const [logoUrl, setLogoUrl] = useState("");

  useEffect(() => {
    let alive = true;
    loadLogoUrl().then((url) => alive && setLogoUrl(url));
    return () => {
      alive = false;
    };
  }, []);

  if (logoUrl) {
    return (
      <Box
        component="img"
        src={logoUrl}
        alt="Company logo"
        // The uploaded logo has an off-white background, blended into the page; in dark its own version
        // with light letters takes its place (theme.js), but not on a salary slip, which stays light
        sx={{ height: `calc(${size}px * var(--bee-size))`, maxWidth: size * 4.5, objectFit: "contain", display: "block", flexShrink: 0, mixBlendMode: "var(--bee-blend)", content: "var(--bee-logo)" }}
      />
    );
  }

  // Empty spacer until the logo loads, so the layout doesn't jump
  return <Box aria-hidden sx={{ height: size, flexShrink: 0 }} />;
}
