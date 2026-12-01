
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

export function getReminderStatus(reminder) {
  if (reminder.is_completed) {
    return {
      type: 'completed',
      label: 'Изпълнено',
      color: statusColors.completed,
    };
  }

  const remainingDays = getRemainingDays(
    reminder.due_date
  );

  const remainingKm =
    reminder.due_mileage != null &&
    reminder.vehicle?.mileage != null
      ? Number(reminder.due_mileage) -
        Number(reminder.vehicle.mileage)
      : null;

  const notifyDays = reminder.notify_days_before ?? 7;
  const notifyKm = reminder.notify_km_before ?? 500;

  const overdueMessages = [];
  const upcomingMessages = [];
  const normalMessages = [];

  if (remainingDays !== null) {
    if (remainingDays < 0) {
      overdueMessages.push(
        `Просрочено с ${Math.abs(remainingDays)} дни`
      );
    } else if (remainingDays === 0) {
      upcomingMessages.push(
        'Крайният срок е днес'
      );
    } else if (remainingDays <= notifyDays) {
      upcomingMessages.push(
        `Остават ${remainingDays} дни`
      );
    } else {
      normalMessages.push(
        `Остават ${remainingDays} дни`
      );
    }
  }

  if (remainingKm !== null) {
    if (remainingKm < 0) {
      overdueMessages.push(
        `Просрочено с ${Math.abs(
          remainingKm
        ).toLocaleString('bg-BG')} км`
      );
    } else if (remainingKm === 0) {
      upcomingMessages.push(
        'Достигнат е крайният километраж'
      );
    } else if (remainingKm <= notifyKm) {
      upcomingMessages.push(
        `Остават ${remainingKm.toLocaleString(
          'bg-BG'
        )} км`
      );
    } else {
      normalMessages.push(
        `Остават ${remainingKm.toLocaleString(
          'bg-BG'
        )} км`
      );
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
    label: normalMessages.join(' • ') || 'Активно',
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

  const [year, month, day] = date.split('-');

  return `${day}.${month}.${year}`;
}

export function formatMileage(mileage) {
  return `${Number(mileage).toLocaleString('bg-BG')} км`;
}
