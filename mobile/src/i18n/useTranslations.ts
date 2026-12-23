import { useEffect, useMemo, useState } from 'react';
import { settingsService } from '../services/settingsService';
import { AppLanguage, getTranslations, TranslationDictionary } from './translations';

export function useTranslations(): { t: TranslationDictionary; language: AppLanguage } {
  const [language, setLanguage] = useState<AppLanguage>('pt-BR');

  useEffect(() => {
    setLanguage(settingsService.getSettings().language);
    return settingsService.subscribe((updated) => {
      setLanguage(updated.language);
    });
  }, []);

  const t = useMemo(() => getTranslations(language), [language]);

  return { t, language };
}
