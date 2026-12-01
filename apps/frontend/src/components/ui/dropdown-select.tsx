"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/icon";
import styles from "./dropdown-select.module.css";

export type DropdownSelectOption = {
  value: string;
  label: string;
};

export function DropdownSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "Select an option",
  emptyLabel = "No options available",
  description,
  required = false,
  name,
  hideLabel = false,
  className,
}: {
  label: string;
  value: string;
  options: DropdownSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  emptyLabel?: string;
  description?: string;
  required?: boolean;
  name?: string;
  hideLabel?: boolean;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const activeOptionRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  const triggerId = useId();
  const listboxId = useId();
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(Math.max(selectedIndex, 0));
  const isDisabled = disabled;
  const safeActiveIndex = Math.min(
    Math.max(activeIndex, 0),
    Math.max(options.length - 1, 0),
  );
  const activeOption = options[safeActiveIndex];
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const valueText =
    selectedOption?.label ?? (options.length > 0 ? placeholder : emptyLabel);

  useEffect(() => {
    if (!isOpen) return;

    function closeOnOutsidePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [isOpen]);

  useEffect(() => {
    if (disabled) setIsOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (isOpen) activeOptionRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [isOpen, safeActiveIndex]);

  function openMenu() {
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsOpen(true);
  }

  function chooseOption(optionValue: string) {
    onChange(optionValue);
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (isDisabled) return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (isOpen) {
          setActiveIndex((index) => Math.min(index + 1, options.length - 1));
        } else {
          openMenu();
        }
        break;
      case "ArrowUp":
        event.preventDefault();
        if (isOpen) {
          setActiveIndex((index) => Math.max(index - 1, 0));
        } else {
          openMenu();
        }
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        setIsOpen(true);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(options.length - 1);
        setIsOpen(true);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (isOpen && activeOption) chooseOption(activeOption.value);
        else openMenu();
        break;
      case "Escape":
        if (isOpen) {
          event.preventDefault();
          setIsOpen(false);
        }
        break;
      case "Tab":
        setIsOpen(false);
        break;
    }
  }

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      ref={rootRef}
    >
      <label
        className={hideLabel ? styles.visuallyHidden : styles.label}
        id={labelId}
        htmlFor={triggerId}
      >
        {label}
      </label>
      <div className={styles.control}>
        <button
          type="button"
          id={triggerId}
          className={styles.trigger}
          ref={triggerRef}
          role="combobox"
          aria-labelledby={labelId}
          aria-valuetext={valueText}
          aria-required={required || undefined}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-activedescendant={
            isOpen && options.length > 0
              ? `${listboxId}-option-${safeActiveIndex}`
              : undefined
          }
          disabled={isDisabled}
          onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
          onKeyDown={handleKeyDown}
        >
          <span className={styles.value}>{valueText}</span>
          <Icon name="chevronDown" size={16} className={styles.chevron} />
        </button>
        {isOpen && (
          <div
            className={styles.options}
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
          >
            {options.length === 0 ? (
              <span className={styles.emptyOption}>{emptyLabel}</span>
            ) : (
              options.map((option, index) => (
                <div
                  className={styles.option}
                  id={`${listboxId}-option-${index}`}
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  data-active={index === safeActiveIndex}
                  ref={index === safeActiveIndex ? activeOptionRef : undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => chooseOption(option.value)}
                >
                  <span>{option.label}</span>
                  {option.value === value && (
                    <Icon
                      name="check"
                      size={14}
                      className={styles.selectedMark}
                    />
                  )}
                </div>
              ))
            )}
          </div>
        )}
        {(name || required) && (
          <select
            className={styles.nativeProxy}
            aria-hidden="true"
            tabIndex={-1}
            name={name}
            value={value}
            required={required}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            onInvalid={(event) => {
              event.preventDefault();
              triggerRef.current?.focus();
              openMenu();
            }}
          >
            {!options.some((option) => option.value === "") && (
              <option value="">{placeholder}</option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      </div>
      {description && <span className={styles.description}>{description}</span>}
    </div>
  );
}
