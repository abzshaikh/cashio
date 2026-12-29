import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithProviders as render } from '../test/renderWithProviders';
import { ConfirmDialogProvider, useConfirm } from './ConfirmDialogContext';

const onResult = vi.fn();

function Trigger() {
  const confirm = useConfirm();
  return (
    <button
      onClick={async () =>
        onResult(
          await confirm({
            title: 'Delete account “Cash”?',
            message: 'Its transactions are deleted too.',
            confirmLabel: 'Delete account',
            destructive: true,
          }),
        )
      }
    >
      Open
    </button>
  );
}

function open() {
  onResult.mockClear();
  render(
    <ConfirmDialogProvider>
      <Trigger />
    </ConfirmDialogProvider>,
  );
  fireEvent.click(screen.getByText('Open'));
}

describe('ConfirmDialogProvider', () => {
  it('names the record and starts with Cancel focused', () => {
    open();
    expect(screen.getByRole('alertdialog', { name: 'Delete account “Cash”?' })).toHaveAccessibleDescription(
      'Its transactions are deleted too.',
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('confirms only from the confirm button', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
  });

  it('treats Escape as a no', async () => {
    open();
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
  });
});
