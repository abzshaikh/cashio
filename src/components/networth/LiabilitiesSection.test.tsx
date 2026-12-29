import { describe, expect, it, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders as render } from '../../test/renderWithProviders';
import { LiabilitiesSection } from './LiabilitiesSection';
import type { Liability } from '../../types/liability';

const liability: Liability = {
  id: 'l1',
  userId: 'user-1',
  type: 'tax',
  label: 'Back taxes',
  value: 3000,
  asOf: '2026-01-01',
  createdAt: '',
  updatedAt: '',
};

describe('LiabilitiesSection', () => {
  it('shows an empty state when there are no liabilities', () => {
    render(
      <LiabilitiesSection
        liabilities={[]}
        error={null}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText('No other liabilities yet')).toBeInTheDocument();
  });

  it('shows an error state', () => {
    render(
      <LiabilitiesSection
        liabilities={null}
        error={new Error('Failed to load')}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText('We couldn’t load this')).toBeInTheDocument();
  });

  it('renders a row per liability and calls onEdit/onDelete/onAdd', () => {
    const onAdd = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <LiabilitiesSection
        liabilities={[liability]}
        error={null}
        onAdd={onAdd}
        onEdit={onEdit}
        onDelete={onDelete}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText('Back taxes')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add liability' }));
    expect(onAdd).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Back taxes' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Edit liability' }));
    expect(onEdit).toHaveBeenCalledWith(liability);

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Back taxes', hidden: true }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete liability' }));
    expect(onDelete).toHaveBeenCalledWith(liability);
  });
});
