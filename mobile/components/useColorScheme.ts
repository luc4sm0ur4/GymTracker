import { useColorScheme as useCoreColorScheme } from 'react-native';

export function useColorScheme(): 'light' | 'dark' {
  const coreScheme = useCoreColorScheme();
  return coreScheme === 'dark' ? 'dark' : 'light';
}