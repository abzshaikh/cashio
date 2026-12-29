import { createContext, useContext, useId, type FormEventHandler, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import { IconAction } from './IconAction';
import { formatRelative } from '../../utils/formatDate';
import type { FormDraft } from '../../hooks/useFormDraft';

interface SlideOverContextValue {
  titleId: string;
  onClose: () => void;
}
const SlideOverContext = createContext<SlideOverContextValue | null>(null);

function useSlideOver(): SlideOverContextValue {
  const ctx = useContext(SlideOverContext);
  if (!ctx) throw new Error('SlideOver parts must be used inside a SlideOver');
  return ctx;
}

interface SlideOverProps {
  open: boolean;
  /** Escape, the close button, and clicking outside. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * A panel from the right edge for adding, editing or inspecting one record
 * without leaving the page behind it. Full width on a phone. Focus is kept
 * inside while it's open and goes back to whatever opened it afterwards.
 */
export function SlideOver({ open, onClose, children }: SlideOverProps) {
  const titleId = useId();
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          sx: {
            width: { xs: '100%', sm: 480 },
            borderLeft: { xs: 0, sm: 1 },
            borderColor: 'divider',
            boxShadow: 'none',
          },
        },
      }}
    >
      <SlideOverContext.Provider value={{ titleId, onClose }}>{children}</SlideOverContext.Provider>
    </Drawer>
  );
}

export function SlideOverHeader({ title, description }: { title: string; description?: string }) {
  const { titleId, onClose } = useSlideOver();
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        px: { xs: 2, sm: 3 },
        py: 2,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0, py: 1 }}>
        <Typography id={titleId} variant="h3" component="h2">
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </Box>
      <IconAction label="Close panel" onClick={onClose} sx={{ mr: -1 }}>
        <CloseOutlinedIcon />
      </IconAction>
    </Box>
  );
}

export function SlideOverBody({ children }: { children: ReactNode }) {
  return <Box sx={{ flex: 1, overflowY: 'auto', px: { xs: 2, sm: 3 }, py: 3 }}>{children}</Box>;
}

export function SlideOverFooter({ children }: { children: ReactNode }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        justifyContent: 'flex-end',
        px: { xs: 2, sm: 3 },
        py: 2,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      {children}
    </Stack>
  );
}

interface SlideOverFormProps {
  title: string;
  description?: string;
  /** Unique per form; ties the footer's button to the fields above it. */
  formId: string;
  /** Verb first, naming the thing: "Add account", "Save changes". */
  submitLabel: string;
  submitting: boolean;
  error?: string | null;
  draft?: FormDraft;
  onSubmit: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
}

/** The frame every add/edit form shares: heading, fields, sticky footer. */
export function SlideOverForm({
  title,
  description,
  formId,
  submitLabel,
  submitting,
  error,
  draft,
  onSubmit,
  children,
}: SlideOverFormProps) {
  const { onClose } = useSlideOver();

  // Cancel is a decision to drop the entry. Escape, the close button and an
  // outside click aren't, so those leave the draft in place.
  const handleCancel = () => {
    draft?.clear();
    onClose();
  };

  return (
    <>
      <SlideOverHeader title={title} description={description} />
      <SlideOverBody>
        <Stack component="form" id={formId} spacing={2.5} onSubmit={onSubmit} noValidate>
          {draft?.restoredAt != null && (
            <Alert
              severity="info"
              icon={false}
              action={
                <Button color="inherit" size="small" onClick={draft.discard}>
                  Discard draft
                </Button>
              }
            >
              Draft restored. Last edited {formatRelative(new Date(draft.restoredAt).toISOString())}.
            </Alert>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {children}
        </Stack>
      </SlideOverBody>
      <SlideOverFooter>
        <Button variant="outlined" onClick={handleCancel}>
          Cancel
        </Button>
        <Button type="submit" form={formId} variant="contained" loading={submitting}>
          {submitLabel}
        </Button>
      </SlideOverFooter>
    </>
  );
}
