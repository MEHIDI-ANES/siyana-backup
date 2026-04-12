import { MD3LightTheme, MD3DarkTheme, useTheme } from 'react-native-paper';

const brandColors = {
  primary: '#F22D1B',
  secondary: '#C61E14',
  tertiary: '#9DA1A1',
  success: '#57CA22',
  warning: '#FFA319',
  error: '#FF1943',
  info: '#33C2FF',
  black: '#0D1B2A',
  white: '#FFFFFF',
};

export const customLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...brandColors,
    background: '#F2F2F2',
    surface: '#FFFFFF',
    secondaryContainer: '#C61E14',
    primaryContainer: '#F22D1B',
    onPrimaryContainer: '#FFFFFF',
    onSecondaryContainer: '#FFFFFF',
    tertiaryContainer: '#0D1B2A',
    onTertiaryContainer: '#FFFFFF',
    outline: '#9DA1A1',
  }
};

export const customDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...brandColors,
    background: '#0D1B2A',
    surface: '#1B263B',
    secondaryContainer: '#C61E14',
    primaryContainer: '#F22D1B',
    onPrimaryContainer: '#FFFFFF',
    onSecondaryContainer: '#FFFFFF',
    tertiaryContainer: '#FFFFFF',
    onTertiaryContainer: '#0D1B2A',
    outline: '#9DA1A1',
    text: '#FFFFFF',
  }
};

export const useAppTheme = () => useTheme<typeof customLightTheme>();
