import { useMemo } from 'react';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import { Panel } from '../common/Panel';
import { CurrencyText } from '../common/CurrencyText';
import {
  getSuggestedCategoryBudgets,
  getSuggestedOverallBudget,
  SUGGESTION_TRAILING_MONTHS,
  type CategoryBudgetSuggestion,
} from '../../utils/budgetSuggestionEngine';
import { getCategoryLabel } from '../../utils/expenseCategoryLookup';
import type { ExpenseCategoryRecord } from '../../types/category';
import type { Transaction } from '../../types/transaction';

interface SmartSuggestionsSectionProps {
  transactions: Transaction[];
  categories: ExpenseCategoryRecord[];
  currency?: string;
  onUseOverall: (amount: number) => void;
  onUseCategories: (suggestions: CategoryBudgetSuggestion[]) => void;
}

/**
 * Phase 26's "Smart Suggestions" card on `BudgetsPage` — same "section on
 * the existing page, not a new route" placement `BudgetTemplatesSection`
 * (Phase 25) uses, since a suggestion is a convenience for filling out the
 * budget form, not a page-worthy concept of its own. Pure client-side
 * computation over transactions already loaded by the page — no
 * subscription, no new collection, nothing to add to `firestore.rules`.
 */
export function SmartSuggestionsSection({
  transactions,
  categories,
  currency,
  onUseOverall,
  onUseCategories,
}: SmartSuggestionsSectionProps) {
  const referenceDate = useMemo(() => new Date(), []);
  const overallSuggestion = useMemo(
    () => getSuggestedOverallBudget(transactions, referenceDate),
    [transactions, referenceDate],
  );
  const categorySuggestions = useMemo(
    () => getSuggestedCategoryBudgets(transactions, referenceDate),
    [transactions, referenceDate],
  );

  const hasSuggestions = overallSuggestion !== null || categorySuggestions.length > 0;

  return (
    <Panel
      title="Suggested budgets"
      description={`From your average spending over the last ${SUGGESTION_TRAILING_MONTHS} months.`}
      flush={hasSuggestions}
    >
      {!hasSuggestions && (
        <Typography variant="body2" color="textSecondary">
          Not enough history yet. Suggestions appear once you’ve logged a full month of spending.
        </Typography>
      )}

      {hasSuggestions && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {overallSuggestion !== null && (
            <SuggestionRow
              label="Whole month"
              amount={overallSuggestion}
              currency={currency}
              actionName="Create budget for the whole month"
              onUse={() => onUseOverall(overallSuggestion)}
            />
          )}
          {categorySuggestions.map((suggestion) => {
            const label = getCategoryLabel(categories, suggestion.categoryId);
            return (
              <SuggestionRow
                key={suggestion.categoryId}
                label={label}
                amount={suggestion.suggestedAmount}
                currency={currency}
                actionName={`Create budget for ${label}`}
                onUse={() => onUseCategories([suggestion])}
              />
            );
          })}
        </Box>
      )}

      {categorySuggestions.length > 1 && (
        <Box sx={{ px: { xs: 2, sm: 3 }, py: 2, borderTop: 1, borderColor: 'divider' }}>
          <Button variant="outlined" onClick={() => onUseCategories(categorySuggestions)}>
            Create one budget from all {categorySuggestions.length} categories
          </Button>
        </Box>
      )}
    </Panel>
  );
}

interface SuggestionRowProps {
  label: string;
  amount: number;
  currency?: string;
  actionName: string;
  onUse: () => void;
}

function SuggestionRow({ label, amount, currency, actionName, onUse }: SuggestionRowProps) {
  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        pl: { xs: 2, sm: 3 },
        pr: 1.5,
        minHeight: 48,
        '& + &': { borderTop: 1, borderColor: 'divider' },
      }}
    >
      <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" component="span" sx={{ fontWeight: 500 }}>
        <CurrencyText amount={amount} currency={currency} />
      </Typography>
      <Button size="small" aria-label={actionName} onClick={onUse}>
        Create
      </Button>
    </Box>
  );
}
