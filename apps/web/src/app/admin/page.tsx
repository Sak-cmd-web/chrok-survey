'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AREA_FLOOD_FREQUENCY_OPTIONS,
  FLOOD_DEPTH_OPTIONS,
  VERIFICATION_STATUS_OPTIONS,
  booleanToRoadFloodedExperience,
} from '@plov-chrok/shared';
import type {
  AdminStatsDto,
  AdminUserDto,
  FloodReportDto,
  PaginatedReportsResponse,
  VerificationStatus,
} from '@plov-chrok/shared';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Edit3,
  FileJson,
  LogOut,
  Map as MapIcon,
  Search,
  XCircle,
} from 'lucide-react';
import { PlovChrokLogo } from '@/components/PlovChrokLogo';
import { AdminAnalyticsSection } from '@/components/admin/AdminAnalyticsSection';
import { ReportEditModal } from '@/components/admin/ReportEditModal';
import {
  AdminReportFilters,
  ApiRequestError,
  buildAdminFilterQueryString,
  fetchAdminMapReports,
  fetchAdminReports,
  fetchAdminStats,
  fetchCurrentAdmin,
  fetchProvinces,
  logoutAdmin,
  updateAdminReport,
} from '@/lib/api-client';

const AdminReportsMap = dynamic(
  () => import('@/components/admin/AdminReportsMap'),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center text-sm text-slate-500">
        Loading admin flood map...
      </div>
    ),
  },
);

function StatusBadge({ status }: { status: VerificationStatus }) {
  if (status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        Verified
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
      Pending
    </span>
  );
}

function formatYearMonth(ym: string): string {
  const parsed = new Date(`${ym}-01T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return ym;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatFloodWhen(report: FloodReportDto): string {
  if (report.floodDateType === 'not_sure') {
    return 'Not sure';
  }
  if (report.floodMonths && report.floodMonths.length > 0) {
    return report.floodMonths.map(formatYearMonth).join(', ');
  }
  if (!report.floodDate) {
    return '—';
  }
  const parsed = new Date(`${report.floodDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return report.floodDate;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<AdminUserDto | null>(null);
  const [stats, setStats] = useState<AdminStatsDto | null>(null);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [reportsPage, setReportsPage] =
    useState<PaginatedReportsResponse | null>(null);
  const [mapReports, setMapReports] = useState<FloodReportDto[]>([]);
  const [showDryRoads, setShowDryRoads] = useState(true);
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [editingReport, setEditingReport] = useState<FloodReportDto | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<AdminReportFilters>({
    status: '',
    province: '',
    areaFloodFrequency: '',
    floodDepth: '',
    search: '',
    dateFrom: '',
    dateTo: '',
    page: 1,
    pageSize: 15,
  });

  const loadDashboardData = useCallback(async (activeFilters: AdminReportFilters) => {
    try {
      const [statsData, tableData, mapData] = await Promise.all([
        fetchAdminStats(),
        fetchAdminReports(activeFilters),
        fetchAdminMapReports({ ...activeFilters, page: undefined, pageSize: undefined }),
      ]);
      setStats(statsData);
      setReportsPage(tableData);
      setMapReports(mapData.items);
      setError(null);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace('/admin/login');
        return;
      }
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    fetchCurrentAdmin()
      .then((res) => {
        if (!active) return;
        setAdminUser(res.user);
        return Promise.all([fetchProvinces(), loadDashboardData(filters)]);
      })
      .then((results) => {
        if (active && results?.[0]) {
          setProvinces(results[0]);
        }
      })
      .catch(() => {
        if (active) router.replace('/admin/login');
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = (nextFilters: AdminReportFilters) => {
    setFilters(nextFilters);
    void loadDashboardData(nextFilters);
  };

  const handleQuickStatus = async (
    reportId: string,
    status: VerificationStatus,
  ) => {
    try {
      await updateAdminReport(reportId, { verificationStatus: status });
      await loadDashboardData(filters);
    } catch {
      setError('Could not update report status.');
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    router.replace('/admin/login');
  };

  const exportQueryString = buildAdminFilterQueryString({
    ...filters,
    page: undefined,
    pageSize: undefined,
  });
  const csvExportUrl = `/api/admin/reports/export/csv${exportQueryString ? `?${exportQueryString}` : ''}`;
  const geoJsonExportUrl = `/api/admin/reports/export/geojson${exportQueryString ? `?${exportQueryString}` : ''}`;

  if (loading && !adminUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading admin dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <PlovChrokLogo size={32} />
              <div>
                <span className="font-bold text-slate-900 text-base block leading-none">
                  Plov Chrok Admin
                </span>
                <span className="text-[11px] text-slate-500">
                  {adminUser?.email}
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={csvExportUrl}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-brand-800"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </a>
            <a
              href={geoJsonExportUrl}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileJson className="w-4 h-4" />
              GeoJSON
            </a>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 space-y-6">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => applyFilters({ ...filters, status: '', page: 1 })}
            className="text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-slate-300 transition-colors"
          >
            <p className="text-xs font-medium text-slate-500">Total Reports</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {stats?.total ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              +{stats?.submittedLast7Days ?? 0} in last 7 days
            </p>
          </button>
          <button
            type="button"
            onClick={() =>
              applyFilters({
                ...filters,
                status: filters.status === 'Pending' ? '' : 'Pending',
                page: 1,
              })
            }
            className="text-left rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm hover:border-amber-300 transition-colors"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-amber-800">
                Awaiting Review
              </p>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-amber-900 tabular-nums">
              {stats?.pending ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-amber-800/80">
              {stats?.total
                ? `${Math.round((stats.pending / stats.total) * 100)}% of total`
                : '0% of total'}
            </p>
          </button>
          <button
            type="button"
            onClick={() =>
              applyFilters({
                ...filters,
                status: filters.status === 'Verified' ? '' : 'Verified',
                page: 1,
              })
            }
            className="text-left rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-sm hover:border-emerald-300 transition-colors"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-emerald-800">
                Verified Reports
              </p>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-emerald-900 tabular-nums">
              {stats?.verified ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-emerald-800/80">
              {stats?.total
                ? `${Math.round((stats.verified / stats.total) * 100)}% verified`
                : '0% verified'}
            </p>
          </button>
          <button
            type="button"
            onClick={() =>
              applyFilters({
                ...filters,
                status: filters.status === 'Rejected' ? '' : 'Rejected',
                page: 1,
              })
            }
            className="text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-slate-300 transition-colors"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600">
                Rejected Reports
              </p>
              <XCircle className="w-4 h-4 text-slate-500" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {stats?.rejected ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {stats?.total
                ? `${Math.round((stats.rejected / stats.total) * 100)}% rejected`
                : '0% rejected'}
            </p>
          </button>
        </section>

        {/* Detailed Survey Statistics & Charts */}
        {stats && (
          <AdminAnalyticsSection
            stats={stats}
            onFilterByDepth={(depth) =>
              applyFilters({
                ...filters,
                floodDepth: filters.floodDepth === depth ? '' : depth,
                page: 1,
              })
            }
            onFilterByFrequency={(freq) =>
              applyFilters({
                ...filters,
                areaFloodFrequency:
                  filters.areaFloodFrequency === freq ? '' : freq,
                page: 1,
              })
            }
            onFilterByProvince={(province) =>
              applyFilters({
                ...filters,
                province: filters.province === province ? '' : province,
                page: 1,
              })
            }
          />
        )}

        {/* Search & Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Search & Filter Reports
            </h2>
            <button
              type="button"
              onClick={() =>
                applyFilters({
                  status: '',
                  province: '',
                  areaFloodFrequency: '',
                  floodDepth: '',
                  search: '',
                  dateFrom: '',
                  dateTo: '',
                  page: 1,
                  pageSize: 15,
                })
              }
              className="text-xs font-medium text-brand-700 hover:underline"
            >
              Reset filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <input
                type="text"
                value={filters.search ?? ''}
                onChange={(e) =>
                  applyFilters({ ...filters, search: e.target.value, page: 1 })
                }
                placeholder="Search road, commune, district, or ID..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            <select
              value={filters.status ?? ''}
              onChange={(e) =>
                applyFilters({ ...filters, status: e.target.value, page: 1 })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">All Statuses</option>
              {VERIFICATION_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={filters.province ?? ''}
              onChange={(e) =>
                applyFilters({ ...filters, province: e.target.value, page: 1 })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">All Provinces</option>
              {provinces.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={filters.areaFloodFrequency ?? ''}
              onChange={(e) =>
                applyFilters({
                  ...filters,
                  areaFloodFrequency: e.target.value,
                  page: 1,
                })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">All Frequencies</option>
              {AREA_FLOOD_FREQUENCY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              value={filters.floodDepth ?? ''}
              onChange={(e) =>
                applyFilters({
                  ...filters,
                  floodDepth: e.target.value,
                  page: 1,
                })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">All Depths</option>
              {FLOOD_DEPTH_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-600">
              <span>Submitted from:</span>
              <input
                type="date"
                value={filters.dateFrom ?? ''}
                onChange={(e) =>
                  applyFilters({ ...filters, dateFrom: e.target.value, page: 1 })
                }
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="flex items-center gap-2 text-slate-600">
              <span>to:</span>
              <input
                type="date"
                value={filters.dateTo ?? ''}
                onChange={(e) =>
                  applyFilters({ ...filters, dateTo: e.target.value, page: 1 })
                }
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </label>
          </div>
        </section>

        {/* Map & Top Provinces */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapIcon className="w-4 h-4 text-brand-700" />
                Flood & Dry Road Map ({mapReports.length} mapped reports)
              </h2>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDryRoads}
                  onChange={(e) => setShowDryRoads(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Show dry alternative roads
              </label>
            </div>

            <AdminReportsMap
              reports={mapReports}
              showDryRoads={showDryRoads}
              onSelectReport={(report) => setEditingReport(report)}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Reports by Province
            </h2>
            {stats && stats.byProvince.length > 0 ? (
              <ul className="space-y-3">
                {stats.byProvince.map((row) => {
                  const pct = stats.total
                    ? Math.round((row.count / stats.total) * 100)
                    : 0;
                  return (
                    <li key={row.province} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {row.province}
                        </span>
                        <span className="text-slate-500">
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-brand-600 rounded-full"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                No reports submitted yet.
              </p>
            )}
          </div>
        </section>

        {/* Recent Submissions Table */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Submitted Reports ({reportsPage?.total ?? 0})
            </h2>
            <span className="text-xs text-slate-500">
              Page {reportsPage?.page ?? 1} of {reportsPage?.totalPages ?? 1}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3 font-semibold">Q01–Q03 Respondent & Area</th>
                  <th className="px-4 py-3 font-semibold">Q04 & Q05 Flooded Road</th>
                  <th className="px-4 py-3 font-semibold">Q06 & Q07 When</th>
                  <th className="px-4 py-3 font-semibold">Q08 & Q09 Depth / Duration</th>
                  <th className="px-4 py-3 font-semibold">Q10 / Alt</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportsPage && reportsPage.items.length > 0 ? (
                  reportsPage.items.map((report) => {
                    const commuteExp = booleanToRoadFloodedExperience(
                      report.roadFloodedBefore,
                    );
                    const isExpanded = expandedReportId === report.id;
                    return (
                      <React.Fragment key={report.id}>
                        <tr className="hover:bg-slate-50/80 align-top">
                          <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                            <div>
                              {new Date(report.submittedAt).toLocaleDateString()}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {new Date(report.submittedAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {report.administrativeArea.commune}
                            </div>
                            <div className="text-xs text-slate-500">
                              {report.administrativeArea.district},{' '}
                              {report.administrativeArea.province}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Q01 Age: {report.ageGroup ?? '—'} · Q03:{' '}
                              {report.areaFloodFrequency}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-[11px] font-semibold text-slate-600 mb-0.5">
                              Q04: {commuteExp}
                            </div>
                            {report.floodLocation ? (
                              <div>
                                <div className="font-medium text-slate-800">
                                  {report.floodLocation.roadName || 'Unnamed road'}
                                </div>
                                {report.floodLocation.floodFrequency && (
                                  <div className="text-xs text-brand-700 font-medium">
                                    Floods: {report.floodLocation.floodFrequency}
                                  </div>
                                )}
                                {report.floodLocation.locationDescription && (
                                  <div className="text-xs text-slate-600">
                                    {report.floodLocation.locationDescription}
                                  </div>
                                )}
                                <div className="font-mono text-[11px] text-slate-500">
                                  {report.floodLocation.latitude.toFixed(5)},{' '}
                                  {report.floodLocation.longitude.toFixed(5)}
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">
                                No flood pin
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                            <div>{formatFloodWhen(report)}</div>
                            <div className="text-xs text-slate-500">
                              {report.floodTimePeriod ?? '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            <div>{report.floodDepth ?? '—'}</div>
                            <div className="text-xs text-slate-500">
                              {report.floodDuration ?? ''}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {report.otherFloodLocation ? (
                              <div>
                                <div className="font-medium text-violet-700">
                                  Other: {report.otherFloodLocation.roadName || 'Pinned road'}
                                </div>
                                {report.otherFloodLocation.floodFrequency && (
                                  <div className="text-[11px] text-violet-600">
                                    Floods: {report.otherFloodLocation.floodFrequency}
                                  </div>
                                )}
                                <div className="font-mono text-[11px] text-slate-500">
                                  {report.otherFloodLocation.latitude.toFixed(4)},{' '}
                                  {report.otherFloodLocation.longitude.toFixed(4)}
                                </div>
                              </div>
                            ) : report.dryRoadLocation ? (
                              <div>
                                <div className="font-medium text-emerald-700">
                                  Dry: {report.dryRoadLocation.roadName || 'Pinned road'}
                                </div>
                                <div className="font-mono text-[11px] text-slate-500">
                                  {report.dryRoadLocation.latitude.toFixed(4)},{' '}
                                  {report.dryRoadLocation.longitude.toFixed(4)}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={report.verificationStatus} />
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedReportId(
                                    isExpanded ? null : report.id,
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Answers
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {report.verificationStatus !== 'Verified' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleQuickStatus(report.id, 'Verified')
                                  }
                                  className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                                >
                                  Verify
                                </button>
                              )}
                              {report.verificationStatus !== 'Rejected' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleQuickStatus(report.id, 'Rejected')
                                  }
                                  className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                                >
                                  Reject
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setEditingReport(report)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-50/70">
                            <td colSpan={8} className="px-5 py-4">
                              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                  <span className="font-bold text-slate-900">
                                    Full Form Answers (Q01–Q11)
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-500">
                                    ID: {report.id}
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q01 Age Group
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {report.ageGroup ?? '—'}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q02 Residential Area
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {report.administrativeArea.commune},{' '}
                                      {report.administrativeArea.district},{' '}
                                      {report.administrativeArea.province}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q03 Area Often Floods
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {report.areaFloodFrequency}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q04 Commute Road Flooded Before
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {commuteExp}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q05 Pinned Flooded Road
                                    </div>
                                    <div className="text-slate-900 mt-0.5">
                                      {report.floodLocation ? (
                                        <>
                                          <div className="font-semibold">
                                            {report.floodLocation.roadName || 'Unnamed road'}
                                          </div>
                                          {report.floodLocation.floodFrequency && (
                                            <div className="text-brand-700 font-medium">
                                              Floods: {report.floodLocation.floodFrequency}
                                            </div>
                                          )}
                                          {report.floodLocation.locationDescription && (
                                            <div className="text-slate-600">
                                              {report.floodLocation.locationDescription}
                                            </div>
                                          )}
                                          <div className="font-mono text-[11px] text-slate-500">
                                            {report.floodLocation.latitude.toFixed(6)},{' '}
                                            {report.floodLocation.longitude.toFixed(6)}
                                          </div>
                                        </>
                                      ) : (
                                        'Skipped / None'
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q06 Flood Month
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {formatFloodWhen(report)}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q07 Time Seen
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {report.floodTimePeriod ?? '—'}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q08 Water Depth
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {report.floodDepth ?? '—'}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q09 Flood Duration
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {report.floodDuration ?? '—'}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Q10 Other Flooded Road
                                    </div>
                                    <div className="text-slate-900 mt-0.5">
                                      {report.otherFloodLocation ? (
                                        <>
                                          <div className="font-semibold">
                                            {report.otherFloodLocation.roadName || 'Unnamed road'}
                                          </div>
                                          {report.otherFloodLocation.floodFrequency && (
                                            <div className="text-violet-700 font-medium">
                                              Floods: {report.otherFloodLocation.floodFrequency}
                                            </div>
                                          )}
                                          <div className="font-mono text-[11px] text-slate-500">
                                            {report.otherFloodLocation.latitude.toFixed(6)},{' '}
                                            {report.otherFloodLocation.longitude.toFixed(6)}
                                          </div>
                                        </>
                                      ) : report.dryRoadLocation ? (
                                        <>
                                          <div className="font-semibold text-emerald-700">
                                            Dry road: {report.dryRoadLocation.roadName || 'Unnamed road'}
                                          </div>
                                          <div className="font-mono text-[11px] text-slate-500">
                                            {report.dryRoadLocation.latitude.toFixed(6)},{' '}
                                            {report.dryRoadLocation.longitude.toFixed(6)}
                                          </div>
                                        </>
                                      ) : (
                                        'Skipped / None'
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500 font-medium">
                                      Flood App Interest
                                    </div>
                                    <div className="text-slate-900 font-semibold mt-0.5">
                                      {report.appInterest ?? '—'}
                                    </div>
                                    {report.appFeedback && (
                                      <div className="text-slate-600 mt-0.5">
                                        {report.appFeedback}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                {report.adminNotes && (
                                  <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-slate-700">
                                    <strong>Admin Notes:</strong> {report.adminNotes}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No flood reports match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {reportsPage && reportsPage.totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={reportsPage.page <= 1}
                onClick={() =>
                  applyFilters({ ...filters, page: reportsPage.page - 1 })
                }
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-slate-600">
                Page {reportsPage.page} of {reportsPage.totalPages}
              </span>
              <button
                type="button"
                disabled={reportsPage.page >= reportsPage.totalPages}
                onClick={() =>
                  applyFilters({ ...filters, page: reportsPage.page + 1 })
                }
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </main>

      {editingReport && (
        <ReportEditModal
          report={editingReport}
          onClose={() => setEditingReport(null)}
          onSaved={() => {
            setEditingReport(null);
            void loadDashboardData(filters);
          }}
        />
      )}
    </div>
  );
}
