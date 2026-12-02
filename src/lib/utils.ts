import type { CSSProperties } from "react";

/** Sets the `--d` CSS variable used for staggered reveal delays. */
export const delay = (value: string) => ({ "--d": value }) as CSSProperties;
