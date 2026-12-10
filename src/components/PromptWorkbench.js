'use client';

import { useState, useRef, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  LuSparkles,
  LuNewspaper,
  LuUser,
  LuTrophy,
  LuBriefcase,
  LuLandmark,
  LuQuote,
  LuMountain,
  LuSiren,
  LuCompass,
  LuCopy,
  LuCheck,
  LuSun,
  LuMoon,
  LuShieldCheck,
  LuRotateCcw,
  LuWandSparkles,
  LuExternalLink,
  LuChevronDown,
  LuChevronUp,
  LuCamera,
  LuType,
  LuX,
  LuTriangleAlert,
  LuFileText,
} from 'react-icons/lu';
import {
  PROMPT_CATEGORIES,
  ETHICS_RULES,
  ASPECT_RATIO_OPTIONS,
  buildPromptSections,
} from '../data/journalistPrompts';

const THEME_STORAGE_KEY = 'pe-theme';
const THEME_CHANGE_EVENT = 'pe-theme-change';

const CATEGORY_ICONS = {
  sparkles: LuSparkles,
  newspaper: LuNewspaper,
  user: LuUser,
  trophy: LuTrophy,
  briefcase: LuBriefcase,
  landmark: LuLandmark,
  quote: LuQuote,
  mountain: LuMountain,
  siren: LuSiren,
  compass: LuCompass,
};

const AI_CHAT_LINKS = [
  { name: 'Microsoft Copilot', url: 'https://copilot.microsoft.com/' },
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Google Gemini', url: 'https://gemini.google.com/' },
];

function subscribeTheme(callback) {
  if (typeof window === 'undefined') return () => {};
  const handleChange = () => callback();
  window.addEventListener('storage', handleChange);
  window.addEventListener(THEME_CHANGE_EVENT, handleChange);
  return () => {
    window.removeEventListener('storage', handleChange);
    window.removeEventListener(THEME_CHANGE_EVENT, handleChange);
  };
}

function getThemeSnapshot() {
  if (typeof window === 'undefined') return 'light';
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function getServerThemeSnapshot() {
  return 'light';
}

function setStoredTheme(nextTheme) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

function getInitialFieldValues() {
  const defaults = {};
  for (const cat of PROMPT_CATEGORIES) {
    for (const p of cat.prompts) {
      for (const f of p.fields) {
        if (f.defaultValue && defaults[f.key] === undefined) {
          defaults[f.key] = f.defaultValue;
        }
      }
    }
  }
  return defaults;
}

function hasForbiddenMarkup(value) {
  if (!value) return false;
  return /\*\*|__|```|<\/?[a-z][^>]*>/i.test(value);
}

async function copyTextReliable(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback
    }
  }

  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export default function PromptWorkbench() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState(PROMPT_CATEGORIES[0].id);
  const [selectedPromptIds, setSelectedPromptIds] = useState({});
  const [fieldValues, setFieldValues] = useState(getInitialFieldValues);
  const [selectedRatioId, setSelectedRatioId] = useState('4:5');
  const [customRatioText, setCustomRatioText] = useState('');
  const [showFullRules, setShowFullRules] = useState(false);
  const [ethicsOpen, setEthicsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!ethicsOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setEthicsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ethicsOpen]);

  const activeCategory = useMemo(
    () => PROMPT_CATEGORIES.find((c) => c.id === selectedCategoryId) ?? PROMPT_CATEGORIES[0],
    [selectedCategoryId]
  );

  const activePrompt = useMemo(() => {
    const preferredId = selectedPromptIds[activeCategory.id];
    return (
      activeCategory.prompts.find((p) => p.id === preferredId) ?? activeCategory.prompts[0]
    );
  }, [activeCategory, selectedPromptIds]);

  const aspectRatioValue = useMemo(() => {
    if (selectedRatioId === 'custom') {
      return customRatioText.trim();
    }
    const found = ASPECT_RATIO_OPTIONS.find((opt) => opt.id === selectedRatioId);
    return found ? found.promptValue : '';
  }, [selectedRatioId, customRatioText]);

  const { contentBlock, rulesBlock, fullPrompt, missingRequired } = useMemo(
    () => buildPromptSections(activePrompt, fieldValues, aspectRatioValue),
    [activePrompt, fieldValues, aspectRatioValue]
  );

  const handleSelectCategory = (categoryId) => {
    setSelectedCategoryId(categoryId);
    setCopied(false);
  };

  const handleSelectPrompt = (promptId) => {
    setSelectedPromptIds((prev) => ({ ...prev, [activeCategory.id]: promptId }));
    setCopied(false);
  };

  const handleFieldChange = (key, value) => {
    setFieldValues((prev) => ({ ...prev, [key]: value }));
    if (copied) setCopied(false);
  };

  const handleFillExample = () => {
    if (!activePrompt.example) return;
    setFieldValues((prev) => {
      const next = { ...prev };
      for (const field of activePrompt.fields) {
        next[field.key] = activePrompt.example[field.key] ?? field.defaultValue ?? '';
      }
      return next;
    });
    setCopied(false);
  };

  const handleClearFields = () => {
    setFieldValues((prev) => {
      const next = { ...prev };
      for (const field of activePrompt.fields) {
        next[field.key] = field.defaultValue ?? '';
      }
      return next;
    });
    setSelectedRatioId('4:5');
    setCustomRatioText('');
    setCopied(false);
  };

  const handleCopyPrompt = async () => {
    const ok = await copyTextReliable(fullPrompt);
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2600);
  };

  const ActiveCategoryIcon = CATEGORY_ICONS[activeCategory.iconKey] ?? LuSparkles;
  const isDark = theme === 'dark';

  return (
    <div className={`pe-root ${isDark ? 'pe-dark' : 'pe-light'} pb-24 lg:pb-12`}>
      {/* Sticky Top Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--pe-header-bg)',
          borderColor: 'var(--pe-border)',
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--pe-accent-soft)',
                borderColor: 'var(--pe-accent-border)',
                color: 'var(--pe-accent)',
              }}
            >
              <LuFileText size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">
                Οδηγός Prompts για Δημοσιογράφους
              </h1>
              <p
                className="hidden truncate text-xs sm:block"
                style={{ color: 'var(--pe-ink-muted)' }}
              >
                Διάλεξε θέμα, συμπλήρωσε τα πεδία &amp; αντέγραψε με 1 κλικ για το AI chat σου
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setEthicsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm cursor-pointer"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                color: 'var(--pe-ink)',
              }}
            >
              <LuShieldCheck size={16} style={{ color: 'var(--pe-accent)' }} />
              <span className="hidden sm:inline">Κανόνες Δεοντολογίας</span>
              <span className="sm:hidden">Δεοντολογία</span>
            </button>

            <button
              type="button"
              onClick={() => setStoredTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Εναλλαγή σε φωτεινό θέμα' : 'Εναλλαγή σε σκοτεινό θέμα'}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm cursor-pointer"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                color: 'var(--pe-ink)',
              }}
            >
              {isDark ? <LuSun size={16} /> : <LuMoon size={16} />}
              <span className="hidden md:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Category Strip */}
        <div
          className="border-t px-4 py-2.5 lg:hidden"
          style={{ borderColor: 'var(--pe-border)' }}
        >
          <div className="pe-scroll flex gap-2 overflow-x-auto pb-1">
            {PROMPT_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.iconKey] ?? LuSparkles;
              const isSelected = category.id === activeCategory.id;
              const activeBg = category.isUrgent
                ? 'var(--pe-urgent-soft)'
                : 'var(--pe-accent-soft)';
              const activeBorder = category.isUrgent
                ? 'var(--pe-urgent-border)'
                : 'var(--pe-accent-border)';
              const activeInk = category.isUrgent ? 'var(--pe-urgent)' : 'var(--pe-accent)';

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleSelectCategory(category.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? activeBg : 'var(--pe-surface)',
                    borderColor: isSelected ? activeBorder : 'var(--pe-border)',
                    color: isSelected ? activeInk : 'var(--pe-ink-muted)',
                  }}
                >
                  <Icon size={14} />
                  <span>{category.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-6 sm:px-6 lg:flex-row lg:items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden w-72 shrink-0 lg:block lg:sticky lg:top-24">
          <div
            className="rounded-2xl border p-3"
            style={{
              backgroundColor: 'var(--pe-surface)',
              borderColor: 'var(--pe-border)',
              boxShadow: 'var(--pe-shadow)',
            }}
          >
            <div className="px-2 pb-2 pt-1">
              <p
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--pe-ink-subtle)' }}
              >
                Θεματικές Κατηγορίες ({PROMPT_CATEGORIES.length})
              </p>
            </div>

            <nav aria-label="Θεματικές Κατηγορίες" className="flex flex-col gap-1">
              {PROMPT_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category.iconKey] ?? LuSparkles;
                const isSelected = category.id === activeCategory.id;
                const activeBg = category.isUrgent
                  ? 'var(--pe-urgent-soft)'
                  : 'var(--pe-accent-soft)';
                const activeBorder = category.isUrgent
                  ? 'var(--pe-urgent-border)'
                  : 'var(--pe-accent-border)';
                const activeInk = category.isUrgent ? 'var(--pe-urgent)' : 'var(--pe-accent)';

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleSelectCategory(category.id)}
                    className="flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? activeBg : 'transparent',
                      borderColor: isSelected ? activeBorder : 'transparent',
                    }}
                  >
                    <span
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--pe-surface)'
                          : 'var(--pe-surface-alt)',
                        borderColor: isSelected ? activeBorder : 'var(--pe-border)',
                        color: isSelected ? activeInk : 'var(--pe-ink-muted)',
                      }}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate text-sm font-semibold"
                        style={{
                          color: isSelected ? activeInk : 'var(--pe-ink)',
                        }}
                      >
                        {category.title}
                      </span>
                      <span
                        className="mt-0.5 flex items-center justify-between text-xs"
                        style={{ color: 'var(--pe-ink-subtle)' }}
                      >
                        <span className="truncate">{category.subtitle}</span>
                        <span className="ml-2 shrink-0 font-medium">
                          {category.prompts.length > 1
                            ? `${category.prompts.length} formats`
                            : '1 format'}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Center + Right Workspace */}
        <div className="min-w-0 flex-1 space-y-6">
          {/* Active Category Hero + Prompt Format Switcher */}
          <section
            className="rounded-2xl border p-5 sm:p-6"
            style={{
              backgroundColor: 'var(--pe-surface)',
              borderColor: 'var(--pe-border)',
              boxShadow: 'var(--pe-shadow)',
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: activeCategory.isUrgent
                      ? 'var(--pe-urgent-soft)'
                      : 'var(--pe-accent-soft)',
                    borderColor: activeCategory.isUrgent
                      ? 'var(--pe-urgent-border)'
                      : 'var(--pe-accent-border)',
                    color: activeCategory.isUrgent ? 'var(--pe-urgent)' : 'var(--pe-accent)',
                  }}
                >
                  <ActiveCategoryIcon size={22} />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                    {activeCategory.title}
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--pe-ink-muted)' }}>
                    {activePrompt.description}
                  </p>
                </div>
              </div>

              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--pe-surface-alt)',
                  borderColor: 'var(--pe-border)',
                  color: 'var(--pe-ink-muted)',
                }}
              >
                {activePrompt.hasPhotoIntegrity ? (
                  <>
                    <LuCamera size={14} style={{ color: 'var(--pe-accent)' }} />
                    <span>Απαιτείται φωτογραφία</span>
                  </>
                ) : (
                  <>
                    <LuType size={14} style={{ color: 'var(--pe-accent)' }} />
                    <span>Κάρτα κειμένου — χωρίς φωτογραφία</span>
                  </>
                )}
              </span>
            </div>

            {activeCategory.prompts.length > 1 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {activeCategory.prompts.map((prompt) => {
                  const isActive = prompt.id === activePrompt.id;
                  return (
                    <button
                      key={prompt.id}
                      type="button"
                      onClick={() => handleSelectPrompt(prompt.id)}
                      className="rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm cursor-pointer"
                      style={{
                        backgroundColor: isActive
                          ? 'var(--pe-accent)'
                          : 'var(--pe-surface-alt)',
                        borderColor: isActive ? 'var(--pe-accent)' : 'var(--pe-border)',
                        color: isActive ? '#ffffff' : 'var(--pe-ink)',
                      }}
                    >
                      {prompt.name}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Two-column Workbench Grid: Form (Left) + Output & Copy (Right) */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
            {/* Step 1: Form Fields */}
            <section
              className="rounded-2xl border p-5 sm:p-6 xl:col-span-6"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                boxShadow: 'var(--pe-shadow)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--pe-border)' }}>
                <div>
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--pe-accent)' }}
                  >
                    Βήμα 1
                  </span>
                  <h3 className="text-lg font-bold">Στοιχεία Άρθρου / Εικόνας</h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFillExample}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pe-surface-alt)',
                      borderColor: 'var(--pe-border)',
                      color: 'var(--pe-ink)',
                    }}
                    title="Συμπλήρωσε ένα ενδεικτικό παράδειγμα"
                  >
                    <LuWandSparkles size={14} style={{ color: 'var(--pe-accent)' }} />
                    <span>Παράδειγμα</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFields}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pe-surface-alt)',
                      borderColor: 'var(--pe-border)',
                      color: 'var(--pe-ink-muted)',
                    }}
                    title="Επαναφορά πεδίων"
                  >
                    <LuRotateCcw size={14} />
                    <span>Καθαρισμός</span>
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {activePrompt.fields.map((field) => {
                  const value = fieldValues[field.key] ?? '';
                  const markupWarning = hasForbiddenMarkup(value);
                  const inputId = `pe-field-${activePrompt.id}-${field.key}`;

                  return (
                    <div key={field.key}>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor={inputId}
                          className="text-sm font-semibold"
                          style={{ color: 'var(--pe-ink)' }}
                        >
                          {field.label}
                        </label>
                        <span
                          className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: field.required
                              ? 'var(--pe-accent-soft)'
                              : 'var(--pe-surface-alt)',
                            color: field.required
                              ? 'var(--pe-accent)'
                              : 'var(--pe-ink-subtle)',
                          }}
                        >
                          {field.required ? 'Υποχρεωτικό' : 'Προαιρετικό'}
                        </span>
                      </div>

                      {field.multiline ? (
                        <textarea
                          id={inputId}
                          rows={3}
                          value={value}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed transition-colors resize-y"
                          style={{
                            backgroundColor: 'var(--pe-surface-alt)',
                            borderColor: markupWarning
                              ? 'var(--pe-urgent)'
                              : 'var(--pe-border-strong)',
                            color: 'var(--pe-ink)',
                          }}
                        />
                      ) : (
                        <input
                          id={inputId}
                          type="text"
                          value={value}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-sm transition-colors"
                          style={{
                            backgroundColor: 'var(--pe-surface-alt)',
                            borderColor: markupWarning
                              ? 'var(--pe-urgent)'
                              : 'var(--pe-border-strong)',
                            color: 'var(--pe-ink)',
                          }}
                        />
                      )}

                      {field.hint && !markupWarning && (
                        <p className="mt-1 text-xs" style={{ color: 'var(--pe-ink-subtle)' }}>
                          {field.hint}
                        </p>
                      )}

                      {markupWarning && (
                        <p
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium"
                          style={{ color: 'var(--pe-urgent)' }}
                        >
                          <LuTriangleAlert size={14} className="shrink-0" />
                          <span>
                            Μην βάζεις **, __ ή HTML tags — γράψε σκέτο κείμενο, το AI δίνει
                            έμφαση μόνο του.
                          </span>
                        </p>
                      )}
                    </div>
                  );
                })}

                {/* Aspect Ratio / Platform Selector */}
                <div className="pt-2">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold" style={{ color: 'var(--pe-ink)' }}>
                      Πλατφόρμα / Αναλογία
                    </span>
                    <span
                      className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--pe-surface-alt)',
                        color: 'var(--pe-ink-subtle)',
                      }}
                    >
                      Mobile-first
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2">
                    {ASPECT_RATIO_OPTIONS.map((option) => {
                      const isSelected = selectedRatioId === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => {
                            setSelectedRatioId(option.id);
                            setCopied(false);
                          }}
                          className="rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer"
                          style={{
                            backgroundColor: isSelected
                              ? 'var(--pe-accent-soft)'
                              : 'var(--pe-surface-alt)',
                            borderColor: isSelected
                              ? 'var(--pe-accent-border)'
                              : 'var(--pe-border)',
                          }}
                        >
                          <span
                            className="block text-xs font-bold"
                            style={{
                              color: isSelected ? 'var(--pe-accent)' : 'var(--pe-ink)',
                            }}
                          >
                            {option.label}
                          </span>
                          <span
                            className="block text-[11px]"
                            style={{ color: 'var(--pe-ink-subtle)' }}
                          >
                            {option.sublabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {selectedRatioId === 'custom' && (
                    <input
                      type="text"
                      value={customRatioText}
                      onChange={(e) => {
                        setCustomRatioText(e.target.value);
                        if (copied) setCopied(false);
                      }}
                      placeholder="π.χ. 16:9 για εξώφυλλο άρθρου / YouTube"
                      className="mt-2.5 w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      style={{
                        backgroundColor: 'var(--pe-surface-alt)',
                        borderColor: 'var(--pe-border-strong)',
                        color: 'var(--pe-ink)',
                      }}
                    />
                  )}
                </div>
              </div>
            </section>

            {/* Step 2: Live Final Prompt & Copy */}
            <section
              className="rounded-2xl border p-5 sm:p-6 xl:col-span-6 xl:sticky xl:top-24"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                boxShadow: 'var(--pe-shadow)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--pe-border)' }}>
                <div>
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--pe-accent)' }}
                  >
                    Βήμα 2
                  </span>
                  <h3 className="text-lg font-bold">Τελικό Prompt προς Αντιγραφή</h3>
                </div>

                <span
                  className="pe-mono rounded-lg border px-2.5 py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--pe-surface-alt)',
                    borderColor: 'var(--pe-border)',
                    color: 'var(--pe-ink-subtle)',
                  }}
                >
                  {fullPrompt.length} χαρακτήρες
                </span>
              </div>

              {/* Missing required fields notice */}
              {missingRequired.length > 0 && (
                <div
                  className="mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--pe-warn-bg)',
                    borderColor: 'var(--pe-warn-border)',
                    color: 'var(--pe-warn-ink)',
                  }}
                >
                  <LuTriangleAlert size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold">Υποχρεωτικά πεδία που λείπουν: </span>
                    <span>{missingRequired.join(', ')}</span>
                  </div>
                </div>
              )}

              {/* Primary One-Click Copy Button */}
              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition-all cursor-pointer"
                  style={{
                    backgroundColor: copied ? 'var(--pe-success)' : 'var(--pe-accent)',
                  }}
                >
                  {copied ? (
                    <>
                      <LuCheck size={18} />
                      <span>Αντιγράφηκε! Κάνε paste στο AI chat σου</span>
                    </>
                  ) : (
                    <>
                      <LuCopy size={18} />
                      <span>Αντιγραφή Τελικού Prompt</span>
                    </>
                  )}
                </button>

                {activePrompt.hasPhotoIntegrity && (
                  <p
                    className="mt-2.5 flex items-center gap-1.5 text-xs"
                    style={{ color: 'var(--pe-ink-muted)' }}
                  >
                    <LuCamera size={14} className="shrink-0" style={{ color: 'var(--pe-accent)' }} />
                    <span>
                      Μην ξεχάσεις να ανεβάσεις/επισυνάψεις τη φωτογραφία σου μαζί με το prompt στο
                      AI chat.
                    </span>
                  </p>
                )}
              </div>

              {/* Quick AI Chat Links */}
              <div
                className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5"
                style={{
                  backgroundColor: 'var(--pe-surface-alt)',
                  borderColor: 'var(--pe-border)',
                }}
              >
                <span className="text-xs font-semibold" style={{ color: 'var(--pe-ink-muted)' }}>
                  Άνοιγμα AI Chat:
                </span>
                {AI_CHAT_LINKS.map((chat) => (
                  <a
                    key={chat.name}
                    href={chat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: 'var(--pe-surface)',
                      borderColor: 'var(--pe-border)',
                      color: 'var(--pe-ink)',
                    }}
                  >
                    <span>{chat.name}</span>
                    <LuExternalLink size={12} style={{ color: 'var(--pe-ink-subtle)' }} />
                  </a>
                ))}
              </div>

              {/* Live Prompt Preview Box */}
              <div
                className="mt-4 overflow-hidden rounded-xl border"
                style={{
                  backgroundColor: 'var(--pe-code-bg)',
                  borderColor: 'var(--pe-border)',
                }}
              >
                <div
                  className="flex items-center justify-between border-b px-3.5 py-2 text-xs"
                  style={{
                    backgroundColor: 'var(--pe-surface-alt)',
                    borderColor: 'var(--pe-border)',
                    color: 'var(--pe-ink-muted)',
                  }}
                >
                  <span className="font-semibold">Προεπισκόπηση Περιεχομένου</span>
                  <span>Σταθεροί κανόνες: πάντα ενεργοί</span>
                </div>

                <pre
                  className="pe-mono pe-scroll max-h-64 overflow-y-auto whitespace-pre-wrap break-words p-3.5 text-xs leading-relaxed"
                  style={{ color: 'var(--pe-ink)' }}
                >
                  {contentBlock}
                </pre>

                <div className="border-t" style={{ borderColor: 'var(--pe-border)' }}>
                  <button
                    type="button"
                    onClick={() => setShowFullRules((prev) => !prev)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pe-surface-alt)',
                      color: 'var(--pe-ink-muted)',
                    }}
                  >
                    <span>
                      {showFullRules
                        ? 'Απόκρυψη σταθερών κανόνων & τελικού ελέγχου'
                        : 'Εμφάνιση πλήρους prompt (μαζί με όλους τους κανόνες)'}
                    </span>
                    {showFullRules ? <LuChevronUp size={16} /> : <LuChevronDown size={16} />}
                  </button>

                  {showFullRules && (
                    <pre
                      className="pe-mono pe-scroll max-h-72 overflow-y-auto whitespace-pre-wrap break-words border-t p-3.5 text-[11px] leading-relaxed"
                      style={{
                        borderColor: 'var(--pe-border)',
                        color: 'var(--pe-ink-muted)',
                      }}
                    >
                      {rulesBlock}
                    </pre>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Copy Bar */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 border-t px-4 py-3 backdrop-blur-md lg:hidden"
        style={{
          backgroundColor: 'var(--pe-header-bg)',
          borderColor: 'var(--pe-border)',
        }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold" style={{ color: 'var(--pe-ink)' }}>
              {activeCategory.title}
            </p>
            <p className="truncate text-[11px]" style={{ color: 'var(--pe-ink-subtle)' }}>
              {activePrompt.name}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyPrompt}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm cursor-pointer"
            style={{
              backgroundColor: copied ? 'var(--pe-success)' : 'var(--pe-accent)',
            }}
          >
            {copied ? <LuCheck size={16} /> : <LuCopy size={16} />}
            <span>{copied ? 'Αντιγράφηκε!' : 'Αντιγραφή Prompt'}</span>
          </button>
        </div>
      </div>

      {/* Ethics & Quick Guide Modal */}
      {ethicsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pe-ethics-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setEthicsOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border p-5 sm:p-6"
            style={{
              backgroundColor: 'var(--pe-surface)',
              borderColor: 'var(--pe-border)',
              color: 'var(--pe-ink)',
              boxShadow: 'var(--pe-shadow)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--pe-border)' }}>
              <div className="flex items-center gap-2.5">
                <LuShieldCheck size={22} style={{ color: 'var(--pe-accent)' }} />
                <h2 id="pe-ethics-title" className="text-lg font-bold">
                  Κανόνες Δεοντολογίας &amp; Οδηγίες Χρήσης
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEthicsOpen(false)}
                aria-label="Κλείσιμο παραθύρου"
                className="rounded-lg border p-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--pe-surface-alt)',
                  borderColor: 'var(--pe-border)',
                  color: 'var(--pe-ink-muted)',
                }}
              >
                <LuX size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {ETHICS_RULES.map((rule) => (
                <div
                  key={rule.title}
                  className="rounded-xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--pe-surface-alt)',
                    borderColor: 'var(--pe-border)',
                  }}
                >
                  <p className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--pe-accent)' }}>
                    {rule.title}
                  </p>
                  <p className="mt-1 text-sm" style={{ color: 'var(--pe-ink)' }}>
                    {rule.text}
                  </p>
                </div>
              ))}
            </div>

            <div
              className="mt-5 rounded-xl border p-4"
              style={{
                backgroundColor: 'var(--pe-accent-soft)',
                borderColor: 'var(--pe-accent-border)',
              }}
            >
              <p className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--pe-accent)' }}>
                Πώς χρησιμοποιείται σε 3 βήματα
              </p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs sm:text-sm" style={{ color: 'var(--pe-ink)' }}>
                <li>Διάλεξε τη θεματική κατηγορία και το format που ταιριάζει στην ανάρτηση.</li>
                <li>
                  Συμπλήρωσε μόνο όσα πεδία χρειάζεσαι — τα κενά προαιρετικά πεδία παραλείπονται
                  αυτόματα.
                </li>
                <li>
                  Πάτα <strong>Αντιγραφή Τελικού Prompt</strong> και κάνε paste στο Microsoft
                  Copilot, ChatGPT ή Gemini (μαζί με την αυθεντική φωτογραφία).
                </li>
              </ol>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setEthicsOpen(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--pe-accent)' }}
              >
                Κατανοητό
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
