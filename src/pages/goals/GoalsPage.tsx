import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import Paper from '@mui/material/Paper';
import { RecordList } from '../../components/common/RecordList';
import { SummaryLine } from '../../components/common/SummaryLine';
import { savingsGoalCategoryMeta } from '../../config/savingsGoalCategories';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { CurrencyText } from '../../components/common/CurrencyText';
import { GoalCard } from '../../components/goals/GoalCard';
import { GoalFormDialog } from '../../components/goals/GoalFormDialog';
import { ContributionFormDialog } from '../../components/goals/ContributionFormDialog';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import {
  createGoalContribution,
  createSavingsGoal,
  deleteGoalContribution,
  deleteSavingsGoal,
  subscribeToGoalContributions,
  subscribeToSavingsGoals,
  updateSavingsGoal,
} from '../../services/goalService';
import { getGoalProgress } from '../../utils/goalCalculations';
import { parseDateOnly } from '../../utils/formatDate';
import { toMajorUnits } from '../../utils/money';
import type { SavingsGoalFormValues } from '../../schemas/savingsGoalSchemas';
import type { GoalContributionFormValues } from '../../schemas/goalContributionSchemas';
import type { SavingsGoal } from '../../types/savingsGoal';
import type { GoalContribution } from '../../types/goalContribution';
import { getActionErrorMessage } from '../../utils/errorMessages';

export function GoalsPage() {
  const { user, profile } = useAuth();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();

  const [goals, setGoals] = useState<SavingsGoal[] | null>(null);
  const [contributions, setContributions] = useState<GoalContribution[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [contributionGoal, setContributionGoal] = useState<SavingsGoal | null>(null);

  useEffect(() => {
    if (!user) return;
    setGoals(null);
    setContributions(null);
    setLoadError(null);

    const unsubscribeGoals = subscribeToSavingsGoals(
      user.uid,
      (data) => setGoals(data),
      (error) => setLoadError(error),
    );
    const unsubscribeContributions = subscribeToGoalContributions(
      user.uid,
      (data) => setContributions(data),
      (error) => setLoadError(error),
    );
    return () => {
      unsubscribeGoals();
      unsubscribeContributions();
    };
    // reloadKey lets the "Try again" button force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reloadKey]);

  const totals = useMemo(() => {
    if (!goals) return { saved: 0, target: 0, completed: 0 };
    return goals.reduce(
      (acc, goal) => {
        const progress = getGoalProgress(goal, contributions ?? []);
        return {
          saved: acc.saved + progress.currentAmount,
          target: acc.target + goal.targetAmount,
          completed: acc.completed + (progress.isCompleted ? 1 : 0),
        };
      },
      { saved: 0, target: 0, completed: 0 },
    );
  }, [goals, contributions]);

  const openCreateDialog = () => {
    setEditingGoal(null);
    setGoalDialogOpen(true);
  };

  const openEditDialog = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalDialogOpen(true);
  };

  const closeGoalDialog = () => setGoalDialogOpen(false);

  const handleSubmitGoal = async (values: SavingsGoalFormValues) => {
    if (!user) return;
    if (editingGoal) {
      await updateSavingsGoal(editingGoal.id, values);
      success('Goal updated');
    } else {
      await createSavingsGoal(user.uid, values);
      success('Goal added');
    }
    setGoalDialogOpen(false);
  };

  const handleDeleteGoal = async (goal: SavingsGoal) => {
    if (!user) return;
    const confirmed = await confirm({
      title: `Delete goal “${goal.name}”?`,
      message: 'The goal and every contribution recorded against it are removed for good.',
      confirmLabel: 'Delete goal',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteSavingsGoal(user.uid, goal.id);
      success('Goal deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete goal. Check your connection and try again.'));
    }
  };

  const handleSubmitContribution = async (values: GoalContributionFormValues) => {
    if (!user || !contributionGoal) return;
    await createGoalContribution(user.uid, { ...values, goalId: contributionGoal.id });
    success('Contribution added');
    setContributionGoal(null);
  };

  const handleDeleteContribution = async (contribution: GoalContribution) => {
    const confirmed = await confirm({
      title: `Delete contribution of ${formatCurrency(contribution.amount, { currency: profile?.currency })} on ${formatDate(contribution.date)}?`,
      message: 'It no longer counts towards the goal. This can’t be undone.',
      confirmLabel: 'Delete contribution',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteGoalContribution(contribution.id);
      success('Contribution deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete contribution. Check your connection and try again.'));
    }
  };

  const initialFormValues: SavingsGoalFormValues | undefined = editingGoal
    ? {
        name: editingGoal.name,
        category: editingGoal.category,
        targetAmount: toMajorUnits(editingGoal.targetAmount),
        hasTargetDate: editingGoal.targetDate !== null,
        targetDate: editingGoal.targetDate ? parseDateOnly(editingGoal.targetDate) : null,
        notes: editingGoal.notes,
      }
    : undefined;

  const currency = profile?.currency ?? 'INR';

  const isLoaded = goals !== null && contributions !== null;

  return (
    <Box>
      <PageHeader
        title="Goals"
        subtitle="Things you’re saving for, and how far along each one is."
        actions={
          <Button variant="contained" startIcon={<AddOutlinedIcon />} onClick={openCreateDialog}>
            Add goal
          </Button>
        }
        meta={
          isLoaded && goals.length > 0 ? (
            <SummaryLine
              items={[
                { label: 'Total saved', value: <CurrencyText amount={totals.saved} currency={currency} /> },
                { label: 'Total target', value: <CurrencyText amount={totals.target} currency={currency} /> },
                { label: 'Goals completed', value: `${totals.completed} / ${goals.length}` },
              ]}
            />
          ) : undefined
        }
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && !isLoaded && <LoadingState message="Loading goals" />}

      {!loadError && isLoaded && goals.length === 0 && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<FlagOutlinedIcon fontSize="inherit" />}
            title="No goals yet"
            description="Set a target for an emergency fund, a trip or a big purchase, then add money towards it as you save."
            actionLabel="Add goal"
            onAction={openCreateDialog}
          />
        </Paper>
      )}

      {!loadError && isLoaded && goals.length > 0 && (
        <RecordList
          items={goals}
          getKey={(goal) => goal.id}
          getSearchText={(goal) => `${goal.name} ${savingsGoalCategoryMeta[goal.category]?.label ?? ''} ${goal.notes}`}
          searchLabel="Search goals"
          noun="goals"
          renderItem={(goal) => (
            <GoalCard
              goal={goal}
              contributions={contributions}
              currency={currency}
              onEdit={openEditDialog}
              onDelete={handleDeleteGoal}
              onAddContribution={setContributionGoal}
              onDeleteContribution={handleDeleteContribution}
            />
          )}
        />
      )}

      <GoalFormDialog
        open={goalDialogOpen}
        mode={editingGoal ? 'edit' : 'create'}
        initialValues={initialFormValues}
        onClose={closeGoalDialog}
        onSubmit={handleSubmitGoal}
      />

      <ContributionFormDialog
        open={contributionGoal !== null}
        goalName={contributionGoal?.name ?? ''}
        onClose={() => setContributionGoal(null)}
        onSubmit={handleSubmitContribution}
      />
    </Box>
  );
}
