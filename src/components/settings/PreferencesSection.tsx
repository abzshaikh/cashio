import { useEffect } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { Panel } from '../common/Panel';
import { FormSelect, type FormSelectOption } from '../common/form/FormSelect';
import { FormTextField } from '../common/form/FormTextField';
import { useSettings } from '../../context/SettingsContext';
import { useAccounts } from '../../hooks/useAccounts';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { useNotification } from '../../context/NotificationContext';
import {
  settingsFormSchema,
  toSettingsFormValues,
  fromSettingsFormValues,
  type SettingsFormValues,
} from '../../schemas/settingsSchemas';
import { budgetPeriodOptions } from '../../config/budgetPeriods';
import { toCategoryOptions } from '../../utils/expenseCategoryLookup';
import { getActionErrorMessage } from '../../utils/errorMessages';

const NO_DEFAULT_OPTION: FormSelectOption = { value: '', label: 'No default' };

/** Defaults for new entries. Which insights notify lives in its own section,
 * since those switches save themselves. */
export function PreferencesSection() {
  const { settings, updateSettings } = useSettings();
  const { accounts } = useAccounts();
  const { categories } = useExpenseCategories();
  const { success, info, error: notifyError } = useNotification();

  const accountOptions: FormSelectOption[] = [
    NO_DEFAULT_OPTION,
    ...(accounts ?? []).map((account) => ({ value: account.id, label: account.name })),
  ];
  const categoryOptions: FormSelectOption[] = [NO_DEFAULT_OPTION, ...toCategoryOptions(categories ?? [])];

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm<SettingsFormValues>({
    mode: 'onTouched',
    // See the matching comment in BudgetFormDialog.tsx/ExpenseFormDialog.tsx
    // — zod v4's z.coerce.number() has an `unknown` input type that doesn't
    // quite fit a plain Resolver<SettingsFormValues>. The coercion still
    // happens correctly at runtime.
    resolver: zodResolver(settingsFormSchema) as Resolver<SettingsFormValues>,
    defaultValues: toSettingsFormValues(settings),
  });

  // Re-sync the form whenever a fresh settings snapshot arrives (initial
  // load, or another tab/device saving a change) — same "reset on load"
  // shape `ProfileSection` already uses for the profile document.
  useEffect(() => {
    reset(toSettingsFormValues(settings));
  }, [settings, reset]);

  const onSubmit = async (values: SettingsFormValues) => {
    if (!isDirty) {
      info('Nothing to save. No preferences were changed.');
      return;
    }
    try {
      await updateSettings(fromSettingsFormValues(values, settings));
      success('Preferences updated');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t update preferences. Check your connection and try again.'));
    }
  };

  return (
    <Panel title="Preferences" description="What new budgets and transactions start with.">
      <Stack component="form" spacing={4} onSubmit={handleSubmit(onSubmit)} noValidate sx={{ maxWidth: 640 }}>
        <Stack spacing={2.5}>
          <Typography variant="h4" component="h3">
            New transactions
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormSelect
              name="defaultAccountId"
              control={control}
              label="Default account"
              options={accountOptions}
              displayEmpty
              helperText="With no default, the account you used last is picked."
            />
            <FormSelect
              name="defaultCategoryId"
              control={control}
              label="Default expense category"
              options={categoryOptions}
              displayEmpty
            />
          </Stack>
        </Stack>

        <Stack spacing={2.5}>
          <Typography variant="h4" component="h3">
            New budgets
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormSelect name="defaultBudgetPeriod" control={control} label="Period" options={budgetPeriodOptions} />
            <FormTextField
              name="defaultBudgetWarningThreshold"
              control={control}
              label="Warn at (% spent)"
              type="number"
            />
            <FormTextField
              name="defaultBudgetOverThreshold"
              control={control}
              label="Over budget at (% spent)"
              type="number"
            />
          </Stack>
        </Stack>

        <Box>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            Save preferences
          </Button>
        </Box>
      </Stack>
    </Panel>
  );
}
