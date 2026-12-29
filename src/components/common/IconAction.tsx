import Box from '@mui/material/Box';
import IconButton, { type IconButtonProps } from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';

type IconActionProps = Omit<IconButtonProps, 'aria-label' | 'title'> & {
  /** Verb-first. Shown as the tooltip on hover and keyboard focus. */
  label: string;
  /** The accessible name, when it should say more than the tooltip (which
   * row this acts on, for instance). Defaults to `label`. */
  ariaLabel?: string;
};

/** An icon-only button that always comes with its name. */
export function IconAction({ label, ariaLabel, disabled, ...rest }: IconActionProps) {
  return (
    <Tooltip title={label} describeChild>
      {/* A disabled button fires no events, so the tooltip listens on a
          wrapper. It's always there: adding it only when disabled would
          remount the button, and drop keyboard focus, on every change. */}
      <Box component="span" sx={{ display: 'inline-flex', flexShrink: 0 }}>
        <IconButton aria-label={ariaLabel ?? label} disabled={disabled} {...rest} />
      </Box>
    </Tooltip>
  );
}
