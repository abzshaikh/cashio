import { useState } from 'react';
import Box from '@mui/material/Box';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { Panel } from '../common/Panel';
import { StatusLabel } from '../common/StatusLabel';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { INSIGHT_SEVERITY_META } from '../../config/insightSeverityMeta';
import { fromSettingsFormValues, toSettingsFormValues } from '../../schemas/settingsSchemas';
import { getActionErrorMessage } from '../../utils/errorMessages';
import type { InsightSeverity } from '../../utils/insightsEngine';

const SEVERITIES: { severity: InsightSeverity; description: string }[] = [
  { severity: 'critical', description: 'Over budget, or a payment due in the next few days.' },
  { severity: 'warning', description: 'Close to a limit, or spending well above your usual.' },
  { severity: 'info', description: 'Things worth knowing, like unusually large purchases.' },
  { severity: 'positive', description: 'Good news, like spending less than last month.' },
];

/** Which insights also reach the bell. Each switch saves as it's flipped. */
export function NotificationsSection() {
  const { settings, updateSettings } = useSettings();
  const { error: notifyError } = useNotification();
  const [saving, setSaving] = useState<InsightSeverity | null>(null);

  const handleToggle = async (severity: InsightSeverity, checked: boolean) => {
    setSaving(severity);
    try {
      const values = toSettingsFormValues(settings);
      await updateSettings(
        fromSettingsFormValues(
          { ...values, notifyOnSeverity: { ...values.notifyOnSeverity, [severity]: checked } },
          settings,
        ),
      );
    } catch (error) {
      notifyError(
        getActionErrorMessage(error, 'We couldn’t update your notifications. Check your connection and try again.'),
      );
    } finally {
      setSaving(null);
    }
  };

  return (
    <Panel title="Notifications" description="Everything still appears on Insights. This decides what also rings the bell." flush>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {SEVERITIES.map(({ severity, description }) => {
          const { label, alertSeverity } = INSIGHT_SEVERITY_META[severity];
          return (
            <Box
              component="li"
              key={severity}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                px: { xs: 2, sm: 3 },
                py: 1.5,
                '& + &': { borderTop: 1, borderColor: 'divider' },
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <StatusLabel color={`${alertSeverity}.main`}>{label}</StatusLabel>
                <Typography variant="body2" color="textSecondary" sx={{ pl: 2 }}>
                  {description}
                </Typography>
              </Box>
              <Switch
                checked={settings.notifyOnSeverity[severity]}
                onChange={(event) => handleToggle(severity, event.target.checked)}
                aria-busy={saving === severity || undefined}
                slotProps={{ input: { 'aria-label': `Notify me about ${label.toLowerCase()} insights` } }}
              />
            </Box>
          );
        })}
      </Box>
    </Panel>
  );
}
