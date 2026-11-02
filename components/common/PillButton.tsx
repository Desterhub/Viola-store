import React from "react";
import { cn } from "@/lib/utils/cn";

export interface PillButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "hero" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  isLoading?: boolean;
}

export const PillButton = React.forwardRef<HTMLButtonElement, PillButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      icon,
      iconPosition = "left",
      isLoading = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const sizeClasses = {
      sm: "h-9 px-4 text-xs font-medium gap-1.5",
      md: "h-11 px-6 text-sm font-medium gap-2",
      lg: "h-12 px-8 text-base font-medium gap-2.5",
    };

    const variantClasses = {
      // Primary: black (#111) pill with white text
      primary:
        "bg-[#111111] text-white hover:bg-[#222222] active:bg-[#000000] border border-transparent shadow-none",
      // Secondary: white pill with 1px black outline
      secondary:
        "bg-white text-[#111111] border border-[#111111] hover:bg-[#F9FAFB] active:bg-[#F3F4F6]",
      // Hero CTA: white pill with black text
      hero:
        "bg-white text-[#111111] hover:bg-[#F3F4F6] border border-transparent font-medium",
      // Outline: subtle border
      outline:
        "bg-white text-[#111111] border border-[#E5E7EB] hover:bg-[#F3F4F6] hover:border-[#D1D5DB]",
      // Danger: soft red
      danger:
        "bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA] border border-transparent",
      // Ghost: text only
      ghost:
        "bg-transparent text-[#111111] hover:bg-[#F3F4F6] border border-transparent",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none",
          sizeClasses[size],
          variantClasses[variant],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        ) : (
          icon && iconPosition === "left" && <span className="inline-flex shrink-0">{icon}</span>
        )}
        <span>{children}</span>
        {!isLoading && icon && iconPosition === "right" && (
          <span className="inline-flex shrink-0">{icon}</span>
        )}
      </button>
    );
  }
);

PillButton.displayName = "PillButton";
