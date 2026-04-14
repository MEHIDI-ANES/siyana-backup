import { FC } from 'react';

const ThemeSettings: FC = () => {
  localStorage.setItem('appTheme', 'PureLightTheme');
  return null;
};

export default ThemeSettings;
