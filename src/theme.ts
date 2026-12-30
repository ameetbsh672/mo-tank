import { useColorScheme } from 'react-native';

const light = {
  bg: '#EFF5F5',
  card: '#FFFFFF',
  ink: '#0E2A2F',
  muted: '#4A6268',
  line: '#CBDADB',
  water: '#176F8A',
  onWater: '#FFFFFF',
  waterSoft: '#D3E8EE',
  warn: '#A63D16',
  warnSoft: '#FBE6DD',
  ok: '#23693F',
};
const dark: typeof light = {
  bg: '#0B1719',
  card: '#13262A',
  ink: '#E8F2F2',
  muted: '#9DB3B6',
  line: '#2B474D',
  water: '#5CBBD6',
  onWater: '#04212A',
  waterSoft: '#1B3C46',
  warn: '#F59B73',
  warnSoft: '#3B2118',
  ok: '#7CCB98',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
