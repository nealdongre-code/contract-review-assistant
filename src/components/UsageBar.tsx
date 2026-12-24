import { formatUsd } from "../lib/pricing";
import type { UsageRecord } from "../lib/types";

export function UsageBar({ records }: { records: UsageRecord[] }) {
  const live = records.filter((r) => !r.demo);
  const totalIn = live.reduce((s, r) => s + r.inputTokens, 0);
  const totalOut = live.reduce((s, r) => s + r.outputTokens, 0);
  const totalCost = live.reduce((s, r) => s + r.costUsd, 0);
  const last = records[records.length - 1];
  return (
    <footer className="usage">
      <div>
        <strong>API usage this session:</strong> {live.length} call{live.length === 1 ? "" : "s"} · {totalIn.toLocaleString()} input +{" "}
        {totalOut.toLocaleString()} output tokens · <strong>{formatUsd(totalCost)}</strong>
      </div>
      {last && (
        <div className="meta">
          Last: {last.label}
          {last.demo ? " (demo, no API call)" : ` · ${last.model} · ${last.inputTokens.toLocaleString()} in / ${last.outputTokens.toLocaleString()} out · ${formatUsd(last.costUsd)}`}
        </div>
      )}
    </footer>
  );
}
