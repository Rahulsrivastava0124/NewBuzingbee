// Types for the React Bits Lanyard (plain JS component). Every prop is optional.
import type { CSSProperties } from "react";

export type LanyardProps = {
  frontImage?: string;
  backImage?: string;
  imageFit?: "cover" | "contain";
  cardColor?: string;
  orientation?: "portrait" | "landscape";
  finish?: string;
  cornerRadius?: number;
  size?: number;
  anchor?: string;
  strapLength?: number;
  strapImage?: string;
  strapColor?: string;
  strapWidth?: number;
  metal?: string;
  gravity?: number;
  damping?: number;
  elasticity?: number;
  breeze?: number;
  interactive?: boolean;
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
  /** change this number to flip the card */
  flipKey?: number;
};

declare function Lanyard(props: LanyardProps): JSX.Element;
export default Lanyard;
