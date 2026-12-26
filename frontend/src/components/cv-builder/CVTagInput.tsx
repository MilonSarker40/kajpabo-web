"use client";

import { useId, useState } from "react";
import { Plus, X } from "lucide-react";
import { CV_INPUT_CLASS, CVEntryError } from "./CVEntryFields";

interface CVTagInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  label: string;
  placeholder: string;
  maxItems: number;
  maxLength: number;
}

export default function CVTagInput({
  value,
  onChange,
  label,
  placeholder,
  maxItems,
  maxLength,
}: CVTagInputProps) {
  const id = useId();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  function addItems() {
    const incoming = input
      .split(/[,\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (!incoming.length) return;

    if (incoming.some((item) => item.length > maxLength)) {
      setError(`Each item must contain no more than ${maxLength} characters.`);
      return;
    }

    const known = new Set(value.map((item) => item.trim().toLowerCase()));
    const additions: string[] = [];

    for (const item of incoming) {
      const normalized = item.toLowerCase();
      if (!known.has(normalized)) {
        known.add(normalized);
        additions.push(item);
      }
    }

    if (!additions.length) {
      setError("These items have already been added.");
      return;
    }

    if (value.length + additions.length > maxItems) {
      setError(
        `You can add up to ${maxItems} items. Remove some items or add a smaller list.`,
      );
      return;
    }

    onChange([...value, ...additions]);
    setInput("");
    setError("");
  }

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        <span className="text-xs tabular-nums text-slate-500">
          {value.length}/{maxItems}
        </span>
      </div>
      <div className="flex min-w-0 gap-2">
        <input
          id={id}
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              event.preventDefault();
              addItems();
            }
          }}
          placeholder={placeholder}
          maxLength={5000}
          disabled={value.length >= maxItems}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint`}
          className={`${CV_INPUT_CLASS} flex-1`}
        />
        <button
          type="button"
          onClick={addItems}
          disabled={!input.trim() || value.length >= maxItems}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" /> Add
        </button>
      </div>
      <div id={`${id}-hint`}>
        {error ? (
          <CVEntryError>{error}</CVEntryError>
        ) : (
          <p className="text-xs leading-5 text-slate-500">
            Separate multiple items with commas, then press Enter or Add.
          </p>
        )}
      </div>

      {value.length ? (
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          {value.map((item, index) => (
            <span
              key={`${index}-${item}`}
              className="inline-flex max-w-full items-center gap-2 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-sm font-medium text-indigo-700"
            >
              <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                {item}
              </span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => {
                  onChange(value.filter((_, i) => i !== index));
                  setError("");
                }}
                className="grid size-5 shrink-0 place-items-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
          No items added yet.
        </p>
      )}
    </div>
  );
}
