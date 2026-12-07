import colors from './colors';
import spacing from './spacing';


const typography = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    title: 28,
    display: 32,
  },

  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
};

export const screenIntro = {
  color: colors.textSubtle,
  fontSize: typography.sizes.sm,
  fontWeight: typography.weights.regular,
  letterSpacing: 0,
  lineHeight: 20,
  marginBottom: spacing.xs,
};

export const screenTitle = {
  color: colors.textHeading,
  fontSize: typography.sizes.title,
  fontWeight: typography.weights.bold,
  letterSpacing: 0,
  lineHeight: 34,
};

export default typography;
