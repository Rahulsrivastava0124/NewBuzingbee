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

// The logo of the dark frame, with a line under it: the product, or the page that is open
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

// Whose CRM it is: the logo BuzingBee added for them, or their name. A logo is made for white, so the dark frame gives it that.
export function CompanyMark({ company, dark }) {
  const [broken, setBroken] = useState(false);
  if (!company?.logoUrl || broken) {
    return (
      <Typography noWrap sx={{ minWidth: 0, fontSize: dark ? 15 : 17, fontWeight: 600 }}>
        {company?.name}
      </Typography>
    );
  }
  return (
    <Box
      component="img"
      src={company.logoUrl}
      alt={company.name}
      onError={() => setBroken(true)}
      sx={{ minWidth: 0, height: 40, maxWidth: dark ? 120 : 200, objectFit: "contain", objectPosition: "left", ...(dark && { bgcolor: "#fff", borderRadius: 1, p: 0.5 }) }}
    />
  );
}

// BuzingBee's own logo, for its own salary slips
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
        sx={{
          height: size,
          maxWidth: size * 4.5,
          objectFit: "contain",
          display: "block",
          flexShrink: 0,
          // The uploaded logo has an off-white background; blend it into the page
          mixBlendMode: "multiply",
        }}
      />
    );
  }

  // Empty spacer until the logo loads, so the layout doesn't jump
  return <Box aria-hidden sx={{ height: size, flexShrink: 0 }} />;
}
