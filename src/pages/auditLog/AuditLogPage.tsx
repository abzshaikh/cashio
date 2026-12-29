import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useNavigate } from 'react-router-dom';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusLabel } from '../../components/common/StatusLabel';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState } from '../../components/common/ErrorState';
import { AuditLogDetailsDialog } from '../../components/auditLog/AuditLogDetailsDialog';
import { useAuth } from '../../context/AuthContext';
import { useAccounts } from '../../hooks/useAccounts';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { subscribeToAuditLogs } from '../../services/auditLogService';
import { AUDIT_ACTION_META, describeTransactionSnapshot } from '../../utils/auditLogFormatting';
import { formatDate } from '../../utils/formatDate';
import type { AuditLogEntry } from '../../types/auditLog';

const PAGE_SIZE = 50;

/**
 * Phase 30's audit trail viewer. Read-only by design (see
 * `services/auditLogService.ts` and the `auditLogs` block in
 * `firestore.rules` — neither exposes any way to edit or delete an entry),
 * so unlike most list pages here there's no create/edit dialog, only a
 * "View details" action opening `AuditLogDetailsDialog`.
 *
 * Given a nav item (unlike Phase 28's one-off `ImportPage`) because a
 * history trail is exactly the kind of page a user comes back to — "what
 * changed, and when" — rather than a single workflow reached once from a
 * button.
 */
export function AuditLogPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { accounts } = useAccounts();
  const { categories } = useExpenseCategories();

  const [entries, setEntries] = useState<AuditLogEntry[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);

  useEffect(() => {
    if (!user) return;
    setEntries(null);
    setLoadError(null);
    return subscribeToAuditLogs(user.uid, setEntries, setLoadError);
    // reloadKey lets the "Try again" button force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, reloadKey]);

  const accountsById = useMemo(
    () => Object.fromEntries((accounts ?? []).map((a) => [a.id, a])),
    [accounts],
  );

  const ctx = useMemo(
    () => ({ accountsById, categories: categories ?? [] }),
    [accountsById, categories],
  );

  // Newest first from the subscription, so days come out in order too.
  const visibleEntries = (entries ?? []).slice(0, visibleCount);
  const days: { day: string; entries: AuditLogEntry[] }[] = [];
  for (const entry of visibleEntries) {
    const day = formatDate(entry.timestamp, 'EEEE, d MMMM yyyy');
    const last = days[days.length - 1];
    if (last?.day === day) last.entries.push(entry);
    else days.push({ day, entries: [entry] });
  }

  return (
    <Box>
      <PageHeader
        title="Audit log"
        subtitle="Every transaction added, edited or deleted. Nothing here can be changed."
      />

      {loadError && <ErrorState error={loadError} onRetry={() => setReloadKey((k) => k + 1)} />}

      {!loadError && entries === null && <LoadingState message="Loading audit log" />}

      {!loadError && entries !== null && (
        <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
          {entries.length === 0 && (
            <EmptyState
              title="No history yet"
              description="Add, edit or delete a transaction and it’s recorded here, with what changed."
              actionLabel="View transactions"
              onAction={() => navigate('/transactions')}
            />
          )}
          {days.map(({ day, entries: dayEntries }) => (
            <Box key={day} component="section" aria-label={day}>
              <Typography
                variant="subtitle2"
                component="h2"
                color="textSecondary"
                sx={{ px: { xs: 2, sm: 3 }, py: 1, bgcolor: 'surfaceMuted', borderBottom: 1, borderColor: 'divider' }}
              >
                {day}
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {dayEntries.map((entry) => (
                  <Box
                    component="li"
                    key={entry.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      pl: { xs: 2, sm: 3 },
                      pr: { xs: 1, sm: 2 },
                      py: 1,
                      borderBottom: 1,
                      borderColor: 'divider',
                    }}
                  >
                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: 'grid',
                        columnGap: 2,
                        alignItems: 'baseline',
                        gridTemplateColumns: { xs: '1fr', sm: '96px 1fr auto' },
                      }}
                    >
                      <StatusLabel color={`${AUDIT_ACTION_META[entry.action].color}.main`}>
                        {AUDIT_ACTION_META[entry.action].label}
                      </StatusLabel>
                      <Typography variant="body2">
                        {describeTransactionSnapshot(entry.newValue ?? entry.previousValue, ctx)}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {formatDate(entry.timestamp, 'h:mm a')}
                      </Typography>
                    </Box>
                    <Button size="small" onClick={() => setSelectedEntry(entry)}>
                      View details
                    </Button>
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
          {entries.length > visibleCount && (
            <Box sx={{ p: 2, textAlign: 'center' }}>
              <Button variant="outlined" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                Load more
              </Button>
            </Box>
          )}
        </Paper>
      )}

      <AuditLogDetailsDialog
        open={selectedEntry !== null}
        entry={selectedEntry}
        ctx={ctx}
        onClose={() => setSelectedEntry(null)}
      />
    </Box>
  );
}
