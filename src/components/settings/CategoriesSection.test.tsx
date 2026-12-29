import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders as render } from '../../test/renderWithProviders';
import { CategoriesSection } from './CategoriesSection';
import type { ExpenseCategoryRecord } from '../../types/category';

const useAuthMock = vi.fn();
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => useAuthMock(),
}));

const notifySuccess = vi.fn();
const notifyError = vi.fn();
vi.mock('../../context/NotificationContext', () => ({
  useNotification: () => ({ success: notifySuccess, error: notifyError }),
}));

const confirmMock = vi.fn();
vi.mock('../../context/ConfirmDialogContext', () => ({
  useConfirm: () => confirmMock,
}));

const useExpenseCategoriesMock = vi.fn();
vi.mock('../../hooks/useExpenseCategories', () => ({
  useExpenseCategories: () => useExpenseCategoriesMock(),
}));

const createExpenseCategoryMock = vi.fn();
const renameExpenseCategoryMock = vi.fn();
const deleteExpenseCategoryMock = vi.fn();
const addExpenseSubcategoryMock = vi.fn();
const renameExpenseSubcategoryMock = vi.fn();
const removeExpenseSubcategoryMock = vi.fn();
vi.mock('../../services/categoryService', () => ({
  createExpenseCategory: (...args: unknown[]) => createExpenseCategoryMock(...args),
  renameExpenseCategory: (...args: unknown[]) => renameExpenseCategoryMock(...args),
  deleteExpenseCategory: (...args: unknown[]) => deleteExpenseCategoryMock(...args),
  addExpenseSubcategory: (...args: unknown[]) => addExpenseSubcategoryMock(...args),
  renameExpenseSubcategory: (...args: unknown[]) => renameExpenseSubcategoryMock(...args),
  removeExpenseSubcategory: (...args: unknown[]) => removeExpenseSubcategoryMock(...args),
}));

const foodCategory: ExpenseCategoryRecord = {
  id: 'cat-food',
  userId: 'user-1',
  slug: 'food',
  name: 'Food',
  isDefault: true,
  subcategories: [{ slug: 'restaurants', name: 'Restaurants' }],
  createdAt: '',
  updatedAt: '',
};

const petCareCategory: ExpenseCategoryRecord = {
  id: 'cat-pet-care',
  userId: 'user-1',
  slug: 'pet_care',
  name: 'Pet Care',
  isDefault: false,
  subcategories: [],
  createdAt: '',
  updatedAt: '',
};

function setup(overrides: Partial<ReturnType<typeof useExpenseCategoriesMock>> = {}) {
  useAuthMock.mockReturnValue({ user: { uid: 'user-1' } });
  useExpenseCategoriesMock.mockReturnValue({
    categories: [foodCategory, petCareCategory],
    error: null,
    reload: vi.fn(),
    ...overrides,
  });
  render(<CategoriesSection />);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('CategoriesSection', () => {
  it('shows a loading state while categories are still subscribing', () => {
    setup({ categories: null });
    expect(screen.queryByText('Setting up your categories')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add category' })).not.toBeInTheDocument();
  });

  it('shows a seeding placeholder when the list is empty', () => {
    setup({ categories: [] });
    expect(screen.getByText('Setting up your categories')).toBeInTheDocument();
  });

  it('shows an error state and retries on demand', () => {
    const reload = vi.fn();
    setup({ categories: [], error: new Error('Failed to load'), reload });
    expect(screen.getByText('We couldn’t load this')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalled();
  });

  it('renders each category with its subcategory count', () => {
    setup();
    expect(screen.getByText('Food')).toBeInTheDocument();
    expect(screen.getByText('Pet Care')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1 subcategory in Food' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '0 subcategories in Pet Care' })).toBeInTheDocument();
  });

  it('adds a category from the field under the list, then empties the field', async () => {
    createExpenseCategoryMock.mockResolvedValue('new-id');
    setup();
    const field = screen.getByLabelText('New category');
    fireEvent.change(field, { target: { value: 'Travel' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add category' }));
    await waitFor(() =>
      expect(createExpenseCategoryMock).toHaveBeenCalledWith('user-1', ['food', 'pet_care'], 'Travel'),
    );
    expect(notifySuccess).toHaveBeenCalledWith('Category added');
    await waitFor(() => expect(field).toHaveValue(''));
  });

  it('keeps the typed name when adding fails', async () => {
    createExpenseCategoryMock.mockRejectedValue(new Error('Offline'));
    setup();
    const field = screen.getByLabelText('New category');
    fireEvent.change(field, { target: { value: 'Travel' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add category' }));
    await waitFor(() => expect(notifyError).toHaveBeenCalled());
    expect(field).toHaveValue('Travel');
  });

  it('asks for a name when the field is empty', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add category' }));
    expect(screen.getByText('Enter a category name')).toBeInTheDocument();
    expect(createExpenseCategoryMock).not.toHaveBeenCalled();
  });

  it('renames a category in place on Enter', async () => {
    renameExpenseCategoryMock.mockResolvedValue(undefined);
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Rename Pet Care' }));
    const input = screen.getByLabelText('Category name');
    expect(input).toHaveValue('Pet Care');
    fireEvent.change(input, { target: { value: 'Pets' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(renameExpenseCategoryMock).toHaveBeenCalledWith('cat-pet-care', 'Pets'));
    expect(renameExpenseCategoryMock).toHaveBeenCalledTimes(1);
    expect(notifySuccess).toHaveBeenCalledWith('Category renamed');
  });

  it('puts the old name back on Escape, and never saves an empty one', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Rename Pet Care' }));
    fireEvent.change(screen.getByLabelText('Category name'), { target: { value: 'Pets' } });
    fireEvent.keyDown(screen.getByLabelText('Category name'), { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Rename Pet Care' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Rename Pet Care' }));
    fireEvent.change(screen.getByLabelText('Category name'), { target: { value: '  ' } });
    fireEvent.keyDown(screen.getByLabelText('Category name'), { key: 'Enter' });
    expect(renameExpenseCategoryMock).not.toHaveBeenCalled();
  });

  it('deletes a category after confirmation', async () => {
    confirmMock.mockResolvedValue(true);
    deleteExpenseCategoryMock.mockResolvedValue(undefined);
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete category Pet Care' }));
    await waitFor(() => expect(deleteExpenseCategoryMock).toHaveBeenCalledWith('cat-pet-care'));
    expect(confirmMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Delete category “Pet Care”?', confirmLabel: 'Delete category' }),
    );
    expect(notifySuccess).toHaveBeenCalledWith('Category deleted');
  });

  it('does not delete a category when the confirmation is declined', async () => {
    confirmMock.mockResolvedValue(false);
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete category Pet Care' }));
    await waitFor(() => expect(confirmMock).toHaveBeenCalled());
    expect(deleteExpenseCategoryMock).not.toHaveBeenCalled();
  });

  it('adds a subcategory to a category', async () => {
    addExpenseSubcategoryMock.mockResolvedValue(undefined);
    setup();
    fireEvent.click(screen.getByRole('button', { name: '1 subcategory in Food' }));
    fireEvent.change(screen.getByLabelText('New subcategory in Food'), { target: { value: 'Meal Kits' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add subcategory' }));
    await waitFor(() => expect(addExpenseSubcategoryMock).toHaveBeenCalledWith(foodCategory, 'Meal Kits'));
    expect(notifySuccess).toHaveBeenCalledWith('Subcategory added');
  });

  it('renames a subcategory in place', async () => {
    renameExpenseSubcategoryMock.mockResolvedValue(undefined);
    setup();
    fireEvent.click(screen.getByRole('button', { name: '1 subcategory in Food' }));
    fireEvent.click(screen.getByRole('button', { name: 'Rename Restaurants' }));
    const input = screen.getByLabelText('Subcategory name');
    fireEvent.change(input, { target: { value: 'Dining Out' } });
    fireEvent.blur(input);
    await waitFor(() =>
      expect(renameExpenseSubcategoryMock).toHaveBeenCalledWith(foodCategory, 'restaurants', 'Dining Out'),
    );
    expect(notifySuccess).toHaveBeenCalledWith('Subcategory renamed');
  });

  it('deletes a subcategory after confirmation', async () => {
    confirmMock.mockResolvedValue(true);
    removeExpenseSubcategoryMock.mockResolvedValue(undefined);
    setup();
    fireEvent.click(screen.getByRole('button', { name: '1 subcategory in Food' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete subcategory Restaurants' }));
    await waitFor(() =>
      expect(removeExpenseSubcategoryMock).toHaveBeenCalledWith(foodCategory, 'restaurants'),
    );
    expect(notifySuccess).toHaveBeenCalledWith('Subcategory deleted');
  });
});
