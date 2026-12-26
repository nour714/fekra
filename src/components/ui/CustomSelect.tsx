"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
}

interface CustomSelectProps {
  label?: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function CustomSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "اختر…",
  className = "",
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();
  const labelId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      const idx = Math.max(0, options.findIndex((o) => o.value === value));
      setHighlightedIdx(idx);
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const chosen = options[highlightedIdx];
      if (chosen) {
        onChange(chosen.value);
        setOpen(false);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label ? (
        <span
          id={labelId}
          className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
        >
          {label}
        </span>
      ) : null}

      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        aria-labelledby={label ? labelId : undefined}
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) {
              setHighlightedIdx(Math.max(0, options.findIndex((o) => o.value === value)));
            }
            return next;
          });
        }}
        onKeyDown={handleKeyDown}
        className={`flex min-h-[46px] w-full items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-2.5 text-start text-sm transition-all ${
          open
            ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/15"
            : "border-[var(--border-subtle)] hover:border-[var(--text-secondary)]/45"
        }`}
      >
        <span className="min-w-0 flex-1 truncate">
          {selected ? (
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-medium text-[var(--text-primary)]">{selected.label}</span>
              {selected.description ? (
                <span className="text-xs text-[var(--text-secondary)]">{selected.description}</span>
              ) : null}
            </span>
          ) : (
            <span className="text-[var(--text-secondary)]">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-200 ${
            open ? "rotate-180 text-[var(--accent-primary)]" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-white p-1.5 shadow-xl shadow-[#18131a]/10"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIdx;
            return (
              <li
                key={opt.value || "__empty__"}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIdx(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isSelected
                    ? "bg-[var(--accent-primary)] font-semibold text-white"
                    : isHighlighted
                      ? "bg-[var(--surface-muted)] text-[var(--text-primary)]"
                      : "text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                <span className="flex flex-col">
                  <span>{opt.label}</span>
                  {opt.description ? (
                    <span
                      className={`text-[11px] ${
                        isSelected ? "text-white/80" : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {opt.description}
                    </span>
                  ) : null}
                </span>
                {isSelected ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
