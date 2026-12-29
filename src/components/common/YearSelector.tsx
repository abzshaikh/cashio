import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ChevronLeftOutlinedIcon from '@mui/icons-material/ChevronLeftOutlined';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import { IconAction } from './IconAction';

interface YearSelectorProps {
  /** Display label, e.g. "2026". */
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  /** Disables the "Next year" button — used to stop navigation past the
   * current year. */
  nextDisabled: boolean;
}

/**
 * The year-scoped sibling of `MonthSelector.tsx` (paired with
 * `hooks/useYearNavigation.ts`) for Phase 23's Yearly Summary page — same
 * control and behavior, one calendar tier up.
 */
export function YearSelector({ label, onPrevious, onNext, nextDisabled }: YearSelectorProps) {
  return (
    <Box
      role="group"
      aria-label="Year"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
      }}
    >
      <IconAction label="Show previous year" onClick={onPrevious}>
        <ChevronLeftOutlinedIcon />
      </IconAction>
      <Typography
        variant="body2"
        component="p"
        aria-live="polite"
        sx={{ minWidth: 64, textAlign: 'center', fontWeight: 500 }}
      >
        {label}
      </Typography>
      <IconAction label="Show next year" onClick={onNext} disabled={nextDisabled}>
        <ChevronRightOutlinedIcon />
      </IconAction>
    </Box>
  );
}
