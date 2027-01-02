import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { useFeedback } from "../../components/Feedback";
import { leadAPI } from "../../services/api";
import { OWN_COLOR, READY_ARROWS, inOrder, moved } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

const DEFAULT = { order: [], hidden: [], board: null, own: [] };

// Each person's own row of arrows: the stages in their order (the board's columns follow it), the
// ones they took away, and the arrows they made. Kept on their account, so it is the same on
// every computer. Only how it looks: never the company's stages or the leads.
// board: its columns are the same stages in the same order as the arrows, until this person takes
// one away or adds one on the board itself: from then on `board` keeps what is taken away there
export default function useStageArrows(board) {
  const { admin, setAdmin } = useOutletContext();
  const { notify } = useFeedback();
  const { lists } = useLeadOptions();
  const view = useMemo(() => ({ ...DEFAULT, ...admin.leadView }), [admin.leadView]);
  const away = board ? "board" : "hidden";
  const { order, own, hidden: row, board: columns } = view;
  const save = (change) => {
    const leadView = { ...view, ...change };
    setAdmin((me) => ({ ...me, leadView }));
    // not saved: put back what is really kept, or it would only come undone at the next sign-in
    leadAPI.saveView(leadView).catch((err) => {
      setAdmin((me) => (me.leadView === leadView ? { ...me, leadView: admin.leadView } : me));
      // 404: the server is older than this page, right after an update
      notify(err.status === 404 ? "The arrows were not saved. Try again in a few minutes." : err.message || "Could not save the arrows", "error");
    });
  };
  // their own come first; the ready ones they haven't taken wait in the menu, until they are deleted there (`hidden`)
  const ready = useMemo(() => READY_ARROWS.filter((r) => !row.includes(r.value) && !own.some((o) => o.value === r.value)), [own, row]);
  const stages = useMemo(() => inOrder([...[...own, ...ready].map((o) => ({ ...o, own: true, color: OWN_COLOR })), ...lists.stages], order), [lists.stages, order, own, ready]);
  // "Leads" and the arrows they made are never a column
  const hidden = board ? stages.filter((s) => !s.own && (columns || row).includes(s.value)).map((s) => s.value) : row;
  const gone = [...hidden, ...ready.map((r) => r.value)];
  return {
    stages,
    hidden: gone,
    // "" is every lead. Once that arrow is taken away, the first one in the row is open instead
    first: hidden.includes("") ? stages.find((s) => !gone.includes(s.value))?.value || "" : "",
    changed: order.length > 0 || (board ? Boolean(columns) : hidden.length > 0),
    canShowAll: hidden.length > 1,
    // shown: the stages on screen, in order; from, to: places among them
    move: (shown, from, to) => save({ order: moved(stages, shown, from, to) }),
    remove: (value) => save({ [away]: [...hidden, value] }),
    add: (value) => save({ [away]: hidden.filter((v) => v !== value), own: [...own, ...ready.filter((r) => r.value === value)] }),
    showAll: () => save({ [away]: [] }),
    // back to how it came, the board to the same stages as the arrows; the arrows they made stay
    reset: () => save({ order: [], [away]: board ? null : [] }),
    // make one, or change it
    put: (arrow) => save({ own: own.some((o) => o.value === arrow.value) ? own.map((o) => (o.value === arrow.value ? arrow : o)) : [arrow, ...own] }),
    // for good. A ready one is remembered as gone, and comes back with "Reset to default"
    drop: (value) =>
      save({
        own: own.filter((o) => o.value !== value),
        order: order.filter((v) => v !== value),
        hidden: [...row.filter((v) => v !== value), ...(READY_ARROWS.some((r) => r.value === value) ? [value] : [])],
      }),
  };
}
