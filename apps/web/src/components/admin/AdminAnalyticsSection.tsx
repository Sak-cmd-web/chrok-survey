'use client';

import React, { useMemo, useState } from 'react';
import type {
  AdminStatsDto,
  DistrictCommuteBreakdownItem,
  StatBreakdownItem,
} from '@plov-chrok/shared';
import {
  BarChart3,
  Calendar,
  Clock,
  Droplets,
  MapPin,
  MessageSquare,
  PieChart as PieChartIcon,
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

const ALL_DISTRICTS_KEY = '__ALL__';

interface CommuteSliceConfig {
  label: 'Yes' | 'No' | 'Not sure';
  subtitle: string;
  count: number;
  fill: string;
  dotClass: string;
  badgeClass: string;
}

function CommuteByDistrictPieCard({
  overallBreakdown,
  commuteByDistrict,
}: {
  overallBreakdown: StatBreakdownItem[];
  commuteByDistrict: DistrictCommuteBreakdownItem[];
}) {
  const [selectedDistrictKey, setSelectedDistrictKey] =
    useState<string>(ALL_DISTRICTS_KEY);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const selectedDistrict = useMemo(() => {
    if (selectedDistrictKey === ALL_DISTRICTS_KEY) return null;
    return (
      commuteByDistrict.find(
        (item) => `${item.province}::${item.district}` === selectedDistrictKey,
      ) ?? null
    );
  }, [commuteByDistrict, selectedDistrictKey]);

  const counts = useMemo(() => {
    if (selectedDistrict) {
      return {
        yes: selectedDistrict.yesCount,
        no: selectedDistrict.noCount,
        notSure: selectedDistrict.notSureCount,
      };
    }

    const getCount = (label: string) =>
      overallBreakdown.find((item) => item.label === label)?.count ?? 0;

    return {
      yes: getCount('Yes'),
      no: getCount('No'),
      notSure: getCount('Not sure'),
    };
  }, [overallBreakdown, selectedDistrict]);

  const total = counts.yes + counts.no + counts.notSure;
  const overallTotal = overallBreakdown.reduce((sum, item) => sum + item.count, 0);

  const slices: CommuteSliceConfig[] = [
    {
      label: 'Yes',
      subtitle: 'Commute road flooded',
      count: counts.yes,
      fill: '#f43f5e',
      dotClass: 'bg-rose-500',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    {
      label: 'No',
      subtitle: 'Never flooded',
      count: counts.no,
      fill: '#10b981',
      dotClass: 'bg-emerald-500',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      label: 'Not sure',
      subtitle: 'Unsure / unknown',
      count: counts.notSure,
      fill: '#f59e0b',
      dotClass: 'bg-amber-500',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    },
  ];

  const nonZeroSlices = slices.filter((slice) => slice.count > 0);
  const cx = 100;
  const cy = 100;
  const radius = 82;

  const piePaths = useMemo(() => {
    if (total === 0 || nonZeroSlices.length <= 1) return [];
    let currentAngle = -Math.PI / 2;
    return nonZeroSlices.map((slice) => {
      const fraction = slice.count / total;
      const sweepAngle = fraction * Math.PI * 2;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sweepAngle;
      const midAngle = startAngle + sweepAngle / 2;
      currentAngle = endAngle;

      const x1 = cx + radius * Math.cos(startAngle);
      const y1 = cy + radius * Math.sin(startAngle);
      const x2 = cx + radius * Math.cos(endAngle);
      const y2 = cy + radius * Math.sin(endAngle);
      const largeArc = sweepAngle > Math.PI ? 1 : 0;

      const d = [
        `M ${cx} ${cy}`,
        `L ${x1.toFixed(3)} ${y1.toFixed(3)}`,
        `A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(3)} ${y2.toFixed(3)}`,
        'Z',
      ].join(' ');

      const labelRadius = radius * 0.6;
      return {
        ...slice,
        d,
        pct: Math.round(fraction * 100),
        showLabel: fraction >= 0.08,
        labelX: cx + labelRadius * Math.cos(midAngle),
        labelY: cy + labelRadius * Math.sin(midAngle),
      };
    });
  }, [nonZeroSlices, total]);

  const scopeLabel = selectedDistrict
    ? selectedDistrict.province !== 'Phnom Penh'
      ? `${selectedDistrict.district} (${selectedDistrict.province})`
      : selectedDistrict.district
    : 'All Districts';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 md:col-span-2 lg:col-span-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-rose-600" />
            Q04 Commute Road Flooded — Yes vs No vs Not Sure
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Showing <span className="font-semibold text-slate-700">{scopeLabel}</span> ({total}{' '}
            {total === 1 ? 'report' : 'reports'})
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="admin-commute-district-select"
            className="text-[11px] font-semibold text-slate-500 whitespace-nowrap"
          >
            District:
          </label>
          <select
            id="admin-commute-district-select"
            aria-label="Filter Q04 commute pie chart by district"
            value={selectedDistrictKey}
            onChange={(e) => setSelectedDistrictKey(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200 max-w-[230px]"
          >
            <option value={ALL_DISTRICTS_KEY}>
              All Districts ({overallTotal})
            </option>
            {commuteByDistrict.map((row) => {
              const key = `${row.province}::${row.district}`;
              const labelSuffix =
                row.province !== 'Phnom Penh' ? ` · ${row.province}` : '';
              return (
                <option key={key} value={key}>
                  {row.district}
                  {labelSuffix} ({row.totalCount})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {total > 0 ? (
        <div className="flex flex-col sm:flex-row items-center gap-6 pt-1">
          <div className="shrink-0 flex flex-col items-center">
            <svg
              viewBox="0 0 200 200"
              role="img"
              aria-label={`Pie chart for ${scopeLabel}: Yes ${counts.yes}, No ${counts.no}, Not sure ${counts.notSure}`}
              className="w-44 h-44 drop-shadow-sm"
            >
              {nonZeroSlices.length === 1 ? (
                <g
                  onMouseEnter={() => setHoveredLabel(nonZeroSlices[0].label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill={nonZeroSlices[0].fill}
                    stroke="#ffffff"
                    strokeWidth={2.5}
                  >
                    <title>
                      {nonZeroSlices[0].label}: {nonZeroSlices[0].count} (100%)
                    </title>
                  </circle>
                  <text
                    x={cx}
                    y={cy - 4}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="fill-white text-lg font-extrabold pointer-events-none"
                  >
                    100%
                  </text>
                  <text
                    x={cx}
                    y={cy + 16}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="fill-white/90 text-[11px] font-semibold pointer-events-none"
                  >
                    {nonZeroSlices[0].label}
                  </text>
                </g>
              ) : (
                piePaths.map((slice) => {
                  const dimmed =
                    hoveredLabel !== null && hoveredLabel !== slice.label;
                  return (
                    <g
                      key={slice.label}
                      onMouseEnter={() => setHoveredLabel(slice.label)}
                      onMouseLeave={() => setHoveredLabel(null)}
                      className="cursor-pointer transition-opacity duration-150"
                      style={{ opacity: dimmed ? 0.45 : 1 }}
                    >
                      <path
                        d={slice.d}
                        fill={slice.fill}
                        stroke="#ffffff"
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                      >
                        <title>
                          {slice.label}: {slice.count} ({slice.pct}%)
                        </title>
                      </path>
                      {slice.showLabel && (
                        <text
                          x={slice.labelX}
                          y={slice.labelY}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="fill-white text-xs font-bold pointer-events-none"
                        >
                          {slice.pct}%
                        </text>
                      )}
                    </g>
                  );
                })
              )}
            </svg>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {slices.map((slice) => {
              const pct = total > 0 ? Math.round((slice.count / total) * 100) : 0;
              const isHighlighted = hoveredLabel === slice.label;
              return (
                <div
                  key={slice.label}
                  onMouseEnter={() => setHoveredLabel(slice.label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                  className={`rounded-xl border px-3.5 py-2.5 transition-colors ${
                    isHighlighted
                      ? 'border-slate-300 bg-slate-50'
                      : 'border-slate-100 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 ${slice.dotClass}`}
                      />
                      <span className="font-bold text-slate-900">
                        {slice.label}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate hidden sm:inline">
                        · {slice.subtitle}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-bold text-slate-900">
                        {slice.count}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${slice.badgeClass}`}
                      >
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${slice.dotClass}`}
                      style={{ width: `${slice.count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6 py-4">
          <svg
            viewBox="0 0 200 200"
            role="img"
            aria-label={`No reports yet for ${scopeLabel}`}
            className="w-36 h-36 shrink-0"
          >
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="#f8fafc"
              stroke="#cbd5e1"
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-slate-400 text-xs font-semibold"
            >
              0 reports
            </text>
          </svg>
          <div className="text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">
              No submissions yet for {scopeLabel}.
            </p>
            <p>
              Once community members submit a report in this district, the Yes / No /
              Not sure pie chart will appear here automatically.
            </p>
          </div>
        </div>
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

      {/* Row 2: Commute Experience Pie Chart (By District), Age Group, Road Flood Recurrence */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
        <CommuteByDistrictPieCard
          overallBreakdown={stats.byCommuteExperience}
          commuteByDistrict={stats.commuteByDistrict ?? []}
        />

        <div className="lg:col-span-3 flex">
          <div className="w-full">
            <BreakdownCard
              title="Q01 Respondent Age Groups"
              subtitle="Demographics across submissions"
              icon={<Users className="w-4 h-4 text-indigo-600" />}
              items={stats.byAgeGroup}
              barColorClass="bg-indigo-500"
            />
          </div>
        </div>

        <div className="lg:col-span-3 flex">
          <div className="w-full">
            <BreakdownCard
              title="Q05 & Q10 Road Flood Recurrence"
              subtitle="How often pinned roads flood"
              icon={<Repeat className="w-4 h-4 text-amber-600" />}
              items={stats.byRoadFloodFrequency}
              barColorClass="bg-amber-500"
            />
          </div>
        </div>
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
