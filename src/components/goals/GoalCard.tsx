import { useId, useState } from 'react';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { EntryHistory } from '../common/EntryHistory';
import { Meter } from '../common/Meter';
import { RecordHead } from '../common/RecordHead';
import { RowMenu } from '../common/RowMenu';
import { StatusLabel } from '../common/StatusLabel';
import { CurrencyText } from '../common/CurrencyText';
import { savingsGoalCategoryMeta } from '../../config/savingsGoalCategories';
import { getGoalProgress, type GoalStatus } from '../../utils/goalCalculations';
import { formatDate } from '../../utils/formatDate';
import { formatPercent } from '../../utils/formatCurrency';
import type { SavingsGoal } from '../../types/savingsGoal';
import type { GoalContribution } from '../../types/goalContribution';

interface GoalCardProps {
  goal: SavingsGoal;
  contributions: GoalContribution[];
  currency?: string;
  onEdit: (goal: SavingsGoal) => void;
  onDelete: (goal: SavingsGoal) => void;
  onAddContribution: (goal: SavingsGoal) => void;
  onDeleteContribution: (contribution: GoalContribution) => void;
}

const STATUS_LABELS: Record<GoalStatus, string> = {
  safe: 'On track',
  warning: 'Approaching deadline',
  nearLimit: 'Due soon',
  over: 'Past due',
};

/** A short, human line about the deadline — deliberately separate from the
 * status chip's short label, since this one carries the actual day count. */
function deadlineText(isCompleted: boolean, daysRemaining: number | null): string | null {
  if (isCompleted) return null;
  if (daysRemaining === null) return null;
  if (daysRemaining === 0) return 'Due today';
  if (daysRemaining > 0) return `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left`;
  const overdueBy = Math.abs(daysRemaining);
  return `${overdueBy} day${overdueBy === 1 ? '' : 's'} overdue`;
}

/** One savings goal as a list row, with its contributions behind a toggle. */
export function GoalCard({
  goal,
  contributions,
  currency,
  onEdit,
  onDelete,
  onAddContribution,
  onDeleteContribution,
}: GoalCardProps) {
  const [showHistory, setShowHistory] = useState(false);
  const historyId = useId();

  const { currentAmount, percentComplete, isCompleted, daysRemaining, status } = getGoalProgress(
    goal,
    contributions,
  );
  const goalContributions = contributions
    .filter((c) => c.goalId === goal.id)
    .slice() // getGoalContributionsTotal already reads this same filter; this
    // local copy is just for the history list's own display order.
    .sort((a, b) => b.date.localeCompare(a.date));

  const CategoryIcon = savingsGoalCategoryMeta[goal.category]?.icon;
  const deadline = deadlineText(isCompleted, daysRemaining);
  const statusColor = `status.${isCompleted ? 'safe' : status}`;

  return (
    <Box sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
      <RecordHead
        icon={CategoryIcon}
        name={goal.name}
        onOpen={() => onEdit(goal)}
        detail={
          <>
            <span>{savingsGoalCategoryMeta[goal.category]?.label ?? goal.category}</span>
            {' · '}
            <span>{goal.targetDate ? `Target: ${formatDate(goal.targetDate)}` : 'No target date'}</span>
          </>
        }
        value={<CurrencyText amount={currentAmount} currency={currency} />}
        valueDetail={
          <>
            of <CurrencyText amount={goal.targetAmount} currency={currency} />
          </>
        }
        menu={
          <RowMenu
            label={`Actions for ${goal.name}`}
            items={[
              { label: 'Edit goal', icon: EditOutlinedIcon, onSelect: () => onEdit(goal) },
              { label: 'Delete goal', icon: DeleteOutlineOutlinedIcon, onSelect: () => onDelete(goal), destructive: true },
            ]}
          />
        }
      />

      <Box sx={{ mt: 1.5, pl: { xs: 0, sm: 4.5 }, pr: { xs: 0, sm: 7 } }}>
        <Meter value={percentComplete} color={statusColor} label={`${goal.name} saved`} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 3, rowGap: 0.5, mt: 1 }}>
          <StatusLabel color={statusColor}>{isCompleted ? 'Goal reached' : STATUS_LABELS[status]}</StatusLabel>
          <Typography variant="body2" color="textSecondary">
            {formatPercent(percentComplete)} saved
          </Typography>
          {deadline && (
            <Typography variant="body2" color="textSecondary">
              {deadline}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          <Button size="small" variant="outlined" onClick={() => onAddContribution(goal)}>
            Add money
          </Button>
          <Button
            size="small"
            aria-expanded={showHistory}
            aria-controls={historyId}
            onClick={() => setShowHistory((v) => !v)}
          >
            {showHistory ? 'Hide' : 'Show'} {goalContributions.length} contribution
            {goalContributions.length === 1 ? '' : 's'}
          </Button>
        </Box>
        <Box id={historyId}>
          {showHistory && (
            <EntryHistory
              entries={goalContributions}
              currency={currency}
              emptyMessage="No contributions yet."
              noun="contribution"
              onDelete={onDeleteContribution}
            />
          )}
        </Box>
      </Box>
    </Box>
  );
}
