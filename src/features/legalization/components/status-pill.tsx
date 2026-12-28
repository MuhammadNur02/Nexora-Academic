import { cn } from "cn";

import { LEGALIZATION_STATUS, type LegalizationStatus } from "../constants";

export function LegalizationStatusPill({ status }: { status: LegalizationStatus }) {
  const s = LEGALIZATION_STATUS[status];
  return (
    <span className={cn("inline-flex shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold", s.tone)}>
      {s.label}
    </span>
  );
}
