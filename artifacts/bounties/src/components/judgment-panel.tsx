import { CheckCircle, XCircle, GitBranch, Target, Cpu, Clock, TrendingUp } from "lucide-react";
import { scoreBounty, scoreLabel, FitResult } from "@/lib/fit-score";

interface JudgmentPanelProps {
  bounty: {
    title: string;
    description: string;
    category: string;
    reward: number;
    currency: string;
    repoUrl?: string | null;
  };
}

const LEVEL_STYLES = {
  hot:  { bar: "bg-primary",      text: "text-primary",          border: "border-primary",       label: "HOT MATCH" },
  good: { bar: "bg-green-500",    text: "text-green-400",        border: "border-green-500",     label: "GOOD FIT"  },
  ok:   { bar: "bg-yellow-500",   text: "text-yellow-400",       border: "border-yellow-500",    label: "POSSIBLE"  },
  low:  { bar: "bg-zinc-600",     text: "text-muted-foreground", border: "border-border",        label: "LOW FIT"   },
};

function estimateHours(fit: FitResult, text: string): { min: number; max: number } {
  const lower = text.toLowerCase();
  if (/\b(quick fix|patch|hotfix|1 line|one line)\b/.test(lower)) return { min: 1, max: 3 };
  if (/\b(1 file|one file|single file)\b/.test(lower))             return { min: 2, max: 5 };
  if (/\b(1 bug|one bug|single bug)\b/.test(lower))                return { min: 3, max: 6 };
  if (fit.score >= 7)  return { min: 4, max: 8 };
  if (fit.score >= 4)  return { min: 6, max: 12 };
  if (fit.score >= 2)  return { min: 10, max: 20 };
  return { min: 15, max: 40 };
}

function Signal({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={`flex items-start gap-2 text-sm ${ok ? "text-foreground" : "text-red-400"}`}>
      {ok
        ? <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
        : <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
      }
      <span className="font-mono text-xs leading-relaxed">{label}</span>
    </div>
  );
}

export function JudgmentPanel({ bounty }: JudgmentPanelProps) {
  const fit = scoreBounty(bounty);
  const level = scoreLabel(fit.score);
  const style = LEVEL_STYLES[level];
  const fullText = [bounty.title, bounty.description].join(" ");
  const hrs = estimateHours(fit, fullText);
  const rateMin = Math.round(bounty.reward / hrs.max);
  const rateMax = Math.round(bounty.reward / hrs.min);

  const maxScore = 15;
  const barWidth = Math.min(100, Math.round((fit.score / maxScore) * 100));

  const hasScope = /\b(1 file|one file|single file|1 bug|one bug|patch|hotfix|quick fix|\d+ lines?|line \d+)\b/i.test(fullText);

  return (
    <div className="border-2 border-border rounded-sm bg-card overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b-2 border-border bg-secondary/20 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <span className="font-mono text-xs uppercase font-bold tracking-wider text-muted-foreground">
            Judgment View
          </span>
        </div>
        <span className={`font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm border ${style.border} ${style.text} bg-card`}>
          {style.label}
        </span>
      </div>

      <div className="p-5 space-y-5">
        {/* Score bar */}
        <div>
          <div className="flex justify-between items-end mb-2">
            <span className="font-mono text-xs uppercase text-muted-foreground">Fit Score</span>
            <span className={`text-3xl font-bold tabular-nums ${style.text}`}>{fit.score}</span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className={`h-full ${style.bar} rounded-full transition-all`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="font-mono text-[10px] text-muted-foreground">0</span>
            <span className="font-mono text-[10px] text-muted-foreground">15</span>
          </div>
        </div>

        {/* Signals */}
        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase text-muted-foreground font-bold mb-3 flex items-center gap-1.5">
            <Cpu className="h-3 w-3" /> Signals
          </div>

          <Signal ok={!!bounty.repoUrl} label={bounty.repoUrl ? "Repo / code linked (+2)" : "No repo linked (red flag)"} />
          <Signal ok={hasScope} label={hasScope ? "Bounded scope — 1 file / 1 bug (+2)" : "Scope unclear — may expand"} />

          {fit.greenMatches.map((group) => (
            <Signal key={group} ok={true} label={`Skill match: ${group}`} />
          ))}

          {fit.redReasons
            .filter((r) => r !== "No repo / code linked")
            .map((reason) => (
              <Signal key={reason} ok={false} label={reason} />
            ))}

          {fit.greenMatches.length === 0 && fit.redReasons.filter(r => r !== "No repo / code linked").length === 0 && (
            <p className="font-mono text-xs text-muted-foreground italic">No strong skill signals detected.</p>
          )}
        </div>

        {/* Repo check */}
        {bounty.repoUrl && (
          <div className="space-y-1">
            <div className="font-mono text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
              <GitBranch className="h-3 w-3" /> Code Available
            </div>
            <p className="font-mono text-[11px] text-green-400 break-all leading-relaxed">{bounty.repoUrl}</p>
          </div>
        )}

        {/* €/hr estimate */}
        <div className="pt-1 border-t border-border space-y-3">
          <div className="font-mono text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1.5">
            <TrendingUp className="h-3 w-3" /> Rate Estimate
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-secondary/40 rounded-sm p-3 text-center border border-border">
              <div className="font-mono text-[10px] uppercase text-muted-foreground mb-1 flex items-center justify-center gap-1">
                <Clock className="h-3 w-3" /> Est. hours
              </div>
              <div className="font-bold text-sm text-foreground">{hrs.min}–{hrs.max}h</div>
            </div>
            <div className="bg-secondary/40 rounded-sm p-3 text-center border border-border col-span-2">
              <div className="font-mono text-[10px] uppercase text-muted-foreground mb-1">
                {bounty.currency}/hr range
              </div>
              <div className={`font-bold text-sm ${rateMin >= 100 ? "text-green-400" : rateMin >= 50 ? "text-yellow-400" : "text-muted-foreground"}`}>
                {rateMin}–{rateMax} {bounty.currency}/hr
              </div>
            </div>
          </div>
          <p className="font-mono text-[10px] text-muted-foreground leading-relaxed">
            Payout {bounty.reward} {bounty.currency} ÷ estimated {hrs.min}–{hrs.max}h of work.
            {rateMin >= 100 ? " Strong rate." : rateMin >= 50 ? " Reasonable." : " Verify scope before claiming."}
          </p>
        </div>
      </div>
    </div>
  );
}
