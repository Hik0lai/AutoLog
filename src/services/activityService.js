import { getExpenses } from './expenseService';
import { getRecentServiceRecords } from './serviceRecordService';

export async function getRecentActivities(userId, limit = 5) {
  if (!userId) {
    throw new Error('Не е идентифициран потребител.');
  }

  const [expenses, serviceRecords] = await Promise.all([
    getExpenses(userId, limit),
    getRecentServiceRecords(userId, limit),
  ]);

  const expenseActivities = expenses.map((expense) => ({
    id: expense.id,
    uniqueKey: `expense-${expense.id}`,
    source: 'expense',

    vehicleId: expense.vehicle_id,
    vehicle: expense.vehicle,

    category: expense.category,
    title: null,
    description: expense.description,

    amount: Number(expense.amount),
    date: expense.expense_date,
    createdAt: expense.created_at,
  }));

  const serviceActivities = serviceRecords.map((record) => ({
    id: record.id,
    uniqueKey: `service-${record.id}`,
    source: 'service',

    vehicleId: record.vehicle_id,
    vehicle: record.vehicle,

    category: record.category,
    title: record.title,
    description: record.description,

    amount: Number(record.cost || 0),
    date: record.service_date,
    createdAt: record.created_at,

    record,
  }));

  return [...expenseActivities, ...serviceActivities]
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
    )
    .slice(0, limit);
}