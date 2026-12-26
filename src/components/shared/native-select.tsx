import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";

export interface NativeSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, error, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          aria-invalid={error || undefined}
          className={cn(
            "h-9 w-full appearance-none rounded-md border border-slate-200 bg-white pr-8 pl-3 text-sm text-[#0F172A] transition-colors outline-none focus-visible:border-[#0F172A] focus-visible:ring-2 focus-visible:ring-[#0F172A]/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60",
            error && "border-rose-400 focus-visible:border-rose-500 focus-visible:ring-rose-500/15",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
      </div>
    );
  }
);

NativeSelect.displayName = "NativeSelect";
