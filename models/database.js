// models/database.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const EXPENSES_STORAGE_KEY = '@expenses_data';
const BUDGET_STORAGE_KEY = '@user_budget_config';
const SAVINGS_STORAGE_KEY = '@user_savings_data';

// --- FUNGSI PENGELUARAN ---

export const getAllExpenses = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(EXPENSES_STORAGE_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Failed to fetch expenses.', e);
    return [];
  }
};

export const addExpense = async (description, amount, date) => {
  try {
    const currentExpenses = await getAllExpenses();
    const newExpense = {
      id: new Date().getTime(),
      description,
      amount: parseInt(amount),
      date,
    };
    const updatedExpenses = [...currentExpenses, newExpense];
    const jsonValue = JSON.stringify(updatedExpenses);
    await AsyncStorage.setItem(EXPENSES_STORAGE_KEY, jsonValue);
    return newExpense;
  } catch (e) {
    console.error('Failed to add expense.', e);
  }
};

export const updateExpense = async (id, description, amount) => {
  try {
    const currentExpenses = await getAllExpenses();
    const updatedExpenses = currentExpenses.map((exp) => (exp.id === id ? { ...exp, description, amount: parseInt(amount) } : exp));
    const jsonValue = JSON.stringify(updatedExpenses);
    await AsyncStorage.setItem(EXPENSES_STORAGE_KEY, jsonValue);
    return updatedExpenses;
  } catch (e) {
    console.error('Failed to update expense.', e);
    return null;
  }
};

export const deleteExpense = async (id) => {
  try {
    const currentExpenses = await getAllExpenses();
    const updatedExpenses = currentExpenses.filter((exp) => exp.id !== id);
    const jsonValue = JSON.stringify(updatedExpenses);
    await AsyncStorage.setItem(EXPENSES_STORAGE_KEY, jsonValue);
    return updatedExpenses;
  } catch (e) {
    console.error('Failed to delete expense.', e);
    return null;
  }
};

export const getExpensesForMonth = async (year, month) => {
  const allExpenses = await getAllExpenses();
  return allExpenses.filter((expense) => {
    const expenseDate = new Date(expense.date);
    return expenseDate.getFullYear() === year && expenseDate.getMonth() + 1 === month;
  });
};

export const getExpensesForWeek = async () => {
  const allExpenses = await getAllExpenses();
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  return allExpenses.filter((expense) => {
    const expenseDate = new Date(expense.date);
    return expenseDate >= startOfWeek && expenseDate <= endOfWeek;
  });
};

// Fungsi baru untuk weekly summary
export const getWeeklySummary = async () => {
  try {
    const allExpenses = await getAllExpenses();

    // Get current week dates (Sunday to Saturday)
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // Filter expenses for current week
    const weekExpenses = allExpenses.filter((expense) => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= startOfWeek && expenseDate <= endOfWeek;
    });

    // Create daily summary
    const dailySummary = {};
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

    // Initialize all days with 0
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dailySummary[dateStr] = {
        day: dayNames[i],
        date: dateStr,
        total: 0,
        count: 0,
        expenses: [],
      };
    }

    // Aggregate expenses by date
    weekExpenses.forEach((expense) => {
      if (dailySummary[expense.date]) {
        dailySummary[expense.date].total += expense.amount;
        dailySummary[expense.date].count += 1;
        dailySummary[expense.date].expenses.push(expense);
      }
    });

    // Convert to arrays for chart
    const labels = [];
    const data = [];

    Object.values(dailySummary).forEach((day) => {
      labels.push(day.day);
      data.push(day.total);
    });

    // Calculate totals
    const totalAmount = weekExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalTransactions = weekExpenses.length;
    const averageDaily = totalTransactions > 0 ? totalAmount / 7 : 0;

    return {
      labels,
      data,
      totalAmount,
      totalTransactions,
      averageDaily,
      expenses: weekExpenses,
      startDate: startOfWeek.toISOString().split('T')[0],
      endDate: endOfWeek.toISOString().split('T')[0],
      dailySummary: Object.values(dailySummary),
    };
  } catch (error) {
    console.error('Error getting weekly summary:', error);
    // Return safe fallback data
    return {
      labels: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
      data: [0, 0, 0, 0, 0, 0, 0],
      totalAmount: 0,
      totalTransactions: 0,
      averageDaily: 0,
      expenses: [],
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      dailySummary: [],
    };
  }
};

// Fungsi baru untuk monthly summary
export const getMonthlySummary = async (year = null, month = null) => {
  try {
    const allExpenses = await getAllExpenses();

    // Use current month/year if not provided
    const now = new Date();
    const targetYear = year || now.getFullYear();
    const targetMonth = month || now.getMonth() + 1; // getMonth() returns 0-11, we need 1-12

    // Filter expenses for target month
    const monthExpenses = allExpenses.filter((expense) => {
      const expenseDate = new Date(expense.date);
      return expenseDate.getFullYear() === targetYear && expenseDate.getMonth() + 1 === targetMonth;
    });

    // Get number of days in month
    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();

    // Create daily summary for the month
    const dailySummary = {};

    // Initialize all days with 0
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(targetYear, targetMonth - 1, day);
      const dateStr = date.toISOString().split('T')[0];
      dailySummary[dateStr] = {
        day: day,
        date: dateStr,
        total: 0,
        count: 0,
        expenses: [],
      };
    }

    // Aggregate expenses by date
    monthExpenses.forEach((expense) => {
      if (dailySummary[expense.date]) {
        dailySummary[expense.date].total += expense.amount;
        dailySummary[expense.date].count += 1;
        dailySummary[expense.date].expenses.push(expense);
      }
    });

    // Create weekly breakdown
    const weeks = [];
    const weekLabels = [];
    const weekData = [];

    for (let week = 0; week < Math.ceil(daysInMonth / 7); week++) {
      const startDay = week * 7 + 1;
      const endDay = Math.min((week + 1) * 7, daysInMonth);

      let weekTotal = 0;
      for (let day = startDay; day <= endDay; day++) {
        const date = new Date(targetYear, targetMonth - 1, day);
        const dateStr = date.toISOString().split('T')[0];
        if (dailySummary[dateStr]) {
          weekTotal += dailySummary[dateStr].total;
        }
      }

      weeks.push({
        week: week + 1,
        startDay,
        endDay,
        total: weekTotal,
      });

      weekLabels.push(`Minggu ${week + 1}`);
      weekData.push(weekTotal);
    }

    // Convert daily data to arrays for charts
    const labels = Object.values(dailySummary).map((day) => day.day.toString());
    const data = Object.values(dailySummary).map((day) => day.total);

    // Calculate totals and averages
    const totalAmount = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalTransactions = monthExpenses.length;
    const averageDaily = totalTransactions > 0 ? totalAmount / daysInMonth : 0;
    const averagePerTransaction = totalTransactions > 0 ? totalAmount / totalTransactions : 0;

    // Get top categories
    const categoryTotals = {};
    monthExpenses.forEach((expense) => {
      const category = expense.description.toLowerCase();
      if (!categoryTotals[category]) {
        categoryTotals[category] = 0;
      }
      categoryTotals[category] += expense.amount;
    });

    const topCategories = Object.entries(categoryTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([category, amount]) => ({ category, amount }));

    return {
      labels,
      data,
      weekLabels,
      weekData,
      totalAmount,
      totalTransactions,
      averageDaily,
      averagePerTransaction,
      expenses: monthExpenses,
      dailySummary: Object.values(dailySummary),
      weeks,
      topCategories,
      year: targetYear,
      month: targetMonth,
      monthName: new Date(targetYear, targetMonth - 1).toLocaleDateString('id-ID', { month: 'long' }),
      daysInMonth,
    };
  } catch (error) {
    console.error('Error getting monthly summary:', error);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

    // Return safe fallback data
    return {
      labels: Array.from({ length: daysInMonth }, (_, i) => (i + 1).toString()),
      data: Array(daysInMonth).fill(0),
      weekLabels: ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4'],
      weekData: [0, 0, 0, 0],
      totalAmount: 0,
      totalTransactions: 0,
      averageDaily: 0,
      averagePerTransaction: 0,
      expenses: [],
      dailySummary: [],
      weeks: [],
      topCategories: [],
      year: currentYear,
      month: currentMonth,
      monthName: new Date(currentYear, currentMonth - 1).toLocaleDateString('id-ID', { month: 'long' }),
      daysInMonth,
    };
  }
};

// --- FUNGSI BUDGET ---

export const saveBudget = async (budgetConfig) => {
  try {
    const jsonValue = JSON.stringify(budgetConfig);
    await AsyncStorage.setItem(BUDGET_STORAGE_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to save budget.', e);
  }
};

export const getBudget = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(BUDGET_STORAGE_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : { type: 'weekly', value: 0 };
  } catch (e) {
    console.error('Failed to fetch budget.', e);
    return { type: 'weekly', value: 0 };
  }
};

// --- FUNGSI TABUNGAN ---

export const saveSavings = async (savingsData) => {
  try {
    const jsonValue = JSON.stringify(savingsData);
    await AsyncStorage.setItem(SAVINGS_STORAGE_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to save savings.', e);
  }
};

export const getSavings = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(SAVINGS_STORAGE_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : { amount: 0, targetDescription: '', targetAmount: 0 };
  } catch (e) {
    console.error('Failed to fetch savings.', e);
    return { amount: 0, targetDescription: '', targetAmount: 0 };
  }
};
