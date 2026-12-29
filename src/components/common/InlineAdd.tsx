import { useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';

interface InlineAddProps {
  label: string;
  /** Says more than the label when several of these are on the page. */
  ariaLabel?: string;
  /** Verb first: "Add category". */
  actionLabel: string;
  /** Shown when the button is pressed with nothing typed. */
  emptyMessage: string;
  maxLength: number;
  /** Resolves to whether it worked, so a failed name isn't thrown away. */
  onAdd: (name: string) => Promise<boolean>;
}

/** One field and one button at the foot of a list, for adding to it. */
export function InlineAdd({ label, ariaLabel, actionLabel, emptyMessage, maxLength, onAdd }: InlineAddProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(emptyMessage);
      return;
    }
    setSaving(true);
    try {
      if (await onAdd(trimmed)) setName('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'flex', gap: 1, maxWidth: 480 }}>
      <TextField
        label={label}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError(null);
        }}
        error={Boolean(error)}
        helperText={error}
        fullWidth
        slotProps={{ htmlInput: { maxLength, 'aria-label': ariaLabel } }}
      />
      {/* Lines the button up with the box, under the label. */}
      <Button type="submit" variant="outlined" loading={saving} sx={{ mt: '25px', flexShrink: 0, alignSelf: 'flex-start' }}>
        {actionLabel}
      </Button>
    </Box>
  );
}
