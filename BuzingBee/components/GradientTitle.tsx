/** Heading text with its last two words in the brand gradient (last one when the heading is only
 *  two words). `on` is for headings on a panel that stays dark, or honey yellow, in both themes. */
export default function GradientTitle({ children, on }: { children: string; on?: "dark" | "honey" }) {
  const words = children.trim().split(/\s+/);
  let at = words.length > 2 ? -2 : -1;
  // "No Hidden Conditions", "not just clicks": colouring only the last two would say the opposite
  if (/^(no|not)$/i.test(words.at(at - 1) ?? "")) at -= 1;
  return (
    <>
      {words.length > -at && `${words.slice(0, at).join(" ")} `}
      <span className={`text-gradient ${on ? `text-gradient-${on}` : ""}`}>{words.slice(at).join(" ")}</span>
    </>
  );
}

/** A plan's name; in the Bee plans (Bee Assist, Bee Local…) the part after "Bee" is in the brand gradient. */
export function PlanName({ name, on }: { name: string; on?: "dark" }) {
  if (!name.startsWith("Bee ")) return <>{name}</>;
  return (
    <>
      Bee <span className={`text-gradient ${on ? `text-gradient-${on}` : ""}`}>{name.slice(4)}</span>
    </>
  );
}
