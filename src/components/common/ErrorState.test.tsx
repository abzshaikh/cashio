import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithProviders as render } from '../../test/renderWithProviders';
import { ErrorState } from './ErrorState';

describe('ErrorState', () => {
  it('copies the raw error on request but never shows it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...window.navigator, clipboard: { writeText } });
    render(<ErrorState error={new Error('PERMISSION_DENIED: rules')} onRetry={vi.fn()} />);
    expect(screen.queryByText(/PERMISSION_DENIED/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy error details' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining('PERMISSION_DENIED')));
    expect(await screen.findByRole('button', { name: 'Copied details' })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
