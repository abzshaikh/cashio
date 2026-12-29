import Link from '@mui/material/Link';
import { TOUCH } from '../../theme/theme';

interface RecordNameProps {
  name: string;
  /** What pressing the name does, for screen readers: "Edit". */
  verb?: string;
  onOpen: () => void;
}

/** A record's name, doubling as the way into it. */
export function RecordName({ name, verb = 'Edit', onOpen }: RecordNameProps) {
  return (
    <Link
      component="button"
      type="button"
      onClick={onOpen}
      aria-label={`${verb} ${name}`}
      sx={{
        typography: 'body1',
        fontWeight: 500,
        textAlign: 'left',
        maxWidth: '100%',
        overflowWrap: 'anywhere',
        display: 'block',
        // A finger-sized target around the text, without moving anything.
        position: 'relative',
        [TOUCH]: { minWidth: 44, '&::after': { content: '""', position: 'absolute', inset: '-10px 0' } },
      }}
    >
      {name}
    </Link>
  );
}
