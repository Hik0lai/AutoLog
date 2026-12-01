export const fuelTypes = {
  petrol: {
    label: 'Бензин',
    unit: 'л',
    consumptionUnit: 'л/100 км',
  },
  diesel: {
    label: 'Дизел',
    unit: 'л',
    consumptionUnit: 'л/100 км',
  },
  lpg: {
    label: 'Газ (LPG)',
    unit: 'л',
    consumptionUnit: 'л/100 км',
  },
  cng: {
    label: 'Метан (CNG)',
    unit: 'кг',
    consumptionUnit: 'кг/100 км',
  },
  electric: {
    label: 'Електричество',
    unit: 'kWh',
    consumptionUnit: 'kWh/100 км',
  },
};

function isValidMileage(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isInteger(Number(value)) &&
    Number(value) >= 0
  );
}

function isValidQuantity(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0
  );
}

// Изчисляване на средния разход за конкретно гориво.
export function calculateFuelConsumption(
  expenses,
  vehicleId,
  fuelType
) {
  if (
    !vehicleId ||
    !fuelTypes[fuelType] ||
    fuelType === 'electric'
  ) {
    return null;
  }

  const fuelExpenses = (expenses || [])
    .filter(
      (expense) =>
        expense.vehicle_id === vehicleId &&
        expense.category === 'fuel' &&
        expense.fuel_type === fuelType
    )
    .sort(
      (a, b) =>
        a.expense_date.localeCompare(b.expense_date) ||
        new Date(a.created_at).getTime() -
          new Date(b.created_at).getTime()
    );

  let startMileage = null;
  let previousMileage = null;
  let accumulatedQuantity = 0;

  const intervals = [];

  for (const expense of fuelExpenses) {
    // Невалиден запис прекъсва текущия интервал.
    if (
      !isValidMileage(expense.mileage) ||
      !isValidQuantity(expense.liters)
    ) {
      startMileage = null;
      previousMileage = null;
      accumulatedQuantity = 0;
      continue;
    }

    const mileage = Number(expense.mileage);
    const quantity = Number(expense.liters);
    const isFullTank = expense.full_tank === true;

    // Защита при некоректен или намален километраж.
    if (
      previousMileage !== null &&
      mileage < previousMileage
    ) {
      startMileage = null;
      accumulatedQuantity = 0;
    }

    previousMileage = mileage;

    // Изчакваме първото пълно зареждане.
    if (startMileage === null) {
      if (isFullTank) {
        startMileage = mileage;
        accumulatedQuantity = 0;
      }

      continue;
    }

    // Включваме междинните и крайното зареждане.
    accumulatedQuantity += quantity;

    if (!isFullTank) {
      continue;
    }

    const distance = mileage - startMileage;

    if (distance > 0) {
      intervals.push({
        startMileage,
        endMileage: mileage,
        distance,
        quantity: accumulatedQuantity,
        consumption:
          (accumulatedQuantity / distance) * 100,
        date: expense.expense_date,
      });
    }

    // Крайното пълнене става начало на нов интервал.
    startMileage = mileage;
    accumulatedQuantity = 0;
  }

  if (intervals.length === 0) {
    return null;
  }

  const totalDistance = intervals.reduce(
    (sum, interval) => sum + interval.distance,
    0
  );

  const totalQuantity = intervals.reduce(
    (sum, interval) => sum + interval.quantity,
    0
  );

  const averageConsumption =
    (totalQuantity / totalDistance) * 100;

  const latestInterval =
    intervals[intervals.length - 1];

  return {
    fuelType,
    fuelLabel: fuelTypes[fuelType].label,
    unit: fuelTypes[fuelType].unit,
    consumptionUnit:
      fuelTypes[fuelType].consumptionUnit,

    averageConsumption,
    latestConsumption: latestInterval.consumption,

    totalDistance,
    totalQuantity,

    intervalCount: intervals.length,
    intervals,
  };
}

// Изчисляване за всички видове гориво на автомобила.
export function getVehicleFuelConsumption(
  expenses,
  vehicleId
) {
  return Object.keys(fuelTypes)
    .filter((fuelType) => fuelType !== 'electric')
    .map((fuelType) =>
      calculateFuelConsumption(
        expenses,
        vehicleId,
        fuelType
      )
    )
    .filter(Boolean);
}