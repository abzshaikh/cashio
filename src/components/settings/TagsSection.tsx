import { useMemo, useState } from 'react';
import Button from '@mui/material/Button';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import Box from '@mui/material/Box';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { IconAction } from '../common/IconAction';
import { SkeletonRows } from '../common/LoadingState';
import { Panel } from '../common/Panel';
import { RecordName } from '../common/RecordName';
import { TagSwatch } from '../common/TagLabel';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';
import { TagFormDialog } from './TagFormDialog';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import { useTags } from '../../hooks/useTags';
import { createTag, deleteTag, updateTag } from '../../services/tagService';
import type { TagFormValues } from '../../schemas/tagSchemas';
import type { Tag } from '../../types/tag';
import { getActionErrorMessage } from '../../utils/errorMessages';

type TagDialogState = { mode: 'create' } | { mode: 'edit'; tag: Tag } | null;

export function TagsSection() {
  const { user } = useAuth();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();
  const { tags, error: loadError, reload } = useTags();

  const [tagDialog, setTagDialog] = useState<TagDialogState>(null);

  const existingSlugs = useMemo(() => (tags ?? []).map((t) => t.slug), [tags]);

  const handleSubmit = async (values: TagFormValues) => {
    if (!user) return;
    if (tagDialog?.mode === 'edit') {
      await updateTag(tagDialog.tag.id, values);
      success('Tag updated');
    } else {
      await createTag(user.uid, existingSlugs, values);
      success('Tag added');
    }
    setTagDialog(null);
  };

  const handleDelete = async (tag: Tag) => {
    const confirmed = await confirm({
      title: `Delete tag “${tag.name}”?`,
      message:
        'The tag is removed for good. Transactions already tagged with it keep the name, but you can’t pick it for new ones.',
      confirmLabel: 'Delete tag',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteTag(tag.id);
      success('Tag deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete tag. Check your connection and try again.'));
    }
  };

  return (
    <Panel
      title="Tags"
      description="Labels that cut across categories and accounts, like “Reimbursable” or “Goa trip”."
      flush
      action={
        <Button variant="outlined" size="small" startIcon={<AddOutlinedIcon />} onClick={() => setTagDialog({ mode: 'create' })}>
          Add tag
        </Button>
      }
    >
      {loadError && <ErrorState error={loadError} onRetry={reload} />}
      {!loadError && tags === null && <SkeletonRows rows={3} />}
      {!loadError && tags !== null && tags.length === 0 && (
        <EmptyState
          icon={<LocalOfferOutlinedIcon fontSize="inherit" />}
          title="No tags yet"
          description="Tag transactions to find everything for one trip, client or project in a single search."
          actionLabel="Add tag"
          onAction={() => setTagDialog({ mode: 'create' })}
        />
      )}
      {!loadError && tags !== null && tags.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {tags.map((tag) => (
            <Box
              component="li"
              key={tag.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                pl: { xs: 2, sm: 3 },
                pr: 1.5,
                minHeight: 56,
                '& + &': { borderTop: 1, borderColor: 'divider' },
              }}
            >
              <TagSwatch color={tag.color} size={12} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <RecordName name={tag.name} onOpen={() => setTagDialog({ mode: 'edit', tag })} />
              </Box>
              <IconAction
                label="Delete tag"
                ariaLabel={`Delete tag ${tag.name}`}
                size="small"
                onClick={() => handleDelete(tag)}
              >
                <DeleteOutlineOutlinedIcon fontSize="small" />
              </IconAction>
            </Box>
          ))}
        </Box>
      )}

      <TagFormDialog
        open={tagDialog !== null}
        mode={tagDialog?.mode ?? 'create'}
        initialValues={
          tagDialog?.mode === 'edit' ? { name: tagDialog.tag.name, color: tagDialog.tag.color } : undefined
        }
        onClose={() => setTagDialog(null)}
        onSubmit={handleSubmit}
      />
    </Panel>
  );
}
