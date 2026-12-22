'use client';

import React from 'react';
import type { AdminStatsDto, StatBreakdownItem } from '@plov-chrok/shared';
import {
  BarChart3,
  Calendar,
  Clock,
  Droplets,
  MapPin,
  MessageSquare,
  Repeat,
  TrendingUp,
  Users,
} from 'lucide-react';

interface AdminAnalyticsSectionProps {
  stats: AdminStatsDto;
  onFilterByDepth: (depth: string) => void;
  onFilterByFrequency: (freq: string) => void;
  onFilterByProvince: (province: string) => void;
}

function BreakdownCard({
  title,
  subtitle,
  icon,
  items,
  totalDenominator,
  barColorClass = 'bg-brand-600',
  onItemClick,
  emptyMessage = 'No data recorded yet.',
}: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  items: StatBreakdownItem[];
  totalDenominator?: number;
  barColorClass?: string;
  onItemClick?: (label: string) => void;
  emptyMessage?: string;
}) {
  const total =
    totalDenominator ?? items.reduce((sum, item) => sum + item.count, 0);
  const maxCount = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            {icon}
            <span>{title}</span>
          </h3>
          {subtitle && (
            <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>
        {total > 0 && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            {total} total
          </span>
        )}
      </div>

      {items.length > 0 ? (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const sharePct =
              total > 0 ? Math.round((item.count / total) * 100) : 0;
            const widthPct = Math.max(4, Math.round((item.count / maxCount) * 100));

            const inner = (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-slate-800 truncate">
                    {item.label}
                  </span>
                  <span className="text-slate-600 shrink-0 tabular-nums">
                    {item.count}{' '}
                    <span className="text-slate-400">({sharePct}%)</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );

            return (
              <li key={item.label}>
                {onItemClick ? (
                  <button
                    type="button"
                    onClick={() => onItemClick(item.label)}
                    className="w-full text-left rounded-lg p-1 -m-1 hover:bg-slate-50 transition-colors"
                    title={`Filter reports by ${item.label}`}
                  >
                    {inner}
                  </button>
                ) : (
                  inner
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-slate-500 py-4">{emptyMessage}</p>
      )}
    </div>
  );
}

export function AdminAnalyticsSection({
  stats,
  onFilterByDepth,
  onFilterByFrequency,
  onFilterByProvince,
}: AdminAnalyticsSectionProps) {
  const maxDaily = Math.max(
    1,
    ...stats.submissionsLast14Days.map((d) => d.count),
  );
  const maxMonth = Math.max(1, ...stats.byFloodMonth.map((m) => m.count));
  const totalFloodMonths = stats.byFloodMonth.reduce(
    (sum, m) => sum + m.count,
    0,
  );
  const commuteTotal = stats.byCommuteExperience.reduce(
    (sum, item) => sum + item.count,
    0,
  );

  const commuteColors: Record<string, string> = {
    Yes: 'bg-rose-500',
    No: 'bg-emerald-500',
    'Not sure': 'bg-amber-400',
  };

  return (
    <section className="space-y-5" aria-label="Statistical Analytics">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand-700" />
            Flood Survey Statistics & Insights
          </h2>
          <p className="text-xs text-slate-500">
            Live database aggregations across all Q01–Q10 submissions. Click any
            province, depth, or frequency bar to filter reports below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700">
            <MapPin className="w-3.5 h-3.5 text-red-600" />
            {stats.withFloodLocation} main pins
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700">
            <MapPin className="w-3.5 h-3.5 text-violet-600" />
            {stats.withOtherFloodLocation} extra pins (Q10)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
            +{stats.submittedLast7Days} in last 7 days
          </span>
        </div>
      </div>

      {/* Row 1: Daily Submission Trend + Seasonal Flood Months */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-700" />
                Daily Submissions (Last 14 Days)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Cambodia time (UTC+7)
              </p>
            </div>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
              {stats.submissionsLast14Days.reduce((s, d) => s + d.count, 0)} in
              14d
            </span>
          </div>

          <div className="h-40 flex items-end gap-1.5 pt-4 border-b border-slate-100 pb-1">
            {stats.submissionsLast14Days.map((day) => {
              const heightPct =
                day.count > 0
                  ? Math.max(12, Math.round((day.count / maxDaily) * 100))
                  : 4;
              const shortDate = day.date.slice(5);
              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-1 group"
                  title={`${day.date}: ${day.count} report${day.count === 1 ? '' : 's'}`}
                >
                  <span className="text-[10px] font-semibold text-slate-600 tabular-nums h-3.5">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div className="w-full flex items-end justify-center flex-1">
                    <div
                      className={`w-full max-w-[22px] rounded-t-md transition-all ${
                        day.count > 0
                          ? 'bg-brand-600 group-hover:bg-brand-700'
                          : 'bg-slate-100'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-400 -rotate-45 origin-center sm:rotate-0 tabular-nums">
                    {shortDate}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-600" />
                Reported Flood Seasonality (By Month)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Months selected in Q06 across flood reports
              </p>
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
              {totalFloodMonths} dated
            </span>
          </div>

          <div className="h-40 flex items-end gap-1.5 pt-4 border-b border-slate-100 pb-1">
            {stats.byFloodMonth.map((m) => {
              const heightPct =
                m.count > 0
                  ? Math.max(12, Math.round((m.count / maxMonth) * 100))
                  : 4;
              return (
                <div
                  key={m.month}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-1 group"
                  title={`${m.label}: ${m.count} report${m.count === 1 ? '' : 's'}`}
                >
                  <span className="text-[10px] font-semibold text-slate-600 tabular-nums h-3.5">
                    {m.count > 0 ? m.count : ''}
                  </span>
                  <div className="w-full flex items-end justify-center flex-1">
                    <div
                      className={`w-full max-w-[24px] rounded-t-md transition-all ${
                        m.count > 0
                          ? 'bg-sky-500 group-hover:bg-sky-600'
                          : 'bg-slate-100'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500">
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Commute Experience, Age Group, Road Flood Recurrence */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Droplets className="w-4 h-4 text-rose-600" />
                Q04 Commute Road Flooded
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Daily commute impact split
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {commuteTotal} total
            </span>
          </div>

          {commuteTotal > 0 ? (
            <div className="space-y-4">
              <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100">
                {stats.byCommuteExperience.map((item) => {
                  const pct = (item.count / commuteTotal) * 100;
                  return (
                    <div
                      key={item.label}
                      className={`${commuteColors[item.label] ?? 'bg-slate-400'} h-full transition-all`}
                      style={{ width: `${pct}%` }}
                      title={`${item.label}: ${item.count} (${Math.round(pct)}%)`}
                    />
                  );
                })}
              </div>

              <div className="space-y-2">
                {stats.byCommuteExperience.map((item) => {
                  const pct = Math.round((item.count / commuteTotal) * 100);
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${commuteColors[item.label] ?? 'bg-slate-400'}`}
                        />
                        {item.label}
                      </span>
                      <span className="text-slate-600 tabular-nums">
                        {item.count}{' '}
                        <span className="text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-4">No reports yet.</p>
          )}
        </div>

        <BreakdownCard
          title="Q01 Respondent Age Groups"
          subtitle="Demographics across submissions"
          icon={<Users className="w-4 h-4 text-indigo-600" />}
          items={stats.byAgeGroup}
          barColorClass="bg-indigo-500"
        />

        <BreakdownCard
          title="Q05 & Q10 Road Flood Recurrence"
          subtitle="How often pinned roads flood"
          icon={<Repeat className="w-4 h-4 text-amber-600" />}
          items={stats.byRoadFloodFrequency}
          barColorClass="bg-amber-500"
        />
      </div>

      {/* Row 3: Severity, Duration, Time Seen, Area Flood Frequency */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <BreakdownCard
          title="Q08 Water Depth"
          subtitle="Click a bar to filter table"
          icon={<Droplets className="w-4 h-4 text-sky-600" />}
          items={stats.byFloodDepth}
          barColorClass="bg-sky-600"
          onItemClick={onFilterByDepth}
        />

        <BreakdownCard
          title="Q09 Water Duration"
          subtitle="Time for water to recede"
          icon={<Clock className="w-4 h-4 text-teal-600" />}
          items={stats.byFloodDuration}
          barColorClass="bg-teal-600"
        />

        <BreakdownCard
          title="Q07 Time Seen"
          subtitle="Time of day flooding occurred"
          icon={<Clock className="w-4 h-4 text-orange-500" />}
          items={stats.byFloodTimePeriod}
          barColorClass="bg-orange-500"
        />

        <BreakdownCard
          title="Q03 Area Flood Frequency"
          subtitle="Click a bar to filter table"
          icon={<BarChart3 className="w-4 h-4 text-rose-500" />}
          items={stats.byAreaFloodFrequency}
          barColorClass="bg-rose-500"
          onItemClick={onFilterByFrequency}
        />
      </div>

      {/* App Interest Survey */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BreakdownCard
          title="Flood Report App Interest"
          subtitle="Would respondents use a live flood-tracking app?"
          icon={<MessageSquare className="w-4 h-4 text-emerald-600" />}
          items={stats.byAppInterest}
          barColorClass="bg-emerald-600"
        />

        {/* Top Hotspot Districts */}
        {stats.byDistrict.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Top Reported Districts / Khans
              </h3>
              <span className="text-[11px] text-slate-500">
                Click a district&apos;s province badge to filter
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {stats.byDistrict.map((row) => (
                <button
                  key={`${row.province}-${row.district}`}
                  type="button"
                  onClick={() => onFilterByProvince(row.province)}
                  className="text-left rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-100/80 px-3.5 py-2.5 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {row.district}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {row.province}
                    </div>
                  </div>
                  <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-xs font-bold text-brand-700 shrink-0 tabular-nums">
                    {row.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
