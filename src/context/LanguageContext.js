/**
 * Language Context
 * Σκοπός: Διαχείριση πολυγλωσσικότητας (English/Greek) σε όλη την εφαρμογή.
 * Λειτουργία: Παροχή μεταφράσεων, αποθήκευση προτίμησης στο localStorage, αυτόματος εντοπισμός γλώσσας από το URL στα blogs.
 * Δεδομένα: translations object, language state.
 */
'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

import { translations } from './translations';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const pathname = usePathname();
  const [language, setLanguage] = useState('en');

  // Effect to load language preference from localStorage on mount
  useEffect(() => {
    const storedLang = localStorage.getItem('languagePreference');
    if (storedLang && (storedLang === 'en' || storedLang === 'el')) {
      setLanguage(storedLang);
    } else {
      setLanguage('en');
    }
  }, []);

  // Force language based on URL path (specific for blog)
  useEffect(() => {
    if (!pathname) return;

    if (pathname.startsWith('/en/blog')) {
      if (language !== 'en') setLanguage('en');
    } else if (pathname.startsWith('/blog')) {
      if (language !== 'el') setLanguage('el');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Effect to save language preference to localStorage
  useEffect(() => {
    localStorage.setItem('languagePreference', language);
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'el' : 'en'));
  };

  const t = translations[language] || translations.en;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}