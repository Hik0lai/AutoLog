import i18n from '../i18n';

export const categoryIcons = {
  inspection: 'clipboard-outline',
  insurance: 'shield-checkmark-outline',
  casco: 'shield-outline',
  vignette: 'ticket-outline',
  oil: 'water-outline',
  timing_belt: 'construct-outline',
  other: 'notifications-outline',
};

export const statusColors = {
  normal: '#22C55E',
  upcoming: '#F59E0B',
  overdue: '#EF4444',
  completed: '#64748B',
};

export const statusPriority = {
  overdue: 0,
  upcoming: 1,
  normal: 2,
  completed: 3,
};

export function getAppLocale() {
  const language =
    i18n.resolvedLanguage || i18n.language;

  return language === 'en' ? 'en-GB' : 'bg-BG';
}

export function formatNumber(value, digits = 3) {
  return Number(value).toLocaleString(getAppLocale(), {
    maximumFractionDigits: digits,
  });
}

export function getRemainingDays(dueDate) {
  if (!dueDate) return null;

  const [year, month, day] = dueDate
    .split('-')
    .map(Number);

  const now = new Date();

  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const due = Date.UTC(year, month - 1, day);

  return Math.round(
    (due - today) / 86400000
  );
}

export function getRemainingMileage(reminder) {
  if (
    reminder.due_mileage == null ||
    reminder.vehicle?.mileage == null
  ) {
    return null;
  }

  return (
    Number(reminder.due_mileage) -
    Number(reminder.vehicle.mileage)
  );
}

export function getReminderStatus(
  reminder,
  t = i18n.t.bind(i18n)
) {
  if (reminder.is_completed) {
    return {
      type: 'completed',
      label: t('reminderStatus.completed'),
      color: statusColors.completed,
    };
  }

  const remainingDays = getRemainingDays(
    reminder.due_date
  );

  const remainingKm = getRemainingMileage(reminder);

  const notifyDays = reminder.notify_days_before ?? 7;
  const notifyKm = reminder.notify_km_before ?? 500;

  const overdueMessages = [];
  const upcomingMessages = [];
  const normalMessages = [];

  if (remainingDays !== null) {
    if (remainingDays < 0) {
      overdueMessages.push(
        t('reminderStatus.overdueDays', {
          count: Math.abs(remainingDays),
        })
      );
    } else if (remainingDays === 0) {
      upcomingMessages.push(
        t('reminderStatus.dueToday')
      );
    } else {
      const message = t(
        'reminderStatus.remainingDays',
        { count: remainingDays }
      );

      if (remainingDays <= notifyDays) {
        upcomingMessages.push(message);
      } else {
        normalMessages.push(message);
      }
    }
  }

  if (remainingKm !== null) {
    if (remainingKm < 0) {
      overdueMessages.push(
        t('reminderStatus.overdueKm', {
          distance: Math.abs(
            remainingKm
          ).toLocaleString(getAppLocale()),
        })
      );
    } else if (remainingKm === 0) {
      upcomingMessages.push(
        t('reminderStatus.mileageReached')
      );
    } else {
      const message = t(
        'reminderStatus.remainingKm',
        {
          distance: remainingKm.toLocaleString(
            getAppLocale()
          ),
        }
      );

      if (remainingKm <= notifyKm) {
        upcomingMessages.push(message);
      } else {
        normalMessages.push(message);
      }
    }
  }

  if (overdueMessages.length > 0) {
    return {
      type: 'overdue',
      label: overdueMessages.join(' • '),
      color: statusColors.overdue,
    };
  }

  if (upcomingMessages.length > 0) {
    return {
      type: 'upcoming',
      label: upcomingMessages.join(' • '),
      color: statusColors.upcoming,
    };
  }

  return {
    type: 'normal',
    label:
      normalMessages.join(' • ') ||
      t('reminderStatus.active'),
    color: statusColors.normal,
  };
}

export function sortRemindersByPriority(reminders) {
  return [...reminders].sort(
    (first, second) =>
      statusPriority[getReminderStatus(first).type] -
      statusPriority[getReminderStatus(second).type]
  );
}

export function formatDate(date) {
  if (!date) return null;

  const [year, month, day] = date
    .split('-')
    .map(Number);

  return new Intl.DateTimeFormat(
    getAppLocale(),
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    }
  ).format(
    new Date(Date.UTC(year, month - 1, day))
  );
}

export function formatMileage(mileage) {
  return i18n.t('common.mileageValue', {
    value: Number(mileage).toLocaleString(
      getAppLocale()
    ),
  });
}