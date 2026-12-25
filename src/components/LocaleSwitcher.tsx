"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe2 } from "lucide-react";
import { localeOptions, useI18n, type Locale } from "@/lib/i18n";

export default function LocaleSwitcher({ full = false }: { full?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = localeOptions.find((option) => option.code === locale)!;

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <div ref={rootRef} className="locale-switcher relative">
      <button
        type="button"
        aria-label={t("Language")}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={"locale-trigger" + (full ? " locale-trigger-full" : "")}
      >
        <Globe2 size={16} aria-hidden="true" />
        <span className="locale-code">{locale.toUpperCase()}</span>
        {full && <span className="locale-native">{current.nativeLabel}</span>}
        <ChevronDown size={14} className={"locale-chevron" + (open ? " is-open" : "")} />
      </button>
      {open && (
        <div className={"locale-menu" + (full ? " locale-menu-full" : "")} role="listbox" aria-label={t("Language")}>
          <div className="locale-menu-heading">{t("Language")}</div>
          {localeOptions.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={locale === option.code}
              key={option.code}
              onClick={() => {
                setLocale(option.code as Locale);
                setOpen(false);
              }}
              className={"locale-option" + (locale === option.code ? " is-selected" : "")}
            >
              <span className="locale-option-code">{option.code.toUpperCase()}</span>
              <span className="locale-option-label">{option.nativeLabel}</span>
              {locale === option.code && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
