import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Meter } from './Meter';

interface PasswordStrengthMeterProps {
  password: string;
}

function scorePassword(password: string): number {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4);
}

const LABELS = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
const COLORS: Array<'error' | 'warning' | 'info' | 'success'> = [
  'error',
  'error',
  'warning',
  'info',
  'success',
];

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  if (!password) return null;
  const score = scorePassword(password);

  return (
    <Box>
      <Meter value={score / 4} color={`${COLORS[score]}.main`} label="Password strength" />
      <Typography variant="caption" color="textSecondary">
        {LABELS[score]}
      </Typography>
    </Box>
  );
}
