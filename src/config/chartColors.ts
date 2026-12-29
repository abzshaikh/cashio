import type { Theme } from '@mui/material/styles';

/** Shared look for every chart axis and grid: solid hairlines, 12px ticks in
 * the secondary ink, no axis lines competing with the data. */
export function chartAxisProps(theme: Theme) {
  return {
    tick: { fontSize: 12, fill: theme.palette.text.secondary },
    tickLine: false,
    axisLine: { stroke: theme.palette.divider },
  } as const;
}
