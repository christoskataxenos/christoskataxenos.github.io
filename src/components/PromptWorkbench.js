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
  LuArrowLeft,
  LuArrowRight,
  LuPlus,
  LuCircleCheck,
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

const WIZARD_STEPS = [
  { num: 1, label: 'Επιλογή θέματος' },
  { num: 2, label: 'Συμπλήρωση' },
  { num: 3, label: 'Αντιγραφή' },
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

function scrollToTopSmooth() {
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export default function PromptWorkbench() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [step, setStep] = useState(1);
  const [selectedCategoryId, setSelectedCategoryId] = useState(PROMPT_CATEGORIES[0].id);
  const [selectedPromptIds, setSelectedPromptIds] = useState({});
  const [fieldValues, setFieldValues] = useState(getInitialFieldValues);
  const [selectedRatioId, setSelectedRatioId] = useState('4:5');
  const [customRatioText, setCustomRatioText] = useState('');
  const [attemptedNext, setAttemptedNext] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showRawPrompt, setShowRawPrompt] = useState(false);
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

  const coreFields = useMemo(
    () => activePrompt.fields.filter((f) => !f.advanced),
    [activePrompt]
  );

  const advancedFields = useMemo(
    () => activePrompt.fields.filter((f) => f.advanced),
    [activePrompt]
  );

  const primaryRatios = useMemo(
    () => ASPECT_RATIO_OPTIONS.filter((o) => o.primary),
    []
  );

  const secondaryRatios = useMemo(
    () => ASPECT_RATIO_OPTIONS.filter((o) => !o.primary),
    []
  );

  const aspectRatioOption = useMemo(
    () => ASPECT_RATIO_OPTIONS.find((opt) => opt.id === selectedRatioId),
    [selectedRatioId]
  );

  const aspectRatioValue = useMemo(() => {
    if (selectedRatioId === 'custom') {
      return customRatioText.trim();
    }
    return aspectRatioOption ? aspectRatioOption.promptValue : '';
  }, [selectedRatioId, customRatioText, aspectRatioOption]);

  const { fullPrompt, missingRequired } = useMemo(
    () => buildPromptSections(activePrompt, fieldValues, aspectRatioValue),
    [activePrompt, fieldValues, aspectRatioValue]
  );

  const summaryItems = useMemo(() => {
    const items = [];
    for (const field of activePrompt.fields) {
      const val = (fieldValues[field.key] ?? '').trim();
      if (val) {
        items.push({ key: field.key, label: field.label, value: val });
      }
    }
    return items;
  }, [activePrompt, fieldValues]);

  const handleChooseCategory = (categoryId) => {
    setSelectedCategoryId(categoryId);
    setAttemptedNext(false);
    setShowAdvanced(false);
    setCopied(false);
    setStep(2);
    scrollToTopSmooth();
  };

  const handleSelectPrompt = (promptId) => {
    setSelectedPromptIds((prev) => ({ ...prev, [activeCategory.id]: promptId }));
    setAttemptedNext(false);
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
    setAttemptedNext(false);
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
    setAttemptedNext(false);
    setCopied(false);
  };

  const handleGoToStep3 = () => {
    if (missingRequired.length > 0) {
      setAttemptedNext(true);
      const firstMissing = activePrompt.fields.find(
        (f) => f.required && !(fieldValues[f.key] ?? '').trim()
      );
      if (firstMissing && typeof document !== 'undefined') {
        const el = document.getElementById(`pe-field-${activePrompt.id}-${firstMissing.key}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
        }
      }
      return;
    }

    setAttemptedNext(false);
    setCopied(false);
    setShowRawPrompt(false);
    setStep(3);
    scrollToTopSmooth();
  };

  const handleStartNew = () => {
    handleClearFields();
    setShowAdvanced(false);
    setShowRawPrompt(false);
    setStep(1);
    scrollToTopSmooth();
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
    }, 3000);
  };

  const renderFieldInput = (field) => {
    const value = fieldValues[field.key] ?? '';
    const isMissingError = attemptedNext && field.required && !value.trim();
    const markupWarning = hasForbiddenMarkup(value);
    const inputId = `pe-field-${activePrompt.id}-${field.key}`;

    return (
      <div key={field.key}>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={inputId}
            className="text-sm font-semibold sm:text-base"
            style={{ color: 'var(--pe-ink)' }}
          >
            {field.label}
          </label>
          {field.required && (
            <span
              className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: isMissingError ? 'var(--pe-urgent-soft)' : 'var(--pe-accent-soft)',
                color: isMissingError ? 'var(--pe-urgent)' : 'var(--pe-accent)',
              }}
            >
              Υποχρεωτικό
            </span>
          )}
        </div>

        {field.multiline ? (
          <textarea
            id={inputId}
            rows={3}
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className="w-full rounded-xl border px-4 py-3 text-base leading-relaxed transition-colors resize-y"
            style={{
              backgroundColor: 'var(--pe-surface-alt)',
              borderColor:
                isMissingError || markupWarning ? 'var(--pe-urgent)' : 'var(--pe-border-strong)',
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
            className="w-full rounded-xl border px-4 py-3 text-base transition-colors"
            style={{
              backgroundColor: 'var(--pe-surface-alt)',
              borderColor:
                isMissingError || markupWarning ? 'var(--pe-urgent)' : 'var(--pe-border-strong)',
              color: 'var(--pe-ink)',
            }}
          />
        )}

        {isMissingError && (
          <p
            className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--pe-urgent)' }}
          >
            <LuTriangleAlert size={14} className="shrink-0" />
            <span>Συμπλήρωσε αυτό το πεδίο για να συνεχίσεις.</span>
          </p>
        )}

        {!isMissingError && field.hint && !markupWarning && (
          <p className="mt-1.5 text-xs" style={{ color: 'var(--pe-ink-subtle)' }}>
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
              Μην βάζεις **, __ ή HTML tags — γράψε σκέτο κείμενο, το AI δίνει έμφαση μόνο του.
            </span>
          </p>
        )}
      </div>
    );
  };

  const ActiveCategoryIcon = CATEGORY_ICONS[activeCategory.iconKey] ?? LuSparkles;
  const isDark = theme === 'dark';

  return (
    <div className={`pe-root ${isDark ? 'pe-dark' : 'pe-light'} pb-14`}>
      {/* Minimal Sticky Top Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--pe-header-bg)',
          borderColor: 'var(--pe-border)',
        }}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setStep(1);
              scrollToTopSmooth();
            }}
            className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--pe-accent-soft)',
                borderColor: 'var(--pe-accent-border)',
                color: 'var(--pe-accent)',
              }}
            >
              <LuFileText size={18} />
            </div>
            <span className="truncate text-sm font-bold tracking-tight sm:text-base">
              Οδηγός Prompts για Δημοσιογράφους
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setEthicsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                color: 'var(--pe-ink-muted)',
              }}
            >
              <LuShieldCheck size={15} style={{ color: 'var(--pe-accent)' }} />
              <span>Δεοντολογία</span>
            </button>

            <button
              type="button"
              onClick={() => setStoredTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Εναλλαγή σε φωτεινό θέμα' : 'Εναλλαγή σε σκοτεινό θέμα'}
              className="inline-flex items-center justify-center rounded-lg border p-2 transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                color: 'var(--pe-ink)',
              }}
            >
              {isDark ? <LuSun size={16} /> : <LuMoon size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Single-Column Guided Wizard Container */}
      <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
        {/* 3-Step Progress Bar */}
        <nav aria-label="Βήματα οδηγού" className="mb-7">
          <ol className="grid grid-cols-3 gap-2">
            {WIZARD_STEPS.map((item) => {
              const isCurrent = step === item.num;
              const isCompleted = step > item.num;
              const canClick = isCompleted;

              return (
                <li key={item.num}>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => {
                      if (!canClick) return;
                      setStep(item.num);
                      scrollToTopSmooth();
                    }}
                    className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      canClick ? 'cursor-pointer' : 'cursor-default'
                    }`}
                    style={{
                      backgroundColor: isCurrent
                        ? 'var(--pe-accent-soft)'
                        : 'var(--pe-surface)',
                      borderColor: isCurrent
                        ? 'var(--pe-accent-border)'
                        : 'var(--pe-border)',
                    }}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{
                        backgroundColor: isCurrent
                          ? 'var(--pe-accent)'
                          : isCompleted
                            ? 'var(--pe-success)'
                            : 'var(--pe-surface-alt)',
                        color: isCurrent || isCompleted ? '#ffffff' : 'var(--pe-ink-subtle)',
                      }}
                    >
                      {isCompleted ? <LuCheck size={13} /> : item.num}
                    </span>
                    <span
                      className="truncate text-xs font-semibold sm:text-sm"
                      style={{
                        color: isCurrent
                          ? 'var(--pe-accent)'
                          : isCompleted
                            ? 'var(--pe-ink)'
                            : 'var(--pe-ink-subtle)',
                      }}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* STEP 1: Choose Topic */}
        {step === 1 && (
          <section className="space-y-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Τι θέλεις να φτιάξεις σήμερα;
              </h1>
              <p className="mt-1.5 text-sm sm:text-base" style={{ color: 'var(--pe-ink-muted)' }}>
                Διάλεξε το θέμα της δημοσίευσής σου και θα σε καθοδηγήσουμε βήμα-βήμα.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {PROMPT_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category.iconKey] ?? LuSparkles;

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleChooseCategory(category.id)}
                    className="group flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all hover:translate-y-[-1px] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pe-surface)',
                      borderColor: category.isUrgent
                        ? 'var(--pe-urgent-border)'
                        : 'var(--pe-border)',
                      boxShadow: 'var(--pe-shadow)',
                    }}
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: category.isUrgent
                          ? 'var(--pe-urgent-soft)'
                          : 'var(--pe-accent-soft)',
                        borderColor: category.isUrgent
                          ? 'var(--pe-urgent-border)'
                          : 'var(--pe-accent-border)',
                        color: category.isUrgent ? 'var(--pe-urgent)' : 'var(--pe-accent)',
                      }}
                    >
                      <Icon size={20} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-base font-bold leading-snug"
                          style={{ color: 'var(--pe-ink)' }}
                        >
                          {category.title}
                        </span>
                        {category.isUrgent && (
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-bold"
                            style={{
                              backgroundColor: 'var(--pe-urgent-soft)',
                              color: 'var(--pe-urgent)',
                            }}
                          >
                            Έκτακτο
                          </span>
                        )}
                        {category.noPhotoBadge && (
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'var(--pe-surface-alt)',
                              color: 'var(--pe-ink-subtle)',
                            }}
                          >
                            Χωρίς φωτό
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-1 text-xs leading-relaxed sm:text-sm"
                        style={{ color: 'var(--pe-ink-muted)' }}
                      >
                        {category.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* STEP 2: Fill In Your Content */}
        {step === 2 && (
          <section className="space-y-5">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                scrollToTopSmooth();
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer"
              style={{ color: 'var(--pe-accent)' }}
            >
              <LuArrowLeft size={16} />
              <span>Αλλαγή θέματος</span>
            </button>

            {/* Selected Topic Banner */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                boxShadow: 'var(--pe-shadow)',
              }}
            >
              <div className="flex items-center gap-3">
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
                  <ActiveCategoryIcon size={21} />
                </div>
                <div>
                  <h1 className="text-lg font-bold sm:text-xl">{activeCategory.title}</h1>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--pe-ink-muted)' }}>
                    Γράψε τα στοιχεία που θέλεις να φαίνονται στην εικόνα.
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
                    <span>Θα ανεβάσεις 1 φωτογραφία στο AI</span>
                  </>
                ) : (
                  <>
                    <LuType size={14} style={{ color: 'var(--pe-accent)' }} />
                    <span>Δεν χρειάζεται φωτογραφία</span>
                  </>
                )}
              </span>
            </div>

            {/* Style Picker (only if category has 2 styles) */}
            {activeCategory.prompts.length > 1 && (
              <div
                className="rounded-2xl border p-4 sm:p-5"
                style={{
                  backgroundColor: 'var(--pe-surface)',
                  borderColor: 'var(--pe-border)',
                  boxShadow: 'var(--pe-shadow)',
                }}
              >
                <p className="mb-3 text-sm font-bold" style={{ color: 'var(--pe-ink)' }}>
                  Πώς θέλεις να φαίνεται;
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeCategory.prompts.map((prompt) => {
                    const isSelected = prompt.id === activePrompt.id;
                    return (
                      <button
                        key={prompt.id}
                        type="button"
                        onClick={() => handleSelectPrompt(prompt.id)}
                        className="rounded-xl border p-3.5 text-left transition-colors cursor-pointer"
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
                          className="block text-sm font-bold"
                          style={{
                            color: isSelected ? 'var(--pe-accent)' : 'var(--pe-ink)',
                          }}
                        >
                          {prompt.shortTitle ?? prompt.name}
                        </span>
                        <span
                          className="mt-1 block text-xs leading-relaxed"
                          style={{ color: 'var(--pe-ink-muted)' }}
                        >
                          {prompt.shortDesc ?? prompt.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main Simple Form Card */}
            <div
              className="rounded-2xl border p-5 sm:p-6 space-y-5"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                boxShadow: 'var(--pe-shadow)',
              }}
            >
              <div className="space-y-4">
                {coreFields.map(renderFieldInput)}
              </div>

              {/* Where will you post it? */}
              <div className="pt-2">
                <p className="mb-2.5 text-sm font-bold" style={{ color: 'var(--pe-ink)' }}>
                  Πού θα το ανεβάσεις;
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {primaryRatios.map((option) => {
                    const isSelected = selectedRatioId === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setSelectedRatioId(option.id);
                          setCopied(false);
                        }}
                        className="rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer"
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
                          className="block text-sm font-bold"
                          style={{
                            color: isSelected ? 'var(--pe-accent)' : 'var(--pe-ink)',
                          }}
                        >
                          {option.label}
                        </span>
                        <span
                          className="mt-0.5 block text-xs"
                          style={{ color: 'var(--pe-ink-muted)' }}
                        >
                          {option.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible Optional / Advanced Drawer */}
              <div className="border-t pt-4" style={{ borderColor: 'var(--pe-border)' }}>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold sm:text-sm cursor-pointer"
                  style={{ color: 'var(--pe-ink-muted)' }}
                >
                  {showAdvanced ? <LuChevronUp size={16} /> : <LuPlus size={16} />}
                  <span>Περισσότερες επιλογές (προαιρετικά)</span>
                </button>

                {showAdvanced && (
                  <div className="mt-4 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleFillExample}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--pe-surface-alt)',
                          borderColor: 'var(--pe-border)',
                          color: 'var(--pe-ink)',
                        }}
                      >
                        <LuWandSparkles size={14} style={{ color: 'var(--pe-accent)' }} />
                        <span>Γέμισε ένα παράδειγμα</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleClearFields}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--pe-surface-alt)',
                          borderColor: 'var(--pe-border)',
                          color: 'var(--pe-ink-muted)',
                        }}
                      >
                        <LuRotateCcw size={14} />
                        <span>Καθαρισμός</span>
                      </button>
                    </div>

                    {advancedFields.length > 0 && (
                      <div className="space-y-4">{advancedFields.map(renderFieldInput)}</div>
                    )}

                    {/* Secondary aspect ratios */}
                    <div>
                      <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--pe-ink-muted)' }}>
                        Άλλες αναλογίες εικόνας
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {secondaryRatios.map((option) => {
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
                          className="mt-2.5 w-full rounded-xl border px-4 py-2.5 text-sm"
                          style={{
                            backgroundColor: 'var(--pe-surface-alt)',
                            borderColor: 'var(--pe-border-strong)',
                            color: 'var(--pe-ink)',
                          }}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Primary Step 2 -> Step 3 Button */}
            <button
              type="button"
              onClick={handleGoToStep3}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold text-white shadow-sm transition-colors cursor-pointer"
              style={{ backgroundColor: 'var(--pe-accent)' }}
            >
              <span>Συνέχεια — Φτιάξε το Prompt</span>
              <LuArrowRight size={18} />
            </button>
          </section>
        )}

        {/* STEP 3: Ready to Copy & Paste into AI Chat */}
        {step === 3 && (
          <section className="space-y-5">
            {/* Joyful Confirmation Card */}
            <div
              className="rounded-2xl border p-5 sm:p-7 space-y-6"
              style={{
                backgroundColor: 'var(--pe-surface)',
                borderColor: 'var(--pe-border)',
                boxShadow: 'var(--pe-shadow)',
              }}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--pe-success-soft)',
                    color: 'var(--pe-success)',
                  }}
                >
                  <LuCircleCheck size={24} />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                    Το prompt σου είναι έτοιμο!
                  </h1>
                  <p className="mt-1 text-sm" style={{ color: 'var(--pe-ink-muted)' }}>
                    {activeCategory.title}
                    {activeCategory.prompts.length > 1
                      ? ` • ${activePrompt.shortTitle ?? activePrompt.name}`
                      : ''}
                  </p>
                </div>
              </div>

              {/* Human-readable Summary Card */}
              <div
                className="rounded-xl border p-4 space-y-2.5"
                style={{
                  backgroundColor: 'var(--pe-surface-alt)',
                  borderColor: 'var(--pe-border)',
                }}
              >
                {summaryItems.map((item) => (
                  <div key={item.key} className="text-sm">
                    <span className="font-semibold" style={{ color: 'var(--pe-ink-muted)' }}>
                      {item.label}:{' '}
                    </span>
                    <span className="font-medium" style={{ color: 'var(--pe-ink)' }}>
                      {item.value}
                    </span>
                  </div>
                ))}
                {aspectRatioValue && (
                  <div className="text-sm">
                    <span className="font-semibold" style={{ color: 'var(--pe-ink-muted)' }}>
                      Μέγεθος:{' '}
                    </span>
                    <span className="font-medium" style={{ color: 'var(--pe-ink)' }}>
                      {aspectRatioValue}
                    </span>
                  </div>
                )}
              </div>

              {/* Huge One-Click Copy Button */}
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="flex w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base font-bold text-white shadow-sm transition-colors cursor-pointer"
                style={{
                  backgroundColor: copied ? 'var(--pe-success)' : 'var(--pe-accent)',
                }}
              >
                {copied ? (
                  <>
                    <LuCheck size={20} />
                    <span>Αντιγράφηκε! Τώρα άνοιξε το AI chat σου</span>
                  </>
                ) : (
                  <>
                    <LuCopy size={20} />
                    <span>Αντιγραφή Prompt</span>
                  </>
                )}
              </button>

              {/* Clear 3-Step Visual Instructions */}
              <div
                className="rounded-xl border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--pe-accent-soft)',
                  borderColor: 'var(--pe-accent-border)',
                }}
              >
                <p className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--pe-accent)' }}>
                  Τι κάνεις τώρα;
                </p>

                <ol className="space-y-2.5 text-sm" style={{ color: 'var(--pe-ink)' }}>
                  <li className="flex items-start gap-2">
                    <span className="font-bold" style={{ color: 'var(--pe-accent)' }}>1.</span>
                    <span>Πάτα <strong>«Αντιγραφή Prompt»</strong> παραπάνω.</span>
                  </li>
                  <li className="flex flex-wrap items-center gap-2">
                    <span className="font-bold" style={{ color: 'var(--pe-accent)' }}>2.</span>
                    <span>Άνοιξε το AI chat σου:</span>
                    <span className="flex flex-wrap gap-2">
                      {AI_CHAT_LINKS.map((chat) => (
                        <a
                          key={chat.name}
                          href={chat.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors"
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
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold" style={{ color: 'var(--pe-accent)' }}>3.</span>
                    {activePrompt.hasPhotoIntegrity ? (
                      <span>
                        <strong>Ανέβασε τη φωτογραφία σου</strong> στο chat και κάνε{' '}
                        <strong>Επικόλληση (Paste)</strong> το κείμενο που αντέγραψες!
                      </span>
                    ) : (
                      <span>
                        Κάνε <strong>Επικόλληση (Paste)</strong> το κείμενο που αντέγραψες και πάτα
                        αποστολή!
                      </span>
                    )}
                  </li>
                </ol>
              </div>

              {/* Footer Actions */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
                style={{ borderColor: 'var(--pe-border)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setStep(2);
                    scrollToTopSmooth();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold sm:text-sm cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pe-surface-alt)',
                    borderColor: 'var(--pe-border)',
                    color: 'var(--pe-ink)',
                  }}
                >
                  <LuArrowLeft size={15} />
                  <span>Διόρθωση στοιχείων</span>
                </button>

                <button
                  type="button"
                  onClick={handleStartNew}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold sm:text-sm cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pe-surface-alt)',
                    borderColor: 'var(--pe-border)',
                    color: 'var(--pe-ink-muted)',
                  }}
                >
                  <LuRotateCcw size={15} />
                  <span>Νέα δημοσίευση</span>
                </button>
              </div>
            </div>

            {/* Quiet Optional Raw Prompt Inspector */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowRawPrompt((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                style={{ color: 'var(--pe-ink-subtle)' }}
              >
                <span>
                  {showRawPrompt
                    ? 'Απόκρυψη πλήρους κειμένου prompt'
                    : 'Προβολή πλήρους κειμένου prompt (για προχωρημένους)'}
                </span>
                {showRawPrompt ? <LuChevronUp size={14} /> : <LuChevronDown size={14} />}
              </button>

              {showRawPrompt && (
                <pre
                  className="pe-mono pe-scroll mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border p-4 text-left text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--pe-surface)',
                    borderColor: 'var(--pe-border)',
                    color: 'var(--pe-ink-muted)',
                  }}
                >
                  {fullPrompt}
                </pre>
              )}
            </div>
          </section>
        )}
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
            <div
              className="flex items-start justify-between gap-3 border-b pb-4"
              style={{ borderColor: 'var(--pe-border)' }}
            >
              <div className="flex items-center gap-2.5">
                <LuShieldCheck size={22} style={{ color: 'var(--pe-accent)' }} />
                <h2 id="pe-ethics-title" className="text-lg font-bold">
                  Κανόνες Δεοντολογίας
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
                  <p
                    className="text-xs font-bold uppercase tracking-wide"
                    style={{ color: 'var(--pe-accent)' }}
                  >
                    {rule.title}
                  </p>
                  <p className="mt-1 text-sm" style={{ color: 'var(--pe-ink)' }}>
                    {rule.text}
                  </p>
                </div>
              ))}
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
