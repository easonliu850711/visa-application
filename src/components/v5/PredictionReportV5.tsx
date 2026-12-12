'use client';

import React from 'react';
import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Info,
  ExternalLink,
  BarChart3,
  LineChart as LineIcon,
} from 'lucide-react';
import type { V5Output } from '@/lib/v5/engine';
import {
  MonthlyInflowOutflowChart,
  BacklogTrendChart,
  PermitBreakdownChart,
  PermitRateChart,
  BureauBacklogRankingChart,
  BureauProcessedRankingChart,
  BureauPressureIndexChart,
} from '@/components/charts/VisaCharts';

interface Props {
  result: V5Output;
}

const PAGE_UPDATED_AT = '2026-12-12';

function StatusBadge({ status }: { status: string }) {
  if (status === 'near_final_stage') {
    return (
      <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-sm px-3 py-1 rounded-full border border-emerald-200 shadow-sm">
        <CheckCircle2 className="w-4 h-4" />
        <span className="font-medium">接近完成區間</span>
      </div>
    );
  }

  if (status === 'available') {
    return (
      <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-sm px-3 py-1 rounded-full border border-blue-200 shadow-sm">
        <Clock className="w-4 h-4" />
        <span className="font-medium">審查進度推估中</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-600 text-sm px-3 py-1 rounded-full border border-rose-200 shadow-sm">
      <AlertCircle className="w-4 h-4" />
      <span className="font-medium">資料不足</span>
    </div>
  );
}

function NatureBadge({ kind }: { kind: 'actual' | 'derived' | 'estimated' }) {
  const styles = {
    actual: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    derived: 'bg-cyan-50 border-cyan-200 text-cyan-700',
    estimated: 'bg-amber-50 border-amber-200 text-amber-700',
  } as const;
  const labels = { actual: '實際', derived: '衍生', estimated: '推算' } as const;
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none tracking-wide ${styles[kind]}`}>
      {labels[kind]}
    </span>
  );
}

function todayLocalDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function diffDays(from: string, to: string) {
  const fromDate = new Date(`${from}T00:00:00`);
  const toDate = new Date(`${to}T00:00:00`);
  return Math.floor((toDate.getTime() - fromDate.getTime()) / 86400000);
}

function getScenarioDateState(date: string) {
  const today = todayLocalDateString();
  const delta = diffDays(today, date);
  if (delta < 0) return { label: `已超過 ${Math.abs(delta).toLocaleString()} 天`, tone: 'text-amber-600' };
  if (delta === 0) return { label: '約今日附近', tone: 'text-emerald-600' };
  return { label: `約剩 ${delta.toLocaleString()} 天`, tone: 'text-slate-500' };
}

function getRemainingLabel(days: number, date: string) {
  const state = getScenarioDateState(date);
  if (days <= 0 && state.label.startsWith('已超過')) return state.label;
  if (days <= 0) return '約今日附近';
  return `約剩 ${days.toLocaleString()} 天`;
}

function getEstimatedTotalDays(applyDate: string, estimatedDate: string) {
  return Math.max(0, diffDays(applyDate, estimatedDate));
}

function ScenarioCard({ title, days, date, basis, dailyRate, highlight, showDailyRate = true }: {
  title: string;
  days: number;
  date: string;
  basis: string;
  dailyRate: number;
  highlight?: boolean;
  showDailyRate?: boolean;
}) {
  const dateState = getScenarioDateState(date);

  return (
    <div className={`rounded-2xl p-4 border transition ${highlight ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 shadow-md shadow-emerald-100' : 'bg-white border-slate-200 shadow-sm'}`}>
      <div className="text-xs text-slate-400 mb-1">{title}</div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-2xl font-black text-slate-900">
            {days.toLocaleString()}<span className="text-xs font-normal ml-1 text-slate-400">天</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">預估：{date}</div>
          <div className={`text-[10px] font-semibold mt-0.5 ${dateState.tone}`}>{dateState.label}</div>
        </div>
        <div className="text-right text-[10px] text-slate-500 leading-relaxed max-w-[120px]">
          {basis}
          {showDailyRate && <><br />日均 {dailyRate} 件</>}
        </div>
      </div>
    </div>
  );
}

function CompactTable({ result }: { result: V5Output }) {
  const rows = result.recentTrend || [];
  if (rows.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
        <LineIcon className="w-4 h-4 text-cyan-600" />
        最近 6 個月統計列表
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] text-left text-slate-400">
          <thead className="text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2 pr-3">月份</th>
              <th className="py-2 pr-3">區分</th>
              <th className="py-2 pr-3 text-right">受理総数</th>
              <th className="py-2 pr-3 text-right">旧受</th>
              <th className="py-2 pr-3 text-right">新受</th>
              <th className="py-2 pr-3 text-right">既済</th>
              <th className="py-2 pr-3 text-right">未済</th>
              <th className="py-2 text-right">許可率</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.month} className="border-b border-slate-100 last:border-0">
                <td className="py-2 pr-3 text-slate-700 font-mono">{row.month}</td>
                <td className="py-2 pr-3">{row.estimated ? <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold leading-none tracking-wide text-amber-700">推估</span> : <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold leading-none tracking-wide text-emerald-700">公開</span>}</td>
                <td className="py-2 pr-3 text-right">{row.receivedTotal.toLocaleString()}</td>
                <td className="py-2 pr-3 text-right">{row.oldReceived.toLocaleString()}</td>
                <td className="py-2 pr-3 text-right">{row.applications.toLocaleString()}</td>
                <td className="py-2 pr-3 text-right text-emerald-700">{row.processed.toLocaleString()}</td>
                <td className="py-2 pr-3 text-right text-amber-600">{row.backlog.toLocaleString()}</td>
                <td className="py-2 text-right text-purple-600">{row.permitRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RangePanel({ result }: { result: V5Output }) {
  const optTotal = getEstimatedTotalDays(result.userApplyDate, result.prediction.optimistic.date);
  const modTotal = getEstimatedTotalDays(result.userApplyDate, result.prediction.moderate.date);
  const consTotal = getEstimatedTotalDays(result.userApplyDate, result.prediction.conservative.date);
  const span = Math.max(1, consTotal - optTotal);
  const modPct = Math.min(95, Math.max(5, ((modTotal - optTotal) / span) * 100));

  return (
    <div className="bg-white rounded-3xl border border-emerald-200 shadow-sm p-4 sm:p-6">
      <div className="flex items-center gap-2 mb-1">
        <Clock className="w-4 h-4 text-emerald-600" />
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">預測區間（總處理天數）</span>
      </div>
      <p className="text-xs text-slate-500 mb-4">實際處理時間預期落在以下區間內；中間情境只是區間內的一個參考點，不是保證值。區間由樂觀／中間／保守三種處理速度情境構成，計算方式見頁尾「計算方法與資料說明」。</p>
      <div className="flex items-end justify-between gap-3 mb-2">
        <div className="text-left">
          <div className="text-[10px] font-medium text-slate-500">樂觀</div>
          <div className="text-xl font-black text-slate-700">{optTotal.toLocaleString()}<span className="text-xs font-normal ml-1 text-slate-400">天</span></div>
          <div className="text-[10px] text-slate-400">{result.prediction.optimistic.date}</div>
        </div>
        <div className="text-center">
          <div className="text-[10px] text-emerald-600 font-bold">中間情境（參考點）</div>
          <div className="text-xl font-black text-emerald-700">{modTotal.toLocaleString()}<span className="text-xs font-normal ml-1 text-emerald-500">天</span></div>
          <div className="text-[10px] text-emerald-600/70">{result.prediction.moderate.date}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-medium text-slate-500">保守</div>
          <div className="text-xl font-black text-slate-700">{consTotal.toLocaleString()}<span className="text-xs font-normal ml-1 text-slate-400">天</span></div>
          <div className="text-[10px] text-slate-400">{result.prediction.conservative.date}</div>
        </div>
      </div>
      <div className="relative h-2.5 rounded-full bg-gradient-to-r from-cyan-200 via-emerald-300 to-amber-300">
        <div
          className="absolute -top-1 w-4 h-4 rounded-full bg-emerald-600 border-2 border-white shadow"
          style={{ left: `calc(${modPct}% - 8px)` }}
          title="中間情境"
        />
      </div>
    </div>
  );
}

interface ContributionStats {
  rawTotal: number;
  usedTotal: number;
  excluded: { duplicate: number; impossible: number; overLimit: number; total: number };
  longCases: number;
  overall: { n: number; median: number; mean: number; min: number; max: number } | null;
  byBureau: { bureau: string; n: number; median: number | null }[];
  applyPeriod: { from: string; to: string } | null;
  withEstimate: { count: number; firstAt: string | null };
  updatedAt: string | null;
}

let statsPromise: Promise<ContributionStats | null> | null = null;

function fetchContributionStats(): Promise<ContributionStats | null> {
  if (!statsPromise) {
    statsPromise = fetch('/visa-application/api/contribute')
      .then(res => res.json())
      .then(data => (data?.data?.stats ?? null) as ContributionStats | null)
      .catch(() => null);
  }
  return statsPromise;
}

function useContributionStats() {
  const [stats, setStats] = useState<ContributionStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchContributionStats().then(s => {
      if (!cancelled) setStats(s);
    });
    return () => { cancelled = true; };
  }, []);

  return stats;
}

function BaselineNote() {
  const stats = useContributionStats();

  return (
    <div className="rounded-2xl border border-amber-200/70 bg-white/70 px-4 py-3 text-xs text-slate-600 leading-relaxed">
      {stats ? (
        <>
          預測誤差基線（與推算分開計算）：原始回報 {stats.rawTotal.toLocaleString()} 件、用於實際天數統計{' '}
          {stats.usedTotal.toLocaleString()} 件、含伺服器端預測值的誤差樣本 {stats.withEstimate.count.toLocaleString()} 件
          （自 2026-12-08 起累積）。誤差樣本目前仍在建立階段，累積足夠樣本後才會進行分局校準。
          回報資料不會即時改變推算結果。請以區間理解推算，不要把單一數字視為確定日期。
        </>
      ) : (
        <>
          預測誤差基線：含伺服器端預測值的誤差樣本自 2026-12-08 起開始累積，目前仍在基線建立階段，
          累積足夠樣本後才會進行分局校準。回報資料不會即時改變推算結果。請以區間理解推算結果，不要把單一數字視為確定日期。
        </>
      )}
    </div>
  );
}

const BUREAU_LABELS: Record<string, string> = {
  yokohama: '横浜',
  tokyo: '東京',
  'tokyo-pure': '東京（横浜除外・推定）',
  osaka: '大阪',
  'osaka-pure': '大阪（神戸除外・推定）',
};

function ActualStatsSection() {
  const stats = useContributionStats();
  if (!stats || !stats.overall) return null;

  const major = stats.byBureau.filter(b => b.median !== null);
  const minor = stats.byBureau.filter(b => b.median === null);
  const minorN = minor.reduce((acc, b) => acc + b.n, 0);
  const periodText = stats.applyPeriod
    ? `申請 ${stats.applyPeriod.from.slice(0, 7)} – ${stats.applyPeriod.to.slice(0, 7)}`
    : '申請期間不明';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm font-bold text-slate-900">已結案回報的實際審查天數</span>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed mb-4">
        由已收到結果的申請者自願回報；每件為申請日至結果日的實際天數，未經任何推算。
      </p>

      <div className="flex flex-wrap items-end gap-x-8 gap-y-3 mb-4">
        <div>
          <div className="text-[10px] text-slate-400">中位數（用於統計 {stats.overall.n.toLocaleString()} 件）</div>
          <div className="text-3xl font-black text-slate-900">
            {stats.overall.median.toLocaleString()}
            <span className="text-sm font-normal ml-1 text-slate-400">天</span>
          </div>
        </div>
        <div className="text-xs text-slate-500 leading-relaxed">
          平均 {stats.overall.mean.toLocaleString()} 天<br />
          範圍 {stats.overall.min.toLocaleString()} – {stats.overall.max.toLocaleString()} 天
        </div>
      </div>

      {(major.length > 0 || minorN > 0) && (
        <div className="space-y-1.5 mb-4 text-xs text-slate-600">
          {major.map(b => (
            <div key={b.bureau} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
              <span className="text-slate-700">{BUREAU_LABELS[b.bureau] ?? b.bureau}</span>
              <span>
                中位 {b.median!.toLocaleString()} 天
                <span className="text-slate-400 ml-2">n={b.n.toLocaleString()}</span>
              </span>
            </div>
          ))}
          {minorN > 0 && (
            <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
              <span className="text-slate-700">其他分局（樣本不足，不單獨統計）</span>
              <span className="text-slate-400">共 {minorN.toLocaleString()} 件</span>
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[11px] text-slate-600 leading-relaxed">
        資料說明：原始回報 {stats.rawTotal.toLocaleString()} 件｜用於統計 {stats.usedTotal.toLocaleString()} 件｜
        未計入 {stats.excluded.total.toLocaleString()} 件（重複 {stats.excluded.duplicate.toLocaleString()}、
        不可能值 {stats.excluded.impossible.toLocaleString()}、超過 1095 天 {stats.excluded.overLimit.toLocaleString()}）｜
        {periodText}
        {stats.updatedAt ? `｜更新：${stats.updatedAt}` : ''}
        {stats.longCases > 0 ? <><br />含 {stats.longCases.toLocaleString()} 件超過 2 年的長案（計入統計，僅在此標示）。</> : null}
        {stats.usedTotal < 30 ? <><br />⚠️ 樣本仍少，數字會隨新回報明顯變動。</> : null}
      </div>
    </div>
  );
}

function moderateTotalDays(result: V5Output) {
  return getEstimatedTotalDays(result.userApplyDate, result.prediction.moderate.date);
}

// 主畫面一行：量化「模型估計總天數」與「實際案例中位數」的落差，避免訪客把
// 兩者誤認為同一世代的直接對照（WEB-REVIEW-01 P2-2）。細節見方法節。
function GapSummaryLine({ result }: { result: V5Output }) {
  const stats = useContributionStats();
  if (!stats || !stats.overall) return null;
  const total = moderateTotalDays(result);
  if (total <= 0) return null;
  const median = stats.overall.median;
  const diff = total - median;
  const ratio = median > 0 ? (total / median).toFixed(1) : null;
  return (
    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 mt-3 leading-relaxed">
      對照提醒：上方中間情境的總天數約 {total.toLocaleString()} 天，比實際案例中位數 {median.toLocaleString()} 天
      {diff >= 0 ? `多約 ${diff.toLocaleString()} 天` : `少約 ${Math.abs(diff).toLocaleString()} 天`}
      {ratio ? `（約 ${ratio} 倍）` : ''}。兩者是不同申請世代、不可直接相比，原因見頁尾「計算方法與資料說明」。
    </p>
  );
}

// 方法節詳細版：量化落差並說明成因與目前無法校準的限制。
function GapExplanation({ result }: { result: V5Output }) {
  const stats = useContributionStats();
  if (!stats || !stats.overall) return null;
  const total = moderateTotalDays(result);
  const optTotal = getEstimatedTotalDays(result.userApplyDate, result.prediction.optimistic.date);
  const consTotal = getEstimatedTotalDays(result.userApplyDate, result.prediction.conservative.date);
  const median = stats.overall.median;
  const periodText = stats.applyPeriod
    ? `${stats.applyPeriod.from.slice(0, 7)} – ${stats.applyPeriod.to.slice(0, 7)}`
    : '期間不明';
  return (
    <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 px-4 py-3 text-xs text-slate-600 leading-relaxed space-y-2">
      <p className="font-bold text-slate-800">為什麼推算天數和實際案例中位數差這麼多？</p>
      <p>
        以你這次查詢為例：中間情境的總處理天數約 {total.toLocaleString()} 天
        （區間 {optTotal.toLocaleString()} – {consTotal.toLocaleString()} 天），
        而已結案回報的實際中位數是 {median.toLocaleString()} 天
        （用於統計 {stats.overall.n.toLocaleString()} 件、申請期間 {periodText}）。
        這不是同一個世代的數字，不能直接拿來判斷哪個「比較準」，原因有三：
      </p>
      <p>
        1. 世代不同：實際案例多是較早申請、已經結案的人，當時的積壓量與處理速度和現在不同；
        現在新申請的人排在目前的積壓隊伍後面，模型因此估出較長的等待。
      </p>
      <p>
        2. 模型假設偏保守：排隊模擬假設案件大致依受理順序處理，並以最近公開月份的處理速度逐月扣除積壓；
        尚未公開的月份還要用近期趨勢推估。實際審查不完全照順序，個案可能比模擬早、也可能更晚。
      </p>
      <p>
        3. 實際樣本還太少：目前用於統計的回報只有 {stats.overall.n.toLocaleString()} 件，且是自願回報、
        不是官方全體統計；含伺服器端預測值的誤差樣本目前 {stats.withEstimate.count.toLocaleString()} 件
        （自 2026-12-08 起累積），還沒有足夠資料能實測模型誤差或校準參數。
        在誤差樣本累積到可校準之前，請把推算當作「依目前積壓與速度的情境估計」，
        把實際中位數當作「過去結案案例的參考」，兩者都不是你的保證日期。
      </p>
    </div>
  );
}

function ActualStatsSummary({ result }: { result: V5Output }) {
  const stats = useContributionStats();
  if (!stats || !stats.overall) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="text-[10px] text-slate-400">實際案例的中位等待（共 {stats.usedTotal.toLocaleString()} 件）</div>
      <div className="text-3xl font-black text-slate-900">
        {stats.overall.median.toLocaleString()}
        <span className="text-sm font-normal ml-1 text-slate-400">天</span>
      </div>
      <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
        實際案例 {stats.usedTotal.toLocaleString()} 件（已排除重複與異常值）
        {stats.usedTotal < 30 ? '；樣本較少，僅供對照' : ''}。
        <a href="#full-stats" className="text-teal-700 underline underline-offset-2 ml-1">看完整統計</a>
      </p>
      <GapSummaryLine result={result} />
    </div>
  );
}

export default function PredictionReportV5({ result }: Props) {
  const isNearFinal = result.status === 'near_final_stage';
  const hasError = result.status === 'insufficient_data' || result.status === 'error';

  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <AlertCircle className="w-10 h-10 text-rose-400 mb-2" />
        <p className="text-sm text-rose-600">{result.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-lg font-bold text-slate-900">
            {result.bureau} — 審查時間預估
          </div>
          <div className="text-xs text-slate-400 mt-0.5">一般永住申請</div>
        </div>
        <StatusBadge status={result.status} />
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800/85 leading-relaxed">
            依據我們實際詢問到的案例觀察，永住案件不一定完全依照受理順序完成。若前方案件出現補件、局內分流、插隊案件、優先審核案件或個案確認，實際通知時間平均可能比統計推估晚約 1 個月。
          </p>
        </div>
      </div>

      <section className="space-y-6 rounded-3xl border border-amber-200/80 border-l-4 border-l-amber-400 bg-amber-50/40 p-4 shadow-sm sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-5 w-1.5 rounded-full bg-amber-400 shrink-0" />
            <h3 className="text-lg font-black tracking-tight text-slate-900">你的推算結果</h3>
            <NatureBadge kind="estimated" />
          </div>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            依你輸入的分局與申請日，以官方處理速度模擬；是估算，不是官方公布的日期。
          </p>
          <div className="rounded-xl bg-white/80 border border-amber-200/70 px-4 py-2.5 mt-3 text-xs text-slate-600">
            你的輸入：{result.bureau}・申請日 {result.userApplyDate}・已等待{' '}
            <span className="font-bold text-slate-800">{result.alreadyWaitedDays.toLocaleString()} 天</span>
            （依你輸入的申請日計算）
          </div>
        </div>

        <RangePanel result={result} />

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <div className="text-xs text-emerald-700 font-bold tracking-wider mb-2">預估仍需等待</div>
            <div className="text-2xl md:text-3xl font-bold text-emerald-700 leading-none">
              {result.estimatedDays.toLocaleString()}
              <span className="text-base font-bold ml-1 text-emerald-600">天</span>
            </div>
            <p className="text-xs text-emerald-700 mt-3">
              {getRemainingLabel(result.estimatedDays, result.estimatedCompletionDate)}
            </p>
          </div>

          <div className="mt-4 text-center">
            <p className="text-sm text-slate-500">
              中間推估日期：<span className="font-semibold text-slate-700">{result.estimatedCompletionDate}</span>
            </p>
            <p className="text-[11px] text-slate-400 mt-1">中間推估日期是區間中間情境的參考點，請以預測區間為主。</p>

            {isNearFinal && (
              <p className="text-sm text-amber-700 mt-2 leading-relaxed">
                已接近完成區間；依目前推估日期判斷，
                <span className="font-semibold">{getScenarioDateState(result.estimatedCompletionDate).label}</span>。
                若尚未收到通知，可能進入補件、內部確認、通知等待或個案延遲區間。
              </p>
            )}
          </div>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          依日本政府 e-Stat 官方統計推算，非官方保證。
          <a href="#method-notes" className="text-teal-700 underline underline-offset-2 ml-1">怎麼算出來的？</a>
        </p>
      </section>

      <section className="space-y-6 rounded-3xl border border-slate-300/80 border-l-4 border-l-emerald-600 bg-slate-50/70 p-4 shadow-sm sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
            <h3 className="text-lg font-black tracking-tight text-slate-900">實際數據（非推演）</h3>
            <NatureBadge kind="actual" />
          </div>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            以下數字來自政府公開統計與已結案的真實回報，沒有經過推算。
          </p>
        </div>

        <ActualStatsSummary result={result} />
      </section>

      {result.warnings?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
          {result.warnings.map((w, i) => (
            <div key={i} className="text-xs text-amber-700 leading-relaxed">⚠️ {w}</div>
          ))}
        </div>
      )}

      <div className="text-xs text-slate-500 text-center leading-relaxed px-2">{result.message}</div>
    </div>
  );
}

export function MethodNotesSection({ result }: Props) {
  const actualTrend = result.publicTrend?.length ? result.publicTrend : (result.recentTrend || []).filter(row => !row.estimated);

  return (
    <section id="method-notes" className="mt-16 border-t border-slate-200/60 pt-12">
      <div className="text-center mb-8">
        <h2 className="text-xl font-black text-slate-800">計算方法與資料說明</h2>
        <p className="text-xs text-slate-500 mt-2">本頁最後更新：{PAGE_UPDATED_AT}</p>
      </div>

      <div className="space-y-10 max-w-4xl mx-auto">
        <div>
          <h3 className="text-sm font-black text-slate-800 mb-3">計算方法</h3>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              本頁的推算是「排隊模擬」：依你輸入的分局與申請日，先用 e-Stat 每月公開的受理、既済（已處理）與未済（積壓）件數，估計你在申請當月隊伍中的位置，再以該局最近的處理速度逐月往後推，得到樂觀／中間／保守三種情境（分別採最新公開 1 個月、最近 3 個月、最近 6 個月的處理速度）。申請月份的統計尚未公開時，改以最新公開月份的位置估計。推算只使用官方統計與你自己的輸入；訪客回報的實際天數只用於下方實際統計與預測誤差校驗，不會改變推算結果。
            </p>
            <div className="flex items-start gap-2 border-t border-slate-100 pt-3">
              <Info className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-500 leading-relaxed">
                政府統計通常會滯後約三個月；尚未公開的月份會以近期趨勢補足，並在表格中標示為「推估」。為避免誤解，圖表僅呈現最新 6 個已公開的實際統計月份。成田、羽田、中部、關西空港支局未列入永住申請選項；純東京版與純大阪版為依公開支局數值拆分後的推定值。
              </p>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-black text-slate-800 mb-3">資料與清洗</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-cyan-50 border border-cyan-200 rounded-xl p-3">
                <div className="text-[10px] text-cyan-700/70">最新公開統計月</div>
                <div className="text-lg font-black text-cyan-700">{result.latestMonthStats.month || result.latestMonth}</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                <div className="text-[10px] text-blue-700/70">推估涵蓋至</div>
                <div className="text-lg font-black text-blue-700">{result.projectedThroughMonth || result.latestMonth}</div>
                <div className="text-[10px] text-blue-700/50 mt-0.5">{result.projectedMonthsCount > 0 ? `含 ${result.projectedMonthsCount} 個未公開月推估` : '無未公開月推估'}</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="text-[10px] text-slate-500">統計更新日</div>
                <div className="text-lg font-black text-slate-800">{result.latestStatsUpdatedAt}</div>
              </div>
            </div>

            <BaselineNote />
            <GapExplanation result={result} />
            <ActualStatsSection />
          </div>
        </div>

        <div id="full-stats">
          <h3 className="text-sm font-black text-slate-800 mb-3">完整統計</h3>
          <div className="space-y-6">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-800 leading-relaxed">
              圖表顯示最新 6 個已公開的實際統計月份；尚未公開月份的推估值僅用於等待時間換算與下方表格標示，不納入圖表趨勢。
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MonthlyInflowOutflowChart data={actualTrend} />
              <BacklogTrendChart data={actualTrend} />
              <PermitBreakdownChart data={actualTrend} />
              <PermitRateChart data={actualTrend} />
            </div>

            <CompactTable result={result} />

            {result.bureauRanking?.length > 0 && (
              <div>
                <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">受理、完成、未済為官方實際統計；處理壓力指數與「約 X 月量」為推算衍生值。</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <BureauBacklogRankingChart data={result.bureauRanking} />
                  <BureauPressureIndexChart data={result.bureauRanking} />
                  <BureauProcessedRankingChart data={result.bureauRanking} />
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
                      <BarChart3 className="w-4 h-4 text-cyan-600" />
                      各局處理壓力列表
                    </div>
                    <div className="space-y-2 max-h-64 overflow-auto pr-1">
                      {result.bureauRanking.slice(0, 12).map(row => (
                        <div key={row.bureauCode} className="grid grid-cols-4 gap-2 text-[11px] text-slate-500 border-b border-slate-100 pb-2 last:border-0">
                          <span className="text-slate-700">{row.bureau}</span>
                          <span>受理 {row.receivedTotal.toLocaleString()}</span>
                          <span>完成 {row.processed.toLocaleString()}</span>
                          <span className="text-rose-600 inline-flex items-center gap-1">約 {row.estimatedMonthsByLatestSpeed} 月量 <NatureBadge kind="estimated" /></span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">以下情境卡的天數為「自今日起的剩餘天數」，與主畫面預測區間的「總處理天數」口徑不同。各情境僅標示採用的處理速度期間，不列逐日處理量。</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <ScenarioCard title="樂觀" {...result.prediction.optimistic} showDailyRate={false} />
                <ScenarioCard title="中間" {...result.prediction.moderate} highlight showDailyRate={false} />
                <ScenarioCard title="保守" {...result.prediction.conservative} showDailyRate={false} />
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-black text-slate-800 mb-3">資料來源</h3>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex items-center gap-1.5 text-slate-500 text-[10px] mb-1">
              <ExternalLink className="w-3 h-3" />
              資料來源
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              e-Stat 政府統計「出入国管理統計」。模型使用公開表中的受理旧受、新受、既済與未済欄位建立隊伍推估；網站僅顯示推估結果與統計證據，不保證個案實際通知日。
              另一資料來源為訪客自願回報的實際審查天數（見上方「資料與清洗」）：統計前會以（分局、申請日、結果日）去重並排除小於 1 天或超過 1095 天的不可能值，排除件數公開標示於該節；回報不影響推算結果。
            </p>
            <p className="text-[10px] text-slate-400 mt-1 break-all">{result.dataSourceUrl}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
