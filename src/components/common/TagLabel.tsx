import Box from '@mui/material/Box';
import type { TagColor } from '../../types/tag';

/**
 * What each stored tag colour looks like. The stored values are MUI palette
 * names for historical reasons, but the picker calls them Blue, Purple,
 * Teal and so on, so they're drawn as exactly that rather than following
 * whatever the theme's primary colour happens to be.
 */
const TAG_SWATCHES: Record<TagColor, string> = {
  default: '#7d8a84',
  primary: '#3b78c9',
  secondary: '#8b5fc7',
  success: '#2f9e6e',
  error: '#d1483b',
  warning: '#d07a1c',
  info: '#1f94a3',
};

export function TagSwatch({ color, size = 8 }: { color: TagColor; size?: number }) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        width: size,
        height: size,
        borderRadius: 0.25,
        bgcolor: TAG_SWATCHES[color] ?? TAG_SWATCHES.default,
        flexShrink: 0,
      }}
    />
  );
}

export function TagLabel({ label, color }: { label: string; color: TagColor }) {
  return (
    <Box
      component="span"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, typography: 'body2', whiteSpace: 'nowrap' }}
    >
      <TagSwatch color={color} />
      {label}
    </Box>
  );
}
