import { useEffect } from "react";
import { useLocation, useOutletContext } from "react-router-dom";

// Pages have no heading of their own: the top bar (Dashboard) says where you are. A page that
// knows better than its address, such as a client's, gives the name here.
export default function usePageName(name) {
  const { pathname } = useLocation();
  const { setNamed } = useOutletContext() || {};
  useEffect(() => {
    if (name) setNamed?.({ path: pathname, name });
  }, [name, pathname, setNamed]);
}
