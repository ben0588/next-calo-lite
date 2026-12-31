"use client";

import { useState, ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface AccordionProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function Accordion(props: AccordionProps) {
  const {
    title,
    description,
    icon,
    defaultOpen = false,
    isOpen: controlledIsOpen,
    onToggle,
    children,
    className = "",
    contentClassName = "",
  } = props;

  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(defaultOpen);

  const isControlled = typeof controlledIsOpen === "boolean";
  const open = isControlled ? controlledIsOpen : uncontrolledIsOpen;

  function handleToggle() {
    if (isControlled) {
      onToggle?.();
    } else {
      setUncontrolledIsOpen(!uncontrolledIsOpen);
    }
  }

  return (
    <div
      className={`shrink-0 border border-border rounded-xl bg-card overflow-hidden transition-colors duration-150 shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${className}`}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="w-full shrink-0 flex items-center justify-between p-3.5 text-left hover:bg-muted/50 transition-[transform,background-color] duration-150 active:scale-[0.99] group"
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          {icon && (
            <div className="shrink-0 text-muted-foreground group-hover:text-foreground transition-colors">
              {icon}
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-foreground truncate">
              {title}
            </span>
            {description && (
              <span className="text-[11px] text-muted-foreground truncate">
                {description}
              </span>
            )}
          </div>
        </div>

        <div className="text-muted-foreground group-hover:text-foreground transition-transform duration-200 shrink-0 p-0.5">
          <ChevronDown
            className={`w-4 h-4 stroke-[1.8] transition-transform duration-200 ${
              open ? "rotate-180" : "rotate-0"
            }`}
          />
        </div>
      </button>

      {open && (
        <div
          className={`border-t border-border p-3.5 animate-fade-in ${contentClassName}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}
