import { useRef, useState, type KeyboardEvent } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import InputBase from '@mui/material/InputBase';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { TOUCH } from '../../theme/theme';

interface InlineNameProps {
  value: string;
  /** What's being named, e.g. "Category name". */
  label: string;
  maxLength: number;
  onSave: (next: string) => Promise<unknown>;
}

/**
 * A name that's edited where it sits. The text and the input share one box
 * of fixed height, so nothing around it moves. Enter or leaving the field
 * saves, Escape puts the old name back, and an empty name is never saved.
 */
export function InlineName({ value, label, maxLength, onSave }: InlineNameProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Enter and Escape both unmount the input, which also fires its blur.
  const settled = useRef(false);

  const start = () => {
    settled.current = false;
    setDraft(value);
  };

  const finish = async (save: boolean, returnFocus: boolean) => {
    if (settled.current) return;
    settled.current = true;
    const next = draft?.trim() ?? '';
    setDraft(null);
    if (returnFocus) requestAnimationFrame(() => triggerRef.current?.focus());
    if (save && next && next !== value) await onSave(next);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void finish(true, true);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      void finish(false, true);
    }
  };

  const box = {
    width: '100%',
    height: 36,
    [TOUCH]: { height: 44 },
    px: 1,
    ml: -1,
    border: 1,
    borderRadius: 1,
    typography: 'body2',
    fontWeight: 'inherit',
  } as const;

  return (
    <Box sx={{ height: 36, [TOUCH]: { height: 44 }, flex: 1, minWidth: 0 }}>
      {draft === null ? (
        <ButtonBase
          ref={triggerRef}
          onClick={start}
          aria-label={`Rename ${value}`}
          sx={{
            ...box,
            borderColor: 'transparent',
            justifyContent: 'flex-start',
            gap: 1,
            textAlign: 'left',
            cursor: 'text',
            '& svg': { fontSize: '1rem', color: 'text.secondary' },
            '&:hover': { borderColor: 'divider' },
          }}
        >
          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {value}
          </Box>
          <EditOutlinedIcon aria-hidden />
        </ButtonBase>
      ) : (
        <InputBase
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => void finish(true, false)}
          onFocus={(event) => event.target.select()}
          inputProps={{ 'aria-label': label, maxLength }}
          sx={{ ...box, borderColor: 'primary.main', bgcolor: 'background.paper', '& input': { p: 0 } }}
        />
      )}
    </Box>
  );
}
