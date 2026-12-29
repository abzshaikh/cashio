import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ChevronLeftOutlinedIcon from '@mui/icons-material/ChevronLeftOutlined';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import { IconAction } from './IconAction';

interface MonthSelectorProps {
  /** Display label, e.g. "February 2026". */
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  /** Disables the "Next month" button — every consumer so far uses this to
   * stop navigation past the current month. */
  nextDisabled: boolean;
}

/**
 * The prev/next-month picker Phase 12's Reports page introduced, extracted
 * here (paired with `hooks/useMonthNavigation.ts`) so Phase 22's Monthly
 * Summary page shares the exact same control, behavior, and aria-labels
 * instead of re-implementing them — any future page that pages through
 * calendar months can reuse this too.
 */
export function MonthSelector({ label, onPrevious, onNext, nextDisabled }: MonthSelectorProps) {
  return (
    <Box
      role="group"
      aria-label="Month"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
      }}
    >
      <IconAction label="Show previous month" onClick={onPrevious}>
        <ChevronLeftOutlinedIcon />
      </IconAction>
      <Typography
        variant="body2"
        component="p"
        aria-live="polite"
        sx={{ minWidth: 144, textAlign: 'center', fontWeight: 500 }}
      >
        {label}
      </Typography>
      <IconAction label="Show next month" onClick={onNext} disabled={nextDisabled}>
        <ChevronRightOutlinedIcon />
      </IconAction>
    </Box>
  );
}
