import type { HTMLAttributes } from "react";

import { cn } from "../../lib/utils";
import type { LeadPriority, LeadStatus } from "../../types/lead";

const statusStyles: Record<LeadStatus, string> = {
  NEW: "bg-sky-50 text-sky-700 ring-sky-600/10",
  CONTACTED: "bg-violet-50 text-violet-700 ring-violet-600/10",
  QUALIFIED: "bg-amber-50 text-amber-700 ring-amber-600/10",
  CONVERTED: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  LOST: "bg-slate-100 text-slate-600 ring-slate-600/10",
};

const priorityStyles: Record<LeadPriority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-amber-50 text-amber-700",
  HIGH: "bg-rose-50 text-rose-700",
};

export function StatusBadge({
  status,
  children,
}: {
  status: LeadStatus;
  children: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset", statusStyles[status])}>
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function PriorityBadge({
  priority,
}: {
  priority: LeadPriority;
}) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-medium", priorityStyles[priority])}>
      {priority.charAt(0) + priority.slice(1).toLowerCase()}
    </span>
  );
}

export function SubtleBadge({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600", className)}
      {...props}
    />
  );
}
