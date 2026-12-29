'use client';

import { useState, useRef, useEffect, useMemo, useSyncExternalStore } from 'react';
import PromptHistory from './PromptHistory';
import {
  LuArrowLeft,
  LuArrowRight,
  LuCheck,
  LuChevronDown,
  LuChevronUp,
  LuCopy,
  LuExternalLink,
  LuMoon,
  LuSun,
  LuX,
} from 'react-icons/lu';
import {
  PROMPT_CATEGORIES,
  ETHICS_RULES,
  ASPECT_RATIO_OPTIONS,
  buildPromptSections,
  REVIEW_HEADING,
  SHORT_HEADING,
  isStory,
} from '../data/journalistPrompts';

const APP_VERSION = '2.5.0';
const THEME_STORAGE_KEY = 'pe-theme';

function templateVersion(prompt, review) {
  const fullPrompt = ['4:5', '9:16'].map(ratio =>
    buildPromptSections(prompt, prompt.example, ratio, review).fullPrompt
  ).join('\n');
  let hash = 2166136261;
  for (const char of fullPrompt) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return 'v' + (hash >>> 0).toString(16);
}
const THEME_CHANGE_EVENT = 'pe-theme-change';

const PRIMARY_RATIOS = ASPECT_RATIO_OPTIONS.filter((o) => o.primary);
const SECONDARY_RATIOS = ASPECT_RATIO_OPTIONS.filter((o) => !o.primary);

const AI_CHAT_LINKS = [
  { name: 'Copilot', url: 'https://copilot.microsoft.com/' },
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Gemini', url: 'https://gemini.google.com/' },
];

const WIZARD_STEPS = [
  { num: 1, code: '01', label: 'Θέμα' },
  { num: 2, code: '02', label: 'Στοιχεία' },
  { num: 3, code: '03', label: 'Αντιγραφή' },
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

function subscribeDisplayMode(callback) {
  if (typeof window === 'undefined') return () => {};
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener?.('change', callback);
  return () => mql.removeEventListener?.('change', callback);
}

function getStandaloneSnapshot() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function getIosSnapshot() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function getFalseSnapshot() {
  return false;
}

function subscribeNoop() {
  return () => {};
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

export default function PromptWorkbench({ build }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const isStandalone = useSyncExternalStore(
    subscribeDisplayMode,
    getStandaloneSnapshot,
    getFalseSnapshot
  );

  const isIosSafari = useSyncExternalStore(
    subscribeNoop,
    getIosSnapshot,
    getFalseSnapshot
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
  const [review, setReview] = useState(true);
  const [ethicsOpen, setEthicsOpen] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef(null);
  const historyRef = useRef(null);

  const [updateReady, setUpdateReady] = useState(false);
  const [updateError, setUpdateError] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;
    const workers = navigator.serviceWorker;
    let registration;
    let disposed = false;
    const askVersion = () => workers.controller?.postMessage('PE_VERSION');
    const onMessage = ({ data, source }) => {
      if (source === workers.controller && data?.type === 'PE_VERSION') {
        setUpdateReady(data.build !== build);
      }
    };
    const check = () => {
      if (document.visibilityState === 'hidden') return;
      askVersion();
      registration?.update().catch(() => {});
    };
    workers.addEventListener('message', onMessage);
    workers.addEventListener('controllerchange', askVersion);
    workers.register('/prompt-engineering-sw.js', {
      scope: '/prompt-engineering', updateViaCache: 'none',
    }).then(reg => {
      if (disposed) return;
      registration = reg;
      check();
    }).catch(() => {});
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    const timer = window.setInterval(check, 5 * 60 * 1000);
    return () => {
      disposed = true;
      clearInterval(timer);
      workers.removeEventListener('message', onMessage);
      workers.removeEventListener('controllerchange', askVersion);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
    };
  }, [build]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('pe-update-draft');
      if (!raw) return;
      const draft = JSON.parse(raw);
      sessionStorage.removeItem('pe-update-draft');
      if (!PROMPT_CATEGORIES.some(category => category.id === draft.selectedCategoryId)) return;
      queueMicrotask(() => {
        setStep(draft.step);
        setSelectedCategoryId(draft.selectedCategoryId);
        setSelectedPromptIds(draft.selectedPromptIds);
        setFieldValues(draft.fieldValues);
        setSelectedRatioId(draft.selectedRatioId);
        setCustomRatioText(draft.customRatioText);
        setShowAdvanced(draft.showAdvanced);
        setShowRawPrompt(draft.showRawPrompt);
        setReview(draft.review ?? false);
      });
    } catch { /* Storage may be disabled. */ }
  }, []);

  const applyUpdate = () => {
    try {
      sessionStorage.setItem('pe-update-draft', JSON.stringify({
        step, selectedCategoryId, selectedPromptIds, fieldValues,
        selectedRatioId, customRatioText, showAdvanced, showRawPrompt, review,
      }));
    } catch {
      setUpdateError(true);
      return;
    }
    window.location.reload();
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstallHelpOpen(false);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!ethicsOpen && !installHelpOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setEthicsOpen(false);
        setInstallHelpOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ethicsOpen, installHelpOpen]);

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
    () => buildPromptSections(activePrompt, fieldValues, aspectRatioValue, review),
    [activePrompt, fieldValues, aspectRatioValue, review]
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
    window.dispatchEvent(new CustomEvent('ck-action', { detail: 'prompt_generated' }));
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
    window.dispatchEvent(new CustomEvent('ck-action', { detail: 'prompt_copied' }));
    historyRef.current?.record({
      category: activeCategory.id, template: activePrompt.id,
      template_version: templateVersion(activePrompt, review), app_version: APP_VERSION,
      fields: Object.fromEntries(summaryItems.map(item => [item.key, item.value])),
      ratio: aspectRatioValue || ASPECT_RATIO_OPTIONS[0].promptValue, prompt: fullPrompt,
    });
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 3000);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch {
        // Ignore prompt dismissal errors
      }
      setDeferredPrompt(null);
      return;
    }
    if (isIosSafari) {
      setInstallHelpOpen(true);
    }
  };

  const canInstall = !isStandalone && (Boolean(deferredPrompt) || isIosSafari);

  const renderFieldInput = (field) => {
    const value = fieldValues[field.key] ?? '';
    const isMissingError = attemptedNext && field.required && !value.trim();
    const markupWarning = hasForbiddenMarkup(value);
    const inputId = `pe-field-${activePrompt.id}-${field.key}`;
    const inputClass = `pe-input${isMissingError || markupWarning ? ' has-error' : ''}`;

    return (
      <div key={field.key}>
        <label htmlFor={inputId} className="pe-field-label">
          <span>{field.label}</span>
          {field.required && <span className="pe-required-mark" aria-hidden="true">*</span>}
        </label>

        {field.multiline ? (
          <textarea
            id={inputId}
            rows={3}
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className={`${inputClass} resize-y`}
          />
        ) : (
          <input
            id={inputId}
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className={inputClass}
          />
        )}

        {isMissingError && (
          <p className="pe-error">Συμπλήρωσε αυτό το πεδίο για να συνεχίσεις.</p>
        )}

        {!isMissingError && markupWarning && (
          <p className="pe-error">
            Μην βάζεις **, __ ή HTML tags. Γράψε σκέτο κείμενο.
          </p>
        )}

        {!isMissingError && !markupWarning && field.hint && (
          <p className="pe-hint">{field.hint}</p>
        )}
      </div>
    );
  };

  const isDark = theme === 'dark';

  return (
    <div className={`pe-root ${isDark ? 'pe-dark' : 'pe-light'}`}>
      {/* Editorial Masthead */}
      <header className="pe-masthead">
        <div className="pe-masthead-inner">
          <button
            type="button"
            onClick={() => {
              setStep(1);
              scrollToTopSmooth();
            }}
            className="pe-brand"
          >
            Οδηγός Prompts
          </button>

          <div className="pe-masthead-actions">
            {canInstall && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="pe-text-btn"
              >
                Εγκατάσταση
              </button>
            )}

            <button
              type="button"
              onClick={() => setEthicsOpen(true)}
              className="pe-text-btn"
            >
              Δεοντολογία
            </button>

            <button
              type="button"
              onClick={() => setStoredTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Εναλλαγή σε φωτεινό θέμα' : 'Εναλλαγή σε σκοτεινό θέμα'}
              className="pe-icon-btn"
            >
              {isDark ? <LuSun size={15} /> : <LuMoon size={15} />}
            </button>
          </div>
        </div>
      </header>

      <div className="pe-container">
        {updateReady && (
          <aside role="status" className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <span>Νέα έκδοση διαθέσιμη. Τα στοιχεία σου θα διατηρηθούν.</span>
            <button type="button" className="pe-secondary-btn" onClick={applyUpdate}>
              Ενημέρωση τώρα
            </button>
            {updateError && <span>Δεν ήταν δυνατή η αποθήκευση. Η φόρμα παραμένει ανοιχτή.</span>}
          </aside>
        )}
        {/* Horizontal Rule Stepper */}
        <nav aria-label="Βήματα οδηγού" className="pe-stepper">
          {WIZARD_STEPS.map((item) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num;
            const statusClass = isCurrent ? 'is-active' : isDone ? 'is-done' : '';

            return (
              <button
                key={item.num}
                type="button"
                disabled={!isDone}
                onClick={() => {
                  if (!isDone) return;
                  setStep(item.num);
                  scrollToTopSmooth();
                }}
                className={`pe-step-btn ${statusClass}`}
              >
                <span className="pe-step-num">{item.code}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <PromptHistory ref={historyRef} reuse={row => {
          const ratio = ASPECT_RATIO_OPTIONS.find(option => option.promptValue === row.ratio);
          setSelectedCategoryId(row.category);
          setReview(row.prompt.includes(SHORT_HEADING) ? 'short' : row.prompt.includes(REVIEW_HEADING));
          setSelectedPromptIds(prev => ({ ...prev, [row.category]: row.template }));
          setFieldValues({ ...getInitialFieldValues(), ...row.fields });
          setSelectedRatioId(ratio?.id || 'custom');
          setCustomRatioText(ratio ? '' : row.ratio);
          setShowAdvanced(true);
          setAttemptedNext(false);
          setCopied(false);
          setStep(2);
          scrollToTopSmooth();
        }} />

        {/* STEP 1: Broadsheet Index */}
        {step === 1 && (
          <section>
            <h1 className="pe-title">Διάλεξε είδος δημοσίευσης</h1>
            <p className="pe-lead">
              Διάλεξε κατηγορία, συμπλήρωσε τα στοιχεία της είδησης και αντέγραψε το έτοιμο prompt.
            </p>

            <div className="pe-index-grid">
              {PROMPT_CATEGORIES.map((category, index) => {
                const num = String(index + 1).padStart(2, '0');
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleChooseCategory(category.id)}
                    className="pe-index-row"
                  >
                    <span className="pe-index-left">
                      <span
                        className={`pe-index-num${category.isUrgent ? ' is-urgent' : ''}`}
                      >
                        {num}
                      </span>
                      <span className="min-w-0">
                        <span className="pe-index-title">{category.title}</span>
                        <span className="pe-index-sub">{category.subtitle}</span>
                      </span>
                    </span>
                    <LuArrowRight size={16} className="pe-index-arrow" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* STEP 2: Clean Form Sheet */}
        {step === 2 && (
          <section className="space-y-6">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                scrollToTopSmooth();
              }}
              className="pe-text-btn"
            >
              <LuArrowLeft size={15} />
              <span>Όλα τα θέματα</span>
            </button>

            <div className="pe-topic-bar">
              <h1 className="pe-title">{activeCategory.title}</h1>
              <span className="pe-meta-note">
                {activePrompt.hasPhotoIntegrity
                  ? 'Απαιτείται φωτογραφία'
                  : 'Χωρίς φωτογραφία'}
              </span>
            </div>

            {activeCategory.prompts.length > 1 && (
              <div>
                <span className="pe-section-label">Στυλ</span>
                <div className="pe-choice-grid">
                  {activeCategory.prompts.map((prompt) => {
                    const isSelected = prompt.id === activePrompt.id;
                    return (
                      <button
                        key={prompt.id}
                        type="button"
                        onClick={() => handleSelectPrompt(prompt.id)}
                        className={`pe-choice${isSelected ? ' is-selected' : ''}`}
                      >
                        <span className="pe-choice-title">{prompt.shortTitle}</span>
                        <span className="pe-choice-sub">{prompt.shortDesc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-5">
              {coreFields.map(renderFieldInput)}
            </div>

            <div>
              <span className="pe-section-label">Διάσταση</span>
              <div className="pe-choice-grid">
                {PRIMARY_RATIOS.map((option) => {
                  const isSelected = selectedRatioId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setSelectedRatioId(option.id);
                        setCopied(false);
                      }}
                      className={`pe-choice${isSelected ? ' is-selected' : ''}`}
                    >
                      <span className="pe-choice-title">{option.label}</span>
                      <span className="pe-choice-sub">{option.sublabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="pe-text-btn"
              >
                {showAdvanced ? <LuChevronUp size={15} /> : <LuChevronDown size={15} />}
                <span>Περισσότερες επιλογές</span>
              </button>

              {showAdvanced && (
                <div className="pe-advanced-panel space-y-5">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleFillExample}
                      className="pe-secondary-btn"
                    >
                      Παράδειγμα
                    </button>
                    <button
                      type="button"
                      onClick={handleClearFields}
                      className="pe-secondary-btn"
                    >
                      Καθαρισμός
                    </button>
                  </div>

                  {advancedFields.length > 0 && (
                    <div className="space-y-4">
                      {advancedFields.map(renderFieldInput)}
                    </div>
                  )}

                  <div>
                    <span className="pe-section-label">Άλλες αναλογίες</span>
                    <div className="pe-choice-grid">
                      {SECONDARY_RATIOS.map((option) => {
                        const isSelected = selectedRatioId === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              setSelectedRatioId(option.id);
                              setCopied(false);
                            }}
                            className={`pe-choice${isSelected ? ' is-selected' : ''}`}
                          >
                            <span className="pe-choice-title">{option.label}</span>
                            <span className="pe-choice-sub">{option.sublabel}</span>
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
                        placeholder="π.χ. 16:9 για εξώφυλλο άρθρου"
                        className="pe-input mt-2.5"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {activePrompt.hasPhotoIntegrity && isStory(aspectRatioValue) && (
              <p className="text-sm" role="status">
                Story 9:16 · Φωτογραφία επάνω, κείμενο κάτω. Μια οριζόντια φωτογραφία 3:2 χωράει ολόκληρη σε 960 × 640 px.
              </p>
            )}
            <label className="block space-y-2">
              <strong>Επεξεργασία κειμένου από το AI</strong>
              <select className="pe-input" value={review === 'short' ? 'short' : review ? 'review' : 'exact'}
                onChange={event => setReview(event.target.value === 'short' ? 'short' : event.target.value === 'review')}>
                <option value="review">Γλωσσικός έλεγχος</option>
                <option value="short">Συντόμευση μόνο αν δεν χωράει</option>
                <option value="exact">Αυτούσια μεταφορά</option>
              </select>
              <small className="block">
                {review === 'short'
                  ? 'Το AI μπορεί να συντομεύσει την περιγραφή. Για δήλωση επιτρέπεται μόνο συνεχόμενο αυτούσιο απόσπασμα. Έλεγξέ το πριν τη δημοσίευση.'
                  : review
                    ? 'Στις δηλώσεις αλλάζει μόνο το αρχικό γράμμα κάθε πρότασης σε κεφαλαίο.'
                    : 'Το κείμενο διατηρείται ακριβώς όπως το έγραψες.'}
              </small>
            </label>
            <button
              type="button"
              onClick={handleGoToStep3}
              className="pe-primary-btn"
            >
              <span>Δημιουργία Prompt</span>
              <LuArrowRight size={17} />
            </button>
          </section>
        )}

        {/* STEP 3: Ready to Copy */}
        {step === 3 && (
          <section className="space-y-6">
            <div>
              <h1 className="pe-title">Έτοιμο για αντιγραφή</h1>
              <p className="pe-lead">
                {activeCategory.title}
                {activeCategory.prompts.length > 1 ? `, ${activePrompt.shortTitle}` : ''}
              </p>
            </div>

            <div className="pe-summary-list">
              <div className="pe-summary-row">
                <span className="pe-summary-key">Κείμενο</span>
                <span className="pe-summary-val">{review === 'short' ? 'Συντόμευση αν χρειάζεται' : review ? 'Έλεγχος από το AI' : 'Αυτούσια μεταφορά'}</span>
              </div>
              {summaryItems.map((item) => (
                <div key={item.key} className="pe-summary-row">
                  <span className="pe-summary-key">{item.label}</span>
                  <span className="pe-summary-val">{item.value}</span>
                </div>
              ))}
              {aspectRatioValue && (
                <div className="pe-summary-row">
                  <span className="pe-summary-key">Διάσταση</span>
                  <span className="pe-summary-val">{aspectRatioValue}</span>
                </div>
              )}
            </div>

            <p className="text-sm">
              Αντέγραψε το prompt μία φορά. Μπορείς να το επικολλήσεις σε Copilot,
              ChatGPT ή Gemini μαζί με την ίδια φωτογραφία, αν απαιτείται.
            </p>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className={`pe-primary-btn${copied ? ' is-copied' : ''}`}
            >
              {copied ? (
                <>
                  <LuCheck size={18} />
                  <span>Αντιγράφηκε</span>
                </>
              ) : (
                <>
                  <LuCopy size={18} />
                  <span>Αντιγραφή Prompt</span>
                </>
              )}
            </button>

            <div className="pe-instructions">
              <ol className="pe-instructions-list">
                <li>1. Πάτησε «Αντιγραφή Prompt».</li>
                <li>
                  <span>2. Άνοιξε το chat σου:</span>
                  <div className="pe-chat-links">
                    {AI_CHAT_LINKS.map((chat) => (
                      <a
                        key={chat.name}
                        href={chat.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pe-secondary-btn"
                      >
                        <span>{chat.name}</span>
                        <LuExternalLink size={12} />
                      </a>
                    ))}
                  </div>
                </li>
                <li>
                  {activePrompt.hasPhotoIntegrity
                    ? '3. Ανέβασε τη φωτογραφία σου και κάνε επικόλληση.'
                    : '3. Κάνε επικόλληση και στείλε το.'}
                </li>
              </ol>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                  scrollToTopSmooth();
                }}
                className="pe-secondary-btn"
              >
                <LuArrowLeft size={14} />
                <span>Επεξεργασία</span>
              </button>

              <button
                type="button"
                onClick={handleStartNew}
                className="pe-secondary-btn"
              >
                Νέα ανάρτηση
              </button>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setShowRawPrompt((prev) => !prev)}
                className="pe-text-btn"
              >
                <span>
                  {showRawPrompt ? 'Απόκρυψη πλήρους prompt' : 'Προβολή πλήρους prompt'}
                </span>
                {showRawPrompt ? <LuChevronUp size={14} /> : <LuChevronDown size={14} />}
              </button>

              {showRawPrompt && (
                <pre className="pe-mono pe-raw-pre">
                  {fullPrompt}
                </pre>
              )}
            </div>
          </section>
        )}
      </div>

      <footer data-pe-build={build} className="py-6 text-center text-xs opacity-75">
        Οδηγός Prompts · v{APP_VERSION} · Build {build}
      </footer>

      {/* Ethics Modal */}
      {ethicsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pe-ethics-title"
          className="pe-modal-backdrop"
          onClick={() => setEthicsOpen(false)}
        >
          <div className="pe-modal" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 pb-4">
              <h2 id="pe-ethics-title" className="pe-serif text-xl font-bold">
                Κανόνες Δεοντολογίας
              </h2>
              <button
                type="button"
                onClick={() => setEthicsOpen(false)}
                aria-label="Κλείσιμο παραθύρου"
                className="pe-icon-btn"
              >
                <LuX size={16} />
              </button>
            </div>

            <div>
              {ETHICS_RULES.map((rule) => (
                <div key={rule.title} className="pe-modal-rule">
                  <p className="pe-modal-rule-title">
                    {rule.title}
                  </p>
                  <p className="mt-1 text-sm">{rule.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setEthicsOpen(false)}
                className="pe-primary-btn"
              >
                Κλείσιμο
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iOS Home Screen Install Guide Modal */}
      {installHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pe-install-title"
          className="pe-modal-backdrop"
          onClick={() => setInstallHelpOpen(false)}
        >
          <div className="pe-modal" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 pb-4">
              <h2 id="pe-install-title" className="pe-serif text-xl font-bold">
                Προσθήκη στην αρχική οθόνη
              </h2>
              <button
                type="button"
                onClick={() => setInstallHelpOpen(false)}
                aria-label="Κλείσιμο παραθύρου"
                className="pe-icon-btn"
              >
                <LuX size={16} />
              </button>
            </div>

            <div className="pe-modal-rule">
              <p className="text-sm">
                1. Πάτησε το εικονίδιο <strong>Κοινοποίηση</strong> στο κάτω μέρος του Safari.
              </p>
            </div>
            <div className="pe-modal-rule">
              <p className="text-sm">
                2. Επίλεξε <strong>«Προσθήκη στην οθόνη Αφετηρίας»</strong>.
              </p>
            </div>
            <div className="pe-modal-rule">
              <p className="text-sm">
                3. Πάτησε <strong>«Προσθήκη»</strong> για να εμφανιστεί το εικονίδιο στο κινητό σου.
              </p>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setInstallHelpOpen(false)}
                className="pe-primary-btn"
              >
                Κλείσιμο
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
