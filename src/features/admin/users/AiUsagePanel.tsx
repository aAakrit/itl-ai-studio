/* eslint-disable prettier/prettier */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminUserUsage } from "@/hooks";
import type {
  AIUsageSummary,
  BridgeConnectorUsage,
  BridgeUsageTotals,
  UserUsageHistory,
  WebsiteAiUsage,
} from "@/types/admin";
import { EMPTY, formatDateTime, formatNumber, titleCase } from "./admin-user-utils";

const RANGES = [
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "365", label: "Last 12 months" },
  { value: "3650", label: "All saved history" },
];

/** "2026-12-10" (already a calendar day) -> "10 Dec 2026", without any timezone shifting. */
function formatDay(value: string): string {
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function limitText(limit?: number | null) {
  return limit == null ? "no limit" : formatNumber(limit);
}

const PERIODS: { key: keyof BridgeUsageTotals; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "last_7_days", label: "Last 7 days" },
  { key: "last_30_days", label: "Last 30 days" },
  { key: "this_month", label: "This month" },
  { key: "this_year", label: "This year" },
  { key: "all_time", label: "All time" },
];

function DailyTable({
  rows,
  columns,
}: {
  rows: Record<string, string | number | null>[];
  columns: { key: string; label: string; render?: (row: Record<string, string | number | null>) => string }[];
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? rows : rows.slice(0, 14);
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">
        No usage saved for this period.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <div className="max-h-72 overflow-y-auto rounded-lg border border-border/60">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.key} className={c.key === "date" ? "" : "text-right"}>
                  {c.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => (
              <TableRow key={String(row.date)}>
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.key === "date" ? "" : "text-right tabular-nums"}>
                    {c.render ? c.render(row) : String(row[c.key] ?? EMPTY)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {rows.length > 14 && (
        <Button size="sm" variant="ghost" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Show fewer days" : `Show all ${rows.length} days`}
        </Button>
      )}
    </div>
  );
}

function BridgeConnectorBlock({ c }: { c: BridgeConnectorUsage }) {
  return (
    <div className="space-y-3 rounded-lg border border-border/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold">{c.label}</p>
        {c.plan_status && (
          <Badge variant="outline" className="capitalize">
            {c.plan_status}
          </Badge>
        )}
        {c.plan && <span className="text-xs text-muted-foreground">{c.plan}</span>}
        {c.expires_at && (
          <span className="text-xs text-muted-foreground">· until {formatDateTime(c.expires_at)}</span>
        )}
      </div>

      {!c.configured ? (
        <p className="text-xs text-muted-foreground">This connector isn't configured on the server.</p>
      ) : (
        <>
          {c.live_error && (
            <p className="text-xs text-warning">
              Live status unavailable ({c.live_error}). Saved history is shown below.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <UsageBar
              label="Searches today"
              used={c.today.searches ?? 0}
              limit={c.today.search_limit}
            />
            <UsageBar
              label="Documents today"
              used={c.today.documents ?? 0}
              limit={c.today.document_limit}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PERIODS.map(({ key, label }) => (
              <div key={key} className="rounded-md border border-border/60 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {label}
                </p>
                <p className="mt-0.5 text-sm font-medium">
                  {formatNumber(c.totals[key].searches)} searches
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatNumber(c.totals[key].documents)} documents · {c.totals[key].active_days} active
                  day{c.totals[key].active_days === 1 ? "" : "s"}
                </p>
              </div>
            ))}
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Daily history
            </p>
            <DailyTable
              rows={c.daily}
              columns={[
                { key: "date", label: "Date", render: (r) => formatDay(String(r.date)) },
                { key: "searches", label: "Searches" },
                { key: "documents", label: "Documents" },
                {
                  key: "limits",
                  label: "Daily limits",
                  render: (r) => `${limitText(r.search_limit as number | null)} / ${limitText(r.document_limit as number | null)}`,
                },
              ]}
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {c.tracking_since
                ? `Saved since ${formatDateTime(c.tracking_since)}. Days with no usage aren't listed.`
                : "Nothing saved yet — usage is collected hourly and whenever this tab is opened."}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function WebsiteAiBlock({ ai }: { ai: WebsiteAiUsage }) {
  return (
    <div className="space-y-3 rounded-lg border border-border/60 p-4">
      <p className="text-sm font-semibold">Website AI (chat, case law, notice reply, summarizer)</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PERIODS.map(({ key, label }) => (
          <div key={key} className="rounded-md border border-border/60 p-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="mt-0.5 text-sm font-medium">
              {formatNumber(ai.totals[key].questions)} questions
            </p>
            <p className="text-xs text-muted-foreground">
              {formatNumber(ai.totals[key].deep_research)} deep research · {ai.totals[key].active_days} active
              day{ai.totals[key].active_days === 1 ? "" : "s"}
            </p>
          </div>
        ))}
      </div>
      {ai.by_type.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ai.by_type.map((t) => (
            <Badge key={t.type} variant="outline" className="text-[11px]">
              {titleCase(t.type)} · {formatNumber(t.questions)}
            </Badge>
          ))}
        </div>
      )}
      <DailyTable
        rows={ai.daily}
        columns={[
          { key: "date", label: "Date", render: (r) => formatDay(String(r.date)) },
          { key: "questions", label: "Questions" },
          { key: "deep_research", label: "Deep research" },
          { key: "web_search", label: "Web search" },
        ]}
      />
    </div>
  );
}

function UsageHistory({ userId }: { userId: number }) {
  const [days, setDays] = useState("90");
  const { data, isLoading } = useAdminUserUsage(userId, Number(days));
  const usage = data as UserUsageHistory | undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">ITL Bridge AI usage</p>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="h-8 w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGES.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading && !usage ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : !usage ? (
        <p className="text-sm text-muted-foreground">Couldn't load usage.</p>
      ) : (
        <>
          {usage.bridge.connectors.map((c) => (
            <BridgeConnectorBlock key={c.key} c={c} />
          ))}
          <p className="text-[11px] text-muted-foreground">
            Days follow the {usage.bridge.timezone} calendar.
          </p>
          <WebsiteAiBlock ai={usage.website_ai} />
        </>
      )}
    </div>
  );
}

function UsageBar({
  label,
  used,
  limit,
  remaining,
}: {
  label: string;
  used?: number | null;
  limit?: number | null;
  remaining?: number | null;
}) {
  const configured = limit !== null && limit !== undefined;
  const pct = configured && limit > 0 ? Math.min(100, ((used ?? 0) / limit) * 100) : 0;

  return (
    <div className="rounded-lg border border-border/60 p-3">
      <div className="flex items-baseline justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className="text-sm font-semibold">
          {configured ? `${formatNumber(used ?? 0)} / ${formatNumber(limit)}` : "Not configured"}
        </p>
      </div>
      {configured && (
        <>
          <Progress value={pct} className="mt-2 h-1.5" />
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {remaining === null || remaining === undefined
              ? EMPTY
              : `${formatNumber(remaining)} remaining`}
          </p>
        </>
      )}
    </div>
  );
}

/**
 * AI usage panel. The backend has no admin AI-limit endpoints yet, so the
 * "Edit limits" / "Reset usage" affordances are rendered disabled — the layout
 * is already in place for when those endpoints land.
 */
export function AiUsagePanel({ usage, userId }: { usage?: AIUsageSummary | null; userId?: number }) {
  const notConfigured = !usage || usage.daily_limit === null || usage.daily_limit === undefined;

  return (
    <div className="space-y-6">
      {userId != null && <UsageHistory userId={userId} />}
      <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Website AI limits</p>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" disabled title="Available in a future release">
            Edit limits
          </Button>
          <Button size="sm" variant="outline" disabled title="Available in a future release">
            Reset usage
          </Button>
        </div>
      </div>

      {notConfigured && (
        <p className="rounded-lg border border-dashed border-border/60 p-4 text-center text-sm text-muted-foreground">
          No AI usage limits are configured for this user.
        </p>
      )}

      {usage && !notConfigured && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <UsageBar
              label="Daily"
              used={usage.daily_used}
              limit={usage.daily_limit}
              remaining={usage.daily_remaining}
            />
            <UsageBar
              label="Monthly"
              used={usage.monthly_used}
              limit={usage.monthly_limit}
              remaining={usage.monthly_remaining}
            />
            <UsageBar
              label="Yearly"
              used={usage.yearly_used}
              limit={usage.yearly_limit}
              remaining={usage.yearly_remaining}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="Token balance" value={formatNumber(usage.token_balance)} />
            <Stat label="Tokens used" value={formatNumber(usage.tokens_used)} />
            <Stat label="Reset frequency" value={titleCase(usage.reset_frequency)} />
            <Stat label="Last reset" value={formatDateTime(usage.last_reset_at)} />
          </div>
        </>
      )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}
