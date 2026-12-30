import { useOutletContext } from "react-router-dom";
import { hasAccess } from "../services/api";

// What the signed-in person's role allows: const may = useMay(); may("leads.delete")
export default function useMay() {
  const { admin } = useOutletContext() || {};
  return (permission) => hasAccess(admin, permission);
}
