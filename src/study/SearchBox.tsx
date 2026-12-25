import { useRef } from "react";
import { Search, X } from "lucide-react";
import "./filters.css";

/** The search box above a list: icon, text and one button to empty it. */
export function SearchBox({
  value,
  onChange,
  label,
  placeholder,
  small,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  small?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={`st-find${small ? " small" : ""}`}>
      <Search aria-hidden="true" />
      <input
        ref={input}
        type="search"
        className="st-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        enterKeyHint="search"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
        >
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
