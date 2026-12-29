import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithProviders as render } from '../test/renderWithProviders';
import { ExpenseFormDialog } from '../components/transactions/ExpenseFormDialog';

/** A real form behind an open button, since what matters is what someone
 * finds when they come back to it. */
function Harness({ onSubmit }: { onSubmit: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open form</button>
      <ExpenseFormDialog
        open={open}
        mode="create"
        accountOptions={[{ value: 'acc-1', label: 'Cash' }]}
        categories={[
          {
            id: 'c1',
            userId: 'u1',
            slug: 'food',
            name: 'Food',
            isDefault: true,
            subcategories: [],
            createdAt: '',
            updatedAt: '',
          },
        ]}
        tags={[]}
        onClose={() => setOpen(false)}
        onSubmit={async () => {
          await onSubmit();
          setOpen(false);
        }}
      />
    </>
  );
}

const openForm = () => fireEvent.click(screen.getByText('Open form'));
const typeAmount = (value: string) => fireEvent.change(screen.getByLabelText('Amount'), { target: { value } });
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe('useFormDraft', () => {
  it('restores what was typed when the panel is closed without saving', async () => {
    render(<Harness onSubmit={vi.fn()} />);
    openForm();
    typeAmount('250');
    fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
    await closed();

    openForm();
    expect(await screen.findByText(/^Draft restored/)).toBeInTheDocument();
    expect(screen.getByLabelText('Amount')).toHaveValue(250);

    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    expect(screen.queryByText(/^Draft restored/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Amount')).not.toHaveValue(250);
  });

  it('starts clean after a save', async () => {
    render(<Harness onSubmit={vi.fn().mockResolvedValue(undefined)} />);
    openForm();
    typeAmount('250');
    fireEvent.click(screen.getByRole('button', { name: 'Add expense' }));
    await closed();

    openForm();
    expect(screen.queryByText(/^Draft restored/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Amount')).not.toHaveValue(250);
  });

  it('keeps the draft when saving fails', async () => {
    render(<Harness onSubmit={vi.fn().mockRejectedValue(new Error('Offline'))} />);
    openForm();
    typeAmount('250');
    fireEvent.click(screen.getByRole('button', { name: 'Add expense' }));
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close panel' }));
    await closed();

    openForm();
    expect(await screen.findByText(/^Draft restored/)).toBeInTheDocument();
  });

  it('starts clean after Cancel', async () => {
    render(<Harness onSubmit={vi.fn()} />);
    openForm();
    typeAmount('250');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await closed();

    openForm();
    expect(screen.queryByText(/^Draft restored/)).not.toBeInTheDocument();
  });
});
