import { useEffect } from "react";

// Mouse wheel: slides a row that is wider than the screen left and right. Over cards that scroll by
// themselves (data-cards) it scrolls those. A sideways swipe already slides it, Ctrl+wheel is the zoom
const slide = (e) => {
  const row = e.currentTarget;
  const cards = e.target.closest("[data-cards]");
  if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) || (cards && cards.scrollHeight > cards.clientHeight + 1)) return;
  e.preventDefault(); // at its end too, or the browser pulls the whole page up or down
  row.scrollLeft += e.deltaY * (e.deltaMode ? 32 : 1); // some browsers count in lines
};

export default function useWheelSlide(ref, on = true) {
  useEffect(() => {
    if (!on) return undefined;
    const el = ref.current;
    // not onWheel: React's can't stop the page from scrolling along
    el.addEventListener("wheel", slide, { passive: false });
    return () => el.removeEventListener("wheel", slide);
  }, [ref, on]);
}
