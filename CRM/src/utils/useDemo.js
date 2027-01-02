import { useOutletContext } from "react-router-dom";

// Is this the company BuzingBee shows to buyers? Only there do empty pages have examples; a real client
// never sees one. Set in BuzingBee's panel, on the client's page
export default function useDemo() {
  return useOutletContext()?.admin?.company?.demo === true;
}
