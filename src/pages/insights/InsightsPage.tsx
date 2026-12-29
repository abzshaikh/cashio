import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { StatusLabel } from '../../components/common/StatusLabel';
import { SummaryLine } from '../../components/common/SummaryLine';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useTransactions } from '../../hooks/useTransactions';
import { useBudgets } from '../../hooks/useBudgets';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { useDebts } from '../../hooks/useDebts';
import { useDebtPayments } from '../../hooks/useDebtPayments';
import { useRecurringTransactions } from '../../hooks/useRecurringTransactions';
import { generateInsights, type InsightSeverity } from '../../utils/insightsEngine';
import { INSIGHT_SEVERITY_META } from '../../config/insightSeverityMeta';

const SEVERITY_ORDER: InsightSeverity[] = ['critical', 'warning', 'info', 'positive'];

export function InsightsPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { transactions, error: transactionsError, reload: reloadTransactions } = useTransactions();
  const { budgets, error: budgetsError, reload: reloadBudgets } = useBudgets();
  const { categories, error: categoriesError, reload: reloadCategories } = useExpenseCategories();
  const { debts, error: debtsError, reload: reloadDebts } = useDebts();
  const { payments: debtPayments, error: paymentsError, reload: reloadPayments } = useDebtPayments();
  const {
    recurringTransactions,
    error: recurringError,
    reload: reloadRecurring,
  } = useRecurringTransactions();

  const currency = profile?.currency ?? 'INR';

  const loadError =
    transactionsError ?? budgetsError ?? categoriesError ?? debtsError ?? paymentsError ?? recurringError;
  const stillLoading =
    transactions === null ||
    budgets === null ||
    categories === null ||
    debts === null ||
    debtPayments === null ||
    recurringTransactions === null;

  const insights = useMemo(() => {
    if (stillLoading) return [];
    return generateInsights({
      transactions: transactions ?? [],
      budgets: budgets ?? [],
      categories: categories ?? [],
      debts: debts ?? [],
      debtPayments: debtPayments ?? [],
      recurringTransactions: recurringTransactions ?? [],
      currency,
    });
  }, [stillLoading, transactions, budgets, categories, debts, debtPayments, recurringTransactions, currency]);

  const severityCounts = useMemo(() => {
    const counts: Record<InsightSeverity, number> = { critical: 0, warning: 0, info: 0, positive: 0 };
    for (const insight of insights) counts[insight.severity] += 1;
    return counts;
  }, [insights]);

  const reloadAll = () => {
    reloadTransactions();
    reloadBudgets();
    reloadCategories();
    reloadDebts();
    reloadPayments();
    reloadRecurring();
  };

  const header = (meta?: ReactNode) => (
    <PageHeader
      title="Insights"
      subtitle="What stands out this month in your spending, budgets and bills."
      meta={meta}
    />
  );

  if (loadError) {
    return (
      <Box>
        {header()}
        <ErrorState error={loadError} onRetry={reloadAll} />
      </Box>
    );
  }

  if (stillLoading) {
    return (
      <Box>
        {header()}
        <LoadingState message="Loading insights" />
      </Box>
    );
  }

  const severities = SEVERITY_ORDER.filter((severity) => severityCounts[severity] > 0);

  return (
    <Box>
      {header(
        severities.length > 0 ? (
          <SummaryLine
            items={severities.map((severity) => ({
              label: INSIGHT_SEVERITY_META[severity].label,
              value: severityCounts[severity],
            }))}
          />
        ) : undefined,
      )}

      <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
        {insights.length === 0 ? (
          <EmptyState
            icon={<TaskAltOutlinedIcon fontSize="inherit" />}
            title="You’re all caught up"
            description="Nothing needs attention. New insights appear as you record transactions."
            actionLabel="View transactions"
            onAction={() => navigate('/transactions')}
          />
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {insights.map((insight) => (
              <Box
                component="li"
                key={insight.id}
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  gap: { xs: 1, sm: 3 },
                  px: { xs: 2, sm: 3 },
                  py: 2,
                  '& + &': { borderTop: 1, borderColor: 'divider' },
                }}
              >
                <Box sx={{ width: 88, flexShrink: 0 }}>
                  <StatusLabel color={`${INSIGHT_SEVERITY_META[insight.severity].alertSeverity}.main`}>
                    {INSIGHT_SEVERITY_META[insight.severity].label}
                  </StatusLabel>
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 500 }}>{insight.title}</Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ maxWidth: '70ch' }}>
                    {insight.description}
                  </Typography>
                </Box>
                {insight.actionPath && insight.actionLabel && (
                  <Button variant="outlined" onClick={() => navigate(insight.actionPath!)} sx={{ flexShrink: 0 }}>
                    {insight.actionLabel}
                  </Button>
                )}
              </Box>
            ))}
          </Box>
        )}
      </Paper>
    </Box>
  );
}
