import type { ComponentType, CSSProperties } from "react";

export type ServiceIcon = {
  icon: ComponentType<{ className?: string; style?: CSSProperties; "aria-hidden"?: boolean | "true" }>;
  color: string;
};

/** Coloured service icon on a soft tile of the same colour; grows a little when its `group` is hovered. */
export default function IconTile({ icon: Icon, color }: ServiceIcon) {
  return (
    <span
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105"
      style={{ borderColor: `${color}26`, background: `linear-gradient(145deg, ${color}0d, ${color}24)` }}
    >
      <Icon className="h-5 w-5" style={{ color }} aria-hidden="true" />
    </span>
  );
}
