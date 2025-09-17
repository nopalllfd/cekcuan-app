import { useEffect, useState } from 'react';
import { addExpense, deleteExpense, getAllExpenses, updateExpense } from '../models/database';

export function useExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadExpenses = async () => {
    setIsLoading(true);
    try {
      const loadedExpenses = await getAllExpenses();
      setExpenses(loadedExpenses.reverse());
    } catch (e) {
      console.error('Failed to fetch expenses:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const handleAddExpense = async (description, amount) => {
    try {
      setIsLoading(true);
      const date = new Date().toISOString().split('T')[0];
      await addExpense(description, amount, date);
      await loadExpenses();
    } catch (e) {
      console.error('Error adding expense:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateExpense = async (id, description, amount) => {
    try {
      setIsLoading(true);
      await updateExpense(id, description, amount);
      await loadExpenses();
    } catch (e) {
      console.error('Error updating expense:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      setIsLoading(true);
      await deleteExpense(id);
      await loadExpenses();
    } catch (e) {
      console.error('Error deleting expense:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Tambahkan refreshExpenses function yang mungkin dibutuhkan
  const refreshExpenses = async () => {
    await loadExpenses();
  };

  return {
    expenses,
    isLoading,
    handleAddExpense,
    handleUpdateExpense,
    handleDeleteExpense,
    refreshExpenses, // Export refreshExpenses
    loadExpenses: refreshExpenses, // Alias untuk backward compatibility
  };
}
