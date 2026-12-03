"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";

/**
 * Edit a short list of rows (phones, opening hours, emails, FAQ items …).
 * `fields` describes the columns of one row; a row is an object keyed by field,
 * or a plain string when `fields` has a single field with `key: null`.
 * A field with `multiline: true` is a textarea; `grow: true` takes a wider column.
 * `errors` is the Laravel error map for the whole list (e.g. "phones.1.number").
 */
export function ListEditor({ name, rows, onChange, fields, max = 10, addLabel = "Add", errors = {} }) {
  const plain = fields.length === 1 && fields[0].key === null;
  const empty = plain ? "" : Object.fromEntries(fields.map((field) => [field.key, ""]));

  const update = (index, key, value) =>
    onChange(rows.map((row, i) => (i !== index ? row : plain ? value : { ...row, [key]: value })));
  const remove = (index) => onChange(rows.filter((_, i) => i !== index));
  const move = (index, by) => {
    const next = [...rows];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  };

  const errorFor = (index, key) => errors[plain ? `${name}.${index}` : `${name}.${index}.${key}`];

  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        // Rows have no stable id; the list is short and edited in place.

        <div key={index} className="flex items-start gap-2">
          <div
            className={
              plain ? "min-w-0 flex-1" : "grid min-w-0 flex-1 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]"
            }
          >
            {fields.map((field) => {
              const value = plain ? row : (row[field.key] ?? "");
              const error = errorFor(index, field.key);
              const props = {
                value,
                placeholder: field.placeholder,
                "aria-label": `${field.label} ${index + 1}`,
                "aria-invalid": error ? true : undefined,
                maxLength: field.maxLength,
                onChange: (event) => update(index, field.key, event.target.value),
              };
              return (
                <div key={field.key ?? "value"} className={field.grow ? "sm:col-span-2" : undefined}>
                  {field.multiline ? (
                    <Textarea rows={2} {...props} />
                  ) : (
                    <Input type={field.type ?? "text"} {...props} />
                  )}
                  {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
                </div>
              );
            })}
          </div>
          <div className="flex shrink-0 gap-0.5 pt-1.5">
            <button
              type="button"
              onClick={() => move(index, -1)}
              disabled={index === 0}
              aria-label="Move up"
              className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
            >
              <ArrowUp className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => move(index, 1)}
              disabled={index === rows.length - 1}
              aria-label="Move down"
              className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
            >
              <ArrowDown className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => remove(index)}
              aria-label="Remove"
              className="rounded p-1.5 text-zinc-500 hover:bg-red-50 hover:text-danger-600"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      ))}
      {errors[name] && <p className="text-xs text-danger-600">{errors[name]}</p>}
      {rows.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, empty])}>
          <Plus aria-hidden="true" />
          {addLabel}
        </Button>
      )}
    </div>
  );
}
