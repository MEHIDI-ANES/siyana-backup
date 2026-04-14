import { customDarkTheme, customLightTheme } from '../custom-theme';

export default {
  light: {
    text: customLightTheme.colors.black,
    background: customLightTheme.colors.surface,
    tint: customLightTheme.colors.primary,
    tabIconDefault: customLightTheme.colors.tertiary,
    tabIconSelected: customLightTheme.colors.primary,
    secondary: customLightTheme.colors.secondary,
    surface: customLightTheme.colors.background
  },
  dark: {
    text: customDarkTheme.colors.text,
    background: customDarkTheme.colors.background,
    tint: customDarkTheme.colors.primary,
    tabIconDefault: customDarkTheme.colors.tertiary,
    tabIconSelected: customDarkTheme.colors.primary,
    secondary: customDarkTheme.colors.secondary,
    surface: customDarkTheme.colors.surface
  }
};
