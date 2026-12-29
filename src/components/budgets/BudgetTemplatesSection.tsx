import Typography from '@mui/material/Typography';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { IconAction } from '../common/IconAction';
import { Panel } from '../common/Panel';
import { ErrorState } from '../common/ErrorState';
import { useBudgetTemplates } from '../../hooks/useBudgetTemplates';
import type { BudgetTemplate } from '../../types/budgetTemplate';

interface BudgetTemplatesSectionProps {
  onUse: (template: BudgetTemplate) => void;
  onDelete: (template: BudgetTemplate) => void;
}

/**
 * A "Templates" card on `BudgetsPage`, the same "extend the existing page
 * with a section" pattern Phase 21 used for `TagsSection` on Settings,
 * rather than a standalone route — a template is a convenience layered
 * onto budgets, not a page-worthy concept of its own. There's no "Add"
 * button here (unlike `TagsSection`): a template can only be created via
 * "Save as template" from an existing `BudgetCard`, since it always starts
 * from a real budget's shape rather than being authored from scratch.
 */
export function BudgetTemplatesSection({ onUse, onDelete }: BudgetTemplatesSectionProps) {
  const { templates, error: loadError, reload } = useBudgetTemplates();

  const hasTemplates = templates !== null && templates.length > 0;

  return (
    <Panel title="Templates" description="Saved budgets to start a new period from." flush={hasTemplates || Boolean(loadError)}>
      {loadError && <ErrorState error={loadError} onRetry={reload} />}
      {!loadError && templates !== null && templates.length === 0 && (
        <Typography variant="body2" color="textSecondary">
          No templates yet. Open a budget’s actions and choose “Save as template” to keep its limits for next time.
        </Typography>
      )}
      {!loadError && hasTemplates && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {templates.map((template) => (
            <Box
              component="li"
              key={template.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                pl: { xs: 2, sm: 3 },
                pr: 1.5,
                minHeight: 48,
                '& + &': { borderTop: 1, borderColor: 'divider' },
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: 1 }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
                  {template.name}
                </Typography>
                <Typography variant="body2" color="textSecondary" noWrap>
                  {template.scope === 'overall' ? 'Overall' : 'By category'}
                </Typography>
              </Box>
              <Button size="small" aria-label={`Use template ${template.name}`} onClick={() => onUse(template)}>
                Use template
              </Button>
              <IconAction
                label="Delete template"
                ariaLabel={`Delete template ${template.name}`}
                size="small"
                onClick={() => onDelete(template)}
              >
                <DeleteOutlineOutlinedIcon fontSize="small" />
              </IconAction>
            </Box>
          ))}
        </Box>
      )}
    </Panel>
  );
}
