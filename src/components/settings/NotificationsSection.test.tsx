import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithProviders as render } from '../../test/renderWithProviders';
import { NotificationsSection } from './NotificationsSection';
import { DEFAULT_USER_SETTINGS } from '../../types/userSettings';

const updateSettings = vi.fn();
vi.mock('../../context/SettingsContext', () => ({
  useSettings: () => ({
    settings: { userId: 'user-1', ...DEFAULT_USER_SETTINGS, defaultBudgetWarningThreshold: 70, updatedAt: '' },
    loading: false,
    error: null,
    updateSettings,
  }),
}));

const notifyError = vi.fn();
vi.mock('../../context/NotificationContext', () => ({
  useNotification: () => ({ error: notifyError }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('NotificationsSection', () => {
  it('saves a switch as soon as it is flipped, leaving other settings alone', async () => {
    updateSettings.mockResolvedValue(undefined);
    render(<NotificationsSection />);
    fireEvent.click(screen.getByRole('switch', { name: /positive/i }));
    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          defaultBudgetWarningThreshold: 70,
          notifyOnSeverity: { critical: true, warning: true, info: true, positive: false },
        }),
      ),
    );
    expect(notifyError).not.toHaveBeenCalled();
  });

  it('reports a failed save', async () => {
    updateSettings.mockRejectedValue('nope');
    render(<NotificationsSection />);
    fireEvent.click(screen.getByRole('switch', { name: /positive/i }));
    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith(
        'We couldn’t update your notifications. Check your connection and try again.',
      ),
    );
  });
});
