import { cn } from "cn";
import type { ReleaseStatus, Role } from "@/generated/prisma/enums";
import { ROLE_CONFIG, STATUS_CONFIG } from "@/lib/format";

export function StatusBadge({
  status,
  className,
  title,
}: {
  status: ReleaseStatus;
  className?: string;
  title?: string;
}) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap",
        cfg.badgeClass,
        className
      )}
    >
      {cfg.label}
    </span>
  );
}

export function RoleBadge({
  role,
  className,
}: {
  role: Role;
  className?: string;
}) {
  const cfg = ROLE_CONFIG[role];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase whitespace-nowrap",
        cfg.badgeClass,
        className
      )}
    >
      {cfg.shortLabel}
    </span>
  );
}

export function ReferenceBadge({
  referenceNumber,
  className,
}: {
  referenceNumber: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-amber-200 bg-[#FEF3C7] px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight text-[#B45309] tabular-nums whitespace-nowrap",
        className
      )}
    >
      {referenceNumber}
    </span>
  );
}
