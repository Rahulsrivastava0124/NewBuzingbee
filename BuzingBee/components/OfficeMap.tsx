import { SITE_CONFIG } from "@/lib/constants";

/* Office map: finds the Google Business Profile listing, so the pin shows the business name.
   Fills its parent, which sets the height. */
export default function OfficeMap() {
  return (
    <iframe
      src={`https://maps.google.com/maps?q=${encodeURIComponent(SITE_CONFIG.googleBusiness.mapQuery)}&z=16&output=embed`}
      width="100%"
      height="100%"
      style={{ border: 0 }}
      allowFullScreen
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      title="BuzingBee office, Bank More, Dhanbad"
    />
  );
}
