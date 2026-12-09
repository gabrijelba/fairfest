import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");

/** Manifest and the viewport meta tag cannot read CSS variables, so they take the hex from globals.css. */
function cssColor(name: string) {
  const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{3,8})`));
  const value = match?.[1];
  if (!value) throw new Error(`Missing ${name} in app/globals.css`);
  return value;
}

export const themeColor = cssColor("--primary");
export const backgroundColor = cssColor("--background");
