import i18n from '../i18n';

const fuelAliases = {
  petrol: 'petrol',
  gasoline: 'petrol',
  benzine: 'petrol',
  'бензин': 'petrol',

  diesel: 'diesel',
  'дизел': 'diesel',

  hybrid: 'hybrid',
  'хибрид': 'hybrid',

  electric: 'electric',
  'електрически': 'electric',
  'електричество': 'electric',

  lpg: 'lpg',
  gas: 'lpg',
  'газ': 'lpg',
  'пропан': 'lpg',
  'пропан-бутан': 'lpg',

  cng: 'cng',
  methane: 'cng',
  'метан': 'cng',

  none: 'none',
  'няма': 'none',
};

export function normalizeFuelType(fuel) {
  if (!fuel) return null;

  const normalized = String(fuel)
    .trim()
    .toLowerCase();

  return fuelAliases[normalized] || normalized;
}

export function getFuelLabel(
  fuel,
  t = i18n.t.bind(i18n)
) {
  if (!fuel) {
    return t('garage.notSpecified');
  }

  const normalized = normalizeFuelType(fuel);

  return t(`fuelTypes.${normalized}`, {
    defaultValue: String(fuel),
  });
}

export function getFuelUnit(
  fuel,
  t = i18n.t.bind(i18n)
) {
  const normalized = normalizeFuelType(fuel);

  if (normalized === 'electric') {
    return 'kWh';
  }

  if (normalized === 'cng') {
    return t('fuelConsumption.units.kg');
  }

  return t('fuelConsumption.units.liter');
}
