import { MD3LightTheme as DefaultTheme, useTheme } from 'react-native-paper';

export const customTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#00B4D8',
    secondary: '#0077B6',
    tertiary: '#9DA1A1',
    background: '#ebecf6',
    secondaryContainer: '#7b7d93',
    success: '#57CA22',
    warning: '#FFA319',
    error: '#FF1943',
    info: '#33C2FF',
    black: '#0D1B2A',
    white: '#FFFFFF',
    primaryAlt: '#000C57',
    primaryContainer: '#333586',
    tertiaryContainer: 'black',
    grey: '#676b6b'
  }
};
export const useAppTheme = () => useTheme<typeof customTheme>();
