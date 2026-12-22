'use client';

import React, { useState } from 'react';
import {
  AGE_GROUP_OPTIONS,
  APP_INTEREST_OPTIONS,
  AREA_FLOOD_FREQUENCY_OPTIONS,
  FLOOD_DATE_TYPE_OPTIONS,
  FLOOD_DEPTH_OPTIONS,
  FLOOD_DURATION_OPTIONS,
  FLOOD_TIME_PERIOD_OPTIONS,
  ROAD_FLOODED_EXPERIENCE_OPTIONS,
  ROAD_FLOOD_FREQUENCY_OPTIONS,
  VERIFICATION_STATUS_OPTIONS,
  adminUpdateReportSchema,
  booleanToRoadFloodedExperience,
} from '@plov-chrok/shared';
import type {
  AgeGroup,
  AppInterest,
  AreaFloodFrequency,
  FloodDateType,
  FloodDepth,
  FloodDuration,
  FloodReportDto,
  FloodTimePeriod,
  RoadFloodedExperience,
  RoadFloodFrequency,
  VerificationStatus,
} from '@plov-chrok/shared';
import { Loader2, X } from 'lucide-react';
import { ApiRequestError, updateAdminReport } from '@/lib/api-client';

interface ReportEditModalProps {
  report: FloodReportDto;
  onClose: () => void;
  onSaved: (updated: FloodReportDto) => void;
}

export function ReportEditModal({
  report,
  onClose,
  onSaved,
}: ReportEditModalProps) {
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>(report.verificationStatus);
  const [ageGroup, setAgeGroup] = useState<AgeGroup | ''>(
    report.ageGroup ?? '',
  );
  const [areaFloodFrequency, setAreaFloodFrequency] =
    useState<AreaFloodFrequency>(report.areaFloodFrequency);
  const [roadFloodedExperience, setRoadFloodedExperience] =
    useState<RoadFloodedExperience>(
      booleanToRoadFloodedExperience(report.roadFloodedBefore),
    );
  const [floodDateType, setFloodDateType] = useState<FloodDateType | ''>(
    report.floodDateType ?? '',
  );
  const [floodDate, setFloodDate] = useState(report.floodDate ?? '');
  const [floodMonthsText, setFloodMonthsText] = useState(
    (report.floodMonths && report.floodMonths.length > 0
      ? report.floodMonths
      : report.floodDate
        ? [report.floodDate.slice(0, 7)]
        : []
    ).join(', '),
  );
  const [floodTimePeriod, setFloodTimePeriod] = useState<FloodTimePeriod | ''>(
    report.floodTimePeriod ?? '',
  );
  const [floodDepth, setFloodDepth] = useState<FloodDepth | ''>(
    report.floodDepth ?? '',
  );
  const [floodDuration, setFloodDuration] = useState<FloodDuration | ''>(
    report.floodDuration ?? '',
  );
  const [floodLat, setFloodLat] = useState(
    report.floodLocation ? String(report.floodLocation.latitude) : '',
  );
  const [floodLng, setFloodLng] = useState(
    report.floodLocation ? String(report.floodLocation.longitude) : '',
  );
  const [floodRoadName, setFloodRoadName] = useState(
    report.floodLocation?.roadName ?? '',
  );
  const [floodLocationDescription, setFloodLocationDescription] = useState(
    report.floodLocation?.locationDescription ?? '',
  );
  const [floodRoadFrequency, setFloodRoadFrequency] = useState<
    RoadFloodFrequency | ''
  >(report.floodLocation?.floodFrequency ?? '');
  const [dryLat, setDryLat] = useState(
    report.dryRoadLocation ? String(report.dryRoadLocation.latitude) : '',
  );
  const [dryLng, setDryLng] = useState(
    report.dryRoadLocation ? String(report.dryRoadLocation.longitude) : '',
  );
  const [dryRoadName, setDryRoadName] = useState(
    report.dryRoadLocation?.roadName ?? '',
  );
  const [appInterest, setAppInterest] = useState<AppInterest | ''>(
    report.appInterest ?? '',
  );
  const [appFeedback, setAppFeedback] = useState(report.appFeedback ?? '');
  const [adminNotes, setAdminNotes] = useState(report.adminNotes ?? '');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const hasFloodCoords = floodLat.trim() !== '' && floodLng.trim() !== '';
    const hasDryCoords = dryLat.trim() !== '' && dryLng.trim() !== '';

    const parsedMonths =
      floodDateType === 'not_sure'
        ? []
        : floodMonthsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

    const payload = {
      verificationStatus,
      ageGroup: ageGroup || null,
      areaFloodFrequency,
      roadFloodedExperience,
      floodDateType: floodDateType || null,
      floodDate:
        floodDateType === 'exact' || floodDateType === 'estimated'
          ? floodDate || null
          : null,
      floodMonths: parsedMonths,
      floodTimePeriod: floodTimePeriod || null,
      floodDepth: floodDepth || null,
      floodDuration: floodDuration || null,
      adminNotes: adminNotes.trim() || null,
      floodLocation: hasFloodCoords
        ? {
            latitude: Number(floodLat),
            longitude: Number(floodLng),
            roadName: floodRoadName.trim() || undefined,
            locationDescription: floodLocationDescription.trim() || undefined,
            floodFrequency: floodRoadFrequency || undefined,
          }
        : null,
      dryRoadLocation: hasDryCoords
        ? {
            latitude: Number(dryLat),
            longitude: Number(dryLng),
            roadName: dryRoadName.trim() || undefined,
          }
        : null,
      appInterest: appInterest || null,
      appFeedback: appFeedback.trim() || null,
    };

    const parsed = adminUpdateReportSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid report fields');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateAdminReport(report.id, parsed.data);
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
      } else {
        setError('Could not save changes.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Review & Edit Report
            </h2>
            <p className="text-xs font-mono text-slate-500">{report.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="p-6 overflow-y-auto space-y-5 text-sm"
        >
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 space-y-1">
            <div>
              <strong>Area:</strong> {report.administrativeArea.commune},{' '}
              {report.administrativeArea.district},{' '}
              {report.administrativeArea.province}
            </div>
            <div>
              <strong>Submitted at:</strong>{' '}
              {new Date(report.submittedAt).toLocaleString()}
            </div>
            {report.otherFloodLocation && (
              <div>
                <strong>Other Flooded Road (Q10):</strong>{' '}
                {report.otherFloodLocation.roadName || 'Unnamed road'} (
                {report.otherFloodLocation.latitude.toFixed(5)},{' '}
                {report.otherFloodLocation.longitude.toFixed(5)})
                {report.otherFloodLocation.floodFrequency
                  ? ` — ${report.otherFloodLocation.floodFrequency}`
                  : ''}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Age Group
              </label>
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value as AgeGroup | '')}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">(None)</option>
                {AGE_GROUP_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Verification Status
              </label>
              <select
                value={verificationStatus}
                onChange={(e) =>
                  setVerificationStatus(e.target.value as VerificationStatus)
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {VERIFICATION_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Area Flood Frequency
              </label>
              <select
                value={areaFloodFrequency}
                onChange={(e) =>
                  setAreaFloodFrequency(e.target.value as AreaFloodFrequency)
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {AREA_FLOOD_FREQUENCY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Road Flooded Before
              </label>
              <select
                value={roadFloodedExperience}
                onChange={(e) =>
                  setRoadFloodedExperience(
                    e.target.value as RoadFloodedExperience,
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {ROAD_FLOODED_EXPERIENCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Flood Date Type
              </label>
              <select
                value={floodDateType}
                onChange={(e) =>
                  setFloodDateType(e.target.value as FloodDateType | '')
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">(None)</option>
                {FLOOD_DATE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Flood Date
              </label>
              <input
                type="date"
                value={floodDate}
                onChange={(e) => setFloodDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Flood Months (YYYY-MM, comma-separated)
              </label>
              <input
                type="text"
                value={floodMonthsText}
                onChange={(e) => setFloodMonthsText(e.target.value)}
                placeholder="2026-08, 2026-09"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Time Period
              </label>
              <select
                value={floodTimePeriod}
                onChange={(e) =>
                  setFloodTimePeriod(e.target.value as FloodTimePeriod | '')
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">(None)</option>
                {FLOOD_TIME_PERIOD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Flood Depth
              </label>
              <select
                value={floodDepth}
                onChange={(e) =>
                  setFloodDepth(e.target.value as FloodDepth | '')
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">(None)</option>
                {FLOOD_DEPTH_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Flood Duration
              </label>
              <select
                value={floodDuration}
                onChange={(e) =>
                  setFloodDuration(e.target.value as FloodDuration | '')
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">(None)</option>
                {FLOOD_DURATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h3 className="font-semibold text-slate-900">
              Flooded Road Coordinates
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Latitude
                </label>
                <input
                  type="text"
                  value={floodLat}
                  onChange={(e) => setFloodLat(e.target.value)}
                  placeholder="11.556400"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Longitude
                </label>
                <input
                  type="text"
                  value={floodLng}
                  onChange={(e) => setFloodLng(e.target.value)}
                  placeholder="104.928200"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Road Name
                </label>
                <input
                  type="text"
                  value={floodRoadName}
                  onChange={(e) => setFloodRoadName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Location Description
                </label>
                <input
                  type="text"
                  value={floodLocationDescription}
                  onChange={(e) => setFloodLocationDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-600 mb-1">
                  Road Flood Frequency
                </label>
                <select
                  value={floodRoadFrequency}
                  onChange={(e) =>
                    setFloodRoadFrequency(
                      e.target.value as RoadFloodFrequency | '',
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">(None)</option>
                  {ROAD_FLOOD_FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h3 className="font-semibold text-slate-900">
              Dry Alternative Road
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Latitude
                </label>
                <input
                  type="text"
                  value={dryLat}
                  onChange={(e) => setDryLat(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Longitude
                </label>
                <input
                  type="text"
                  value={dryLng}
                  onChange={(e) => setDryLng(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Dry Road Name
                </label>
                <input
                  type="text"
                  value={dryRoadName}
                  onChange={(e) => setDryRoadName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h3 className="font-semibold text-slate-900">
              Flood Report App Feedback
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Would use app?
                </label>
                <select
                  value={appInterest}
                  onChange={(e) =>
                    setAppInterest(e.target.value as AppInterest | '')
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">(None)</option>
                  {APP_INTEREST_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Comment
                </label>
                <input
                  type="text"
                  value={appFeedback}
                  onChange={(e) => setAppFeedback(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reviewer Notes (internal only)
            </label>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Optional verification or rejection note..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
