import type { CSSProperties } from "react";

export type PatternName =
  | "znak" | "kovanica" | "ulaznice" | "ritam" // used in the app
  | "mreza" | "mozaik" | "vrtuljak" | "veliki-znak"; // spare

type Props = {
  name: PatternName;
  /** Surface under the pattern. "page" follows the light/dark theme. */
  on?: "page" | "orange" | "navy";
  /** Fixed to the viewport. Render it outside any framer-motion wrapper. */
  fixed?: boolean;
  /** Quieter, for pages with text directly on the pattern. */
  soft?: boolean;
  className?: string;
  style?: CSSProperties;
};

export function Pattern({ name, on = "page", fixed, soft, className, style }: Props) {
  const classes = [
    "ff-pattern",
    `ff-${name}`,
    on !== "page" && `ff-on-${on}`,
    fixed && "ff-pattern-page",
    soft && "ff-soft",
    className,
  ].filter(Boolean).join(" ");

  return <div aria-hidden="true" className={classes} style={style} />;
}
