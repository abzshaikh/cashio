import { useId, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { IconAction } from '../common/IconAction';
import { InlineAdd } from '../common/InlineAdd';
import { InlineName } from '../common/InlineName';
import { SkeletonRows } from '../common/LoadingState';
import { Panel } from '../common/Panel';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import {
  addExpenseSubcategory,
  createExpenseCategory,
  deleteExpenseCategory,
  removeExpenseSubcategory,
  renameExpenseCategory,
  renameExpenseSubcategory,
} from '../../services/categoryService';
import type { ExpenseCategoryRecord, ExpenseSubcategoryRecord } from '../../types/category';
import { getActionErrorMessage } from '../../utils/errorMessages';

const NAME_MAX_LENGTH = 60;

interface CategoryRowProps {
  category: ExpenseCategoryRecord;
  onRename: (category: ExpenseCategoryRecord, name: string) => Promise<unknown>;
  onDelete: (category: ExpenseCategoryRecord) => void;
  onAddSubcategory: (category: ExpenseCategoryRecord, name: string) => Promise<boolean>;
  onRenameSubcategory: (
    category: ExpenseCategoryRecord,
    subcategory: ExpenseSubcategoryRecord,
    name: string,
  ) => Promise<unknown>;
  onDeleteSubcategory: (category: ExpenseCategoryRecord, subcategory: ExpenseSubcategoryRecord) => void;
}

function CategoryRow({
  category,
  onRename,
  onDelete,
  onAddSubcategory,
  onRenameSubcategory,
  onDeleteSubcategory,
}: CategoryRowProps) {
  const [expanded, setExpanded] = useState(false);
  const regionId = useId();
  const count = category.subcategories.length;

  return (
    <Box component="li" sx={{ '& + &': { borderTop: 1, borderColor: 'divider' } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: { xs: 2, sm: 3 }, pr: 1.5, minHeight: 56 }}>
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', fontWeight: 500 }}>
          <InlineName
            value={category.name}
            label="Category name"
            maxLength={NAME_MAX_LENGTH}
            onSave={(name) => onRename(category, name)}
          />
        </Box>
        <Button
          size="small"
          aria-expanded={expanded}
          aria-controls={regionId}
          aria-label={`${count} ${count === 1 ? 'subcategory' : 'subcategories'} in ${category.name}`}
          endIcon={
            <ExpandMoreOutlinedIcon
              sx={{ transition: 'transform 150ms ease', transform: expanded ? 'rotate(180deg)' : 'none' }}
            />
          }
          onClick={() => setExpanded((prev) => !prev)}
        >
          {count}
          {/* The full words don't leave room for the name on a phone. */}
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' }, whiteSpace: 'pre' }}>
            {count === 1 ? ' subcategory' : ' subcategories'}
          </Box>
        </Button>
        <IconAction
          label="Delete category"
          ariaLabel={`Delete category ${category.name}`}
          size="small"
          onClick={() => onDelete(category)}
        >
          <DeleteOutlineOutlinedIcon fontSize="small" />
        </IconAction>
      </Box>
      <Box id={regionId}>
        {expanded && (
          <Box sx={{ pl: { xs: 4, sm: 6 }, pr: 1.5, pb: 2 }}>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, mb: 1.5, p: 0 }}>
              {category.subcategories.map((subcategory) => (
                <Box component="li" key={subcategory.slug} sx={{ display: 'flex', alignItems: 'center', minHeight: 40 }}>
                  <InlineName
                    value={subcategory.name}
                    label="Subcategory name"
                    maxLength={NAME_MAX_LENGTH}
                    onSave={(name) => onRenameSubcategory(category, subcategory, name)}
                  />
                  <IconAction
                    label="Delete subcategory"
                    ariaLabel={`Delete subcategory ${subcategory.name}`}
                    size="small"
                    onClick={() => onDeleteSubcategory(category, subcategory)}
                  >
                    <DeleteOutlineOutlinedIcon fontSize="small" />
                  </IconAction>
                </Box>
              ))}
            </Box>
            <InlineAdd
              label="New subcategory"
              ariaLabel={`New subcategory in ${category.name}`}
              actionLabel="Add subcategory"
              emptyMessage="Enter a subcategory name"
              maxLength={NAME_MAX_LENGTH}
              onAdd={(name) => onAddSubcategory(category, name)}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** Names are edited where they sit and added at the foot of the list, since
 * a category is only ever a name. */
export function CategoriesSection() {
  const { user } = useAuth();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();
  const { categories, error: loadError, reload } = useExpenseCategories();

  const existingSlugs = useMemo(() => (categories ?? []).map((c) => c.slug), [categories]);

  /** Runs a change, says how it went, and resolves to whether it worked. */
  const run = async (action: () => Promise<unknown>, done: string, failed: string): Promise<boolean> => {
    try {
      await action();
      success(done);
      return true;
    } catch (error) {
      notifyError(getActionErrorMessage(error, `${failed} Check your connection and try again.`));
      return false;
    }
  };

  const handleAdd = (name: string) => {
    if (!user) return Promise.resolve(false);
    return run(
      () => createExpenseCategory(user.uid, existingSlugs, name),
      'Category added',
      'We couldn’t add the category.',
    );
  };

  const handleRename = (category: ExpenseCategoryRecord, name: string) =>
    run(() => renameExpenseCategory(category.id, name), 'Category renamed', 'We couldn’t rename the category.');

  const handleDeleteCategory = async (category: ExpenseCategoryRecord) => {
    const confirmed = await confirm({
      title: `Delete category “${category.name}”?`,
      message:
        'The category and its subcategories are removed for good. Transactions already under it keep the name, but you can’t pick it for new ones.',
      confirmLabel: 'Delete category',
      destructive: true,
    });
    if (!confirmed) return;
    await run(() => deleteExpenseCategory(category.id), 'Category deleted', 'We couldn’t delete the category.');
  };

  const handleAddSubcategory = (category: ExpenseCategoryRecord, name: string) =>
    run(() => addExpenseSubcategory(category, name), 'Subcategory added', 'We couldn’t add the subcategory.');

  const handleRenameSubcategory = (
    category: ExpenseCategoryRecord,
    subcategory: ExpenseSubcategoryRecord,
    name: string,
  ) =>
    run(
      () => renameExpenseSubcategory(category, subcategory.slug, name),
      'Subcategory renamed',
      'We couldn’t rename the subcategory.',
    );

  const handleDeleteSubcategory = async (
    category: ExpenseCategoryRecord,
    subcategory: ExpenseSubcategoryRecord,
  ) => {
    const confirmed = await confirm({
      title: `Delete subcategory “${subcategory.name}”?`,
      message: `It’s removed from ${category.name} for good. Transactions already under it keep the name.`,
      confirmLabel: 'Delete subcategory',
      destructive: true,
    });
    if (!confirmed) return;
    await run(
      () => removeExpenseSubcategory(category, subcategory.slug),
      'Subcategory deleted',
      'We couldn’t delete the subcategory.',
    );
  };

  return (
    <Panel title="Expense categories" description="What your spending is grouped under. Select a name to change it." flush>
      {loadError && <ErrorState error={loadError} onRetry={reload} />}
      {!loadError && categories === null && <SkeletonRows />}
      {!loadError && categories !== null && categories.length === 0 && (
        <EmptyState
          title="Setting up your categories"
          description="The starting set is being created. This takes a moment."
        />
      )}
      {!loadError && categories !== null && categories.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              onRename={handleRename}
              onDelete={handleDeleteCategory}
              onAddSubcategory={handleAddSubcategory}
              onRenameSubcategory={handleRenameSubcategory}
              onDeleteSubcategory={handleDeleteSubcategory}
            />
          ))}
        </Box>
      )}
      {!loadError && categories !== null && (
        <Box sx={{ px: { xs: 2, sm: 3 }, py: 2, borderTop: 1, borderColor: 'divider' }}>
          <InlineAdd
            label="New category"
            actionLabel="Add category"
            emptyMessage="Enter a category name"
            maxLength={NAME_MAX_LENGTH}
            onAdd={handleAdd}
          />
        </Box>
      )}
    </Panel>
  );
}
