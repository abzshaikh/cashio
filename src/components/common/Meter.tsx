import LinearProgress from '@mui/material/LinearProgress';

interface MeterProps {
  /** 0 to 1; anything past 1 draws as full. */
  value: number;
  /** Any palette colour path. */
  color?: string;
  /** What is being measured, for screen readers. */
  label: string;
}

export function Meter({ value, color = 'primary.main', label }: MeterProps) {
  return (
    <LinearProgress
      variant="determinate"
      aria-label={label}
      value={Math.max(0, Math.min(value, 1)) * 100}
      sx={{
        height: 6,
        borderRadius: 3,
        bgcolor: 'surfaceMuted',
        '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 3 },
      }}
    />
  );
}
