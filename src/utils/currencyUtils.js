import { getAppLocale } from './reminderUtils';

export const APP_CURRENCY = 'EUR';

export function formatCurrency(amount) {
  return new Intl.NumberFormat(getAppLocale(), {
    style: 'currency',
    currency: APP_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}