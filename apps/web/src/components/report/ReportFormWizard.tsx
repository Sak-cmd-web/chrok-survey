'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AGE_GROUP_OPTIONS,
  APP_INTEREST_OPTIONS,
  AREA_FLOOD_FREQUENCY_OPTIONS,
  FLOOD_DEPTH_OPTIONS,
  FLOOD_DURATION_OPTIONS,
  FLOOD_TIME_PERIOD_OPTIONS,
  MAX_APP_FEEDBACK_LENGTH,
  MAX_LOCATION_DESCRIPTION_LENGTH,
  MAX_ROAD_NAME_LENGTH,
  ROAD_FLOODED_EXPERIENCE_OPTIONS,
  ROAD_FLOOD_FREQUENCY_OPTIONS,
  publicFloodReportSchema,
} from '@plov-chrok/shared';
import type {
  AgeGroup,
  AppInterest,
  AreaFloodFrequency,
  FloodDateType,
  FloodDepth,
  FloodDuration,
  FloodTimePeriod,
  PublicFloodReportInput,
  RoadFloodedExperience,
  RoadFloodFrequency,
} from '@plov-chrok/shared';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Droplets,
  HelpCircle,
  Loader2,
  MapPin,
  MessageSquare,
  Moon,
  PlusCircle,
  Sun,
  Sunrise,
  Sunset,
  Users,
} from 'lucide-react';
import {
  ApiRequestError,
  fetchCommunes,
  fetchDistricts,
  submitPublicFloodReport,
} from '@/lib/api-client';

const LOCKED_PROVINCE = 'Phnom Penh';
import { TRANSLATIONS, type Locale } from '@/lib/i18n';
import type { SelectedMapLocation } from '@/components/map/RoadLocationPicker';

const RoadLocationPicker = dynamic(
  () => import('@/components/map/RoadLocationPicker'),
  {
    ssr: false,
    loading: () => (
      <div className="h-80 w-full rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center text-sm text-slate-500">
        Loading interactive map of Cambodia...
      </div>
    ),
  },
);

const FREQUENCY_DOT_STYLES: Record<AreaFloodFrequency, string> = {
  Often: 'bg-rose-500',
  Sometimes: 'bg-amber-500',
  Rarely: 'bg-sky-500',
  Never: 'bg-emerald-500',
  'Not sure': 'bg-slate-400',
};

const DEPTH_FILL_PERCENT: Record<FloodDepth, number> = {
  'Ankle level': 16,
  'Motorcycle wheel hub level': 32,
  'Motorcycle exhaust level': 48,
  'Knee level': 64,
  'Motorcycle seat level': 82,
  'Higher than motorcycle seat': 100,
  'Not sure': 0,
};

function TimePeriodIcon({ period }: { period: FloodTimePeriod }) {
  if (period === 'Morning') return <Sunrise className="w-4 h-4 text-amber-500" />;
  if (period === 'Afternoon') return <Sun className="w-4 h-4 text-orange-500" />;
  if (period === 'Evening') return <Sunset className="w-4 h-4 text-rose-500" />;
  if (period === 'Night') return <Moon className="w-4 h-4 text-indigo-500" />;
  return <HelpCircle className="w-4 h-4 text-slate-400" />;
}

function RoadFloodFrequencyPicker({
  label,
  value,
  onChange,
  optionLabels,
}: {
  label: string;
  value: RoadFloodFrequency | '';
  onChange: (next: RoadFloodFrequency | '') => void;
  optionLabels: Record<RoadFloodFrequency, string>;
}) {
  return (
    <div className="space-y-2 pt-1">
      <div className="text-xs font-semibold text-slate-700">{label}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {ROAD_FLOOD_FREQUENCY_OPTIONS.map((option) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? '' : option)}
              className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-all flex items-center justify-between ${
                selected
                  ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{optionLabels[option]}</span>
              {selected && (
                <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuestionHeader({
  number,
  category,
  title,
  subtitle,
  required = true,
  optionalLabel = '(Optional)',
  completed = false,
  accent = 'brand',
}: {
  number: string;
  category: string;
  title: string;
  subtitle?: string;
  required?: boolean;
  optionalLabel?: string;
  completed?: boolean;
  accent?: 'brand' | 'sky' | 'emerald';
}) {
  const badgeColor = completed
    ? 'bg-emerald-600 text-white'
    : accent === 'emerald'
      ? 'bg-emerald-100 text-emerald-800'
      : accent === 'sky'
        ? 'bg-sky-100 text-sky-800'
        : 'bg-brand-100 text-brand-800';

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center justify-center rounded-lg px-2 py-0.5 font-mono text-xs font-bold transition-colors ${badgeColor}`}
          >
            Q{number}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {category}
          </span>
        </div>
        <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
          {title}{' '}
          {required ? (
            <span className="text-rose-600">*</span>
          ) : (
            <span className="text-xs font-medium text-slate-400">
              {optionalLabel}
            </span>
          )}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500">{subtitle}</p>
        )}
      </div>
      {completed && (
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-1" />
      )}
    </div>
  );
}

interface ReportFormWizardProps {
  locale?: Locale;
}

export function ReportFormWizard({ locale = 'en' }: ReportFormWizardProps) {
  const t = TRANSLATIONS[locale];

  // Question 2: Administrative area (locked to Phnom Penh, districts/communes loaded from PostgreSQL)
  const [districts, setDistricts] = useState<string[]>([]);
  const [communes, setCommunes] = useState<
    Array<{ id: string; commune: string }>
  >([]);
  const [loadingAreas, setLoadingAreas] = useState(true);
  const [areaError, setAreaError] = useState<string | null>(null);

  const [selectedProvince, setSelectedProvince] = useState(LOCKED_PROVINCE);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [administrativeAreaId, setAdministrativeAreaId] = useState('');

  // Question 1: Age Demographic
  const [ageGroup, setAgeGroup] = useState<AgeGroup | ''>('');

  // Question 3: Area Flood Frequency
  const [areaFloodFrequency, setAreaFloodFrequency] = useState<
    AreaFloodFrequency | ''
  >('');

  // Question 4 – Question 9
  const [roadFloodedExperience, setRoadFloodedExperience] = useState<
    RoadFloodedExperience | ''
  >('');
  const [observedFloodChoice, setObservedFloodChoice] = useState<
    'provide' | 'skip' | null
  >(null);
  const [floodPin, setFloodPin] = useState<SelectedMapLocation | null>(null);
  const [floodRoadFrequency, setFloodRoadFrequency] = useState<
    RoadFloodFrequency | ''
  >('');
  const [floodRoadName, setFloodRoadName] = useState('');
  const [floodLocationDescription, setFloodLocationDescription] = useState('');
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const availableFloodYears = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const [floodYear, setFloodYear] = useState<number>(currentYear);
  const [selectedFloodMonths, setSelectedFloodMonths] = useState<string[]>([]);
  const [floodDateType, setFloodDateType] = useState<FloodDateType | ''>('');
  const [floodTimePeriod, setFloodTimePeriod] = useState<
    FloodTimePeriod | ''
  >('');
  const [floodDepth, setFloodDepth] = useState<FloodDepth | ''>('');
  const [floodDuration, setFloodDuration] = useState<FloodDuration | ''>('');

  // Question 10 (Pathway 1 optional another flooded road)
  const [otherFloodChoice, setOtherFloodChoice] = useState<
    'provide' | 'skip' | null
  >(null);
  const [otherFloodPin, setOtherFloodPin] =
    useState<SelectedMapLocation | null>(null);
  const [otherFloodFrequency, setOtherFloodFrequency] = useState<
    RoadFloodFrequency | ''
  >('');
  const [otherFloodRoadName, setOtherFloodRoadName] = useState('');

  // Final Question: App Feedback
  const [appInterest, setAppInterest] = useState<AppInterest | ''>('');
  const [appFeedback, setAppFeedback] = useState('');

  // Honeypot anti-bot field (hidden from real users)
  const [website, setWebsite] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<{
    id: string;
    submittedAt: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingAreas(true);
    fetchDistricts(LOCKED_PROVINCE)
      .then((list) => {
        if (active) {
          setSelectedProvince(LOCKED_PROVINCE);
          setDistricts(list);
          setAreaError(null);
        }
      })
      .catch(() => {
        if (active) {
          setAreaError(t.areaLoadError);
        }
      })
      .finally(() => {
        if (active) setLoadingAreas(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDistrictChange = async (district: string) => {
    setSelectedDistrict(district);
    setAdministrativeAreaId('');
    setCommunes([]);
    if (!selectedProvince || !district) return;

    try {
      const list = await fetchCommunes(selectedProvince, district);
      setCommunes(list);
    } catch {
      setAreaError(t.communeLoadError);
    }
  };

  const handleResetForm = () => {
    setAgeGroup('');
    setSelectedProvince(LOCKED_PROVINCE);
    setSelectedDistrict('');
    setAdministrativeAreaId('');
    setCommunes([]);
    setAreaFloodFrequency('');
    setRoadFloodedExperience('');
    setObservedFloodChoice(null);
    setFloodPin(null);
    setFloodRoadFrequency('');
    setFloodRoadName('');
    setFloodLocationDescription('');
    setFloodYear(currentYear);
    setSelectedFloodMonths([]);
    setFloodDateType('');
    setFloodTimePeriod('');
    setFloodDepth('');
    setFloodDuration('');
    setOtherFloodChoice(null);
    setOtherFloodPin(null);
    setOtherFloodFrequency('');
    setOtherFloodRoadName('');
    setAppInterest('');
    setAppFeedback('');
    setWebsite('');
    setValidationError(null);
    setSubmittedReport(null);
  };

  const qAgeDone = Boolean(ageGroup);
  const q1Done = Boolean(
    selectedProvince && selectedDistrict && administrativeAreaId,
  );
  const q2Done = Boolean(areaFloodFrequency);
  const q3Done = Boolean(roadFloodedExperience);

  const isPathwayYes = roadFloodedExperience === 'Yes';
  const isPathwayObserved =
    roadFloodedExperience === 'No' || roadFloodedExperience === 'Not sure';
  const showWhenQuestions =
    isPathwayYes || (isPathwayObserved && observedFloodChoice === 'provide');

  const q4Done = isPathwayYes
    ? Boolean(floodPin?.confirmed && floodRoadFrequency)
    : isPathwayObserved
      ? observedFloodChoice === 'provide' &&
        Boolean(floodPin?.confirmed && floodRoadFrequency)
      : false;
  const q4IncompletePin =
    isPathwayObserved &&
    observedFloodChoice === 'provide' &&
    !(floodPin?.confirmed && floodRoadFrequency);

  const q5Done = Boolean(
    floodDateType === 'not_sure' || selectedFloodMonths.length > 0,
  );
  const q6Done = Boolean(floodTimePeriod);
  const q7Done = Boolean(floodDepth);
  const q8Done = Boolean(floodDuration);
  const q9Done = Boolean(
    otherFloodChoice === 'skip' ||
      (otherFloodChoice === 'provide' &&
        Boolean(otherFloodPin?.confirmed && otherFloodFrequency)),
  );
  const q9IncompletePin =
    isPathwayYes &&
    otherFloodChoice === 'provide' &&
    !(otherFloodPin?.confirmed && otherFloodFrequency);
  const qAppDone = Boolean(appInterest);

  const totalQuestions = isPathwayYes
    ? 10
    : isPathwayObserved && observedFloodChoice === 'provide'
      ? 8
      : isPathwayObserved
        ? 5
        : 4;
  const completedQuestions = isPathwayYes
    ? [
        qAgeDone,
        q1Done,
        q2Done,
        q3Done,
        q4Done,
        q5Done,
        q6Done,
        q7Done,
        q8Done,
        qAppDone,
      ].filter(Boolean).length
    : isPathwayObserved && observedFloodChoice === 'provide'
      ? [
          qAgeDone,
          q1Done,
          q2Done,
          q3Done,
          q4Done,
          q5Done,
          q6Done,
          qAppDone,
        ].filter(Boolean).length
      : isPathwayObserved
        ? [qAgeDone, q1Done, q2Done, q3Done, qAppDone].filter(Boolean).length
        : [qAgeDone, q1Done, q2Done, q3Done].filter(Boolean).length;

  const allQuestionsFilled =
    q3Done &&
    completedQuestions === totalQuestions &&
    !q4IncompletePin &&
    !q9IncompletePin;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!qAgeDone) {
      setValidationError(t.validation.qAge);
      return;
    }

    if (!q1Done) {
      setValidationError(t.validation.q1);
      return;
    }

    if (!q2Done) {
      setValidationError(t.validation.q2);
      return;
    }

    if (!q3Done) {
      setValidationError(t.validation.q3);
      return;
    }

    if (isPathwayYes) {
      if (!floodPin) {
        setValidationError(t.validation.q4Pin);
        return;
      }
      if (!floodPin.confirmed) {
        setValidationError(t.validation.q4Confirm);
        return;
      }
      if (!floodRoadFrequency) {
        setValidationError(t.validation.q4RoadFrequency);
        return;
      }
    }

    if (isPathwayObserved && observedFloodChoice === 'provide') {
      if (!floodPin) {
        setValidationError(t.validation.q4Pin);
        return;
      }
      if (!floodPin.confirmed) {
        setValidationError(t.validation.q4Confirm);
        return;
      }
      if (!floodRoadFrequency) {
        setValidationError(t.validation.q4RoadFrequency);
        return;
      }
    }

    if (showWhenQuestions) {
      if (!floodDateType && selectedFloodMonths.length === 0) {
        setValidationError(t.validation.q5Type);
        return;
      }
      if (floodDateType !== 'not_sure' && selectedFloodMonths.length === 0) {
        setValidationError(t.validation.q5Date);
        return;
      }
      if (!floodTimePeriod) {
        setValidationError(t.validation.q6);
        return;
      }
    }

    if (isPathwayYes) {
      if (!floodDepth) {
        setValidationError(t.validation.q7);
        return;
      }
      if (!floodDuration) {
        setValidationError(t.validation.q8);
        return;
      }
    }

    if (isPathwayYes && otherFloodChoice === 'provide') {
      if (!otherFloodPin || !otherFloodPin.confirmed) {
        setValidationError(t.validation.q9Confirm);
        return;
      }
      if (!otherFloodFrequency) {
        setValidationError(t.validation.q9RoadFrequency);
        return;
      }
    }

    if (!qAppDone) {
      setValidationError(t.validation.qApp);
      return;
    }

    const includeFloodPin =
      (isPathwayYes && floodPin) ||
      (isPathwayObserved && observedFloodChoice === 'provide' && floodPin);

    const sortedFloodMonths = [...selectedFloodMonths].sort();
    const effectiveFloodDate =
      floodDateType !== 'not_sure' && sortedFloodMonths.length > 0
        ? `${sortedFloodMonths[sortedFloodMonths.length - 1]}-01`
        : undefined;

    const payload: PublicFloodReportInput = {
      ageGroup: ageGroup as AgeGroup,
      administrativeAreaId,
      areaFloodFrequency: areaFloodFrequency as AreaFloodFrequency,
      roadFloodedExperience: roadFloodedExperience as RoadFloodedExperience,
      ...(includeFloodPin && floodPin
        ? {
            floodLocation: {
              latitude: floodPin.latitude,
              longitude: floodPin.longitude,
              roadName: floodRoadName.trim() || undefined,
              locationDescription: floodLocationDescription.trim() || undefined,
              floodFrequency: floodRoadFrequency as RoadFloodFrequency,
            },
          }
        : {}),
      ...(showWhenQuestions
        ? {
            floodDateType: (floodDateType || 'estimated') as FloodDateType,
            floodDate: effectiveFloodDate,
            floodMonths:
              floodDateType === 'not_sure' ? [] : sortedFloodMonths,
            floodTimePeriod: floodTimePeriod as FloodTimePeriod,
          }
        : {}),
      ...(isPathwayYes
        ? {
            floodDepth: floodDepth as FloodDepth,
            floodDuration: floodDuration as FloodDuration,
          }
        : {}),
      ...(isPathwayYes && otherFloodChoice === 'provide' && otherFloodPin
        ? {
            otherFloodLocation: {
              latitude: otherFloodPin.latitude,
              longitude: otherFloodPin.longitude,
              roadName: otherFloodRoadName.trim() || undefined,
              floodFrequency: otherFloodFrequency as RoadFloodFrequency,
            },
          }
        : {}),
      appInterest: appInterest as AppInterest,
      appFeedback: appFeedback.trim() || undefined,
      website,
    };

    const parsed = publicFloodReportSchema.safeParse(payload);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? t.validation.generic);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitPublicFloodReport(parsed.data);
      setSubmittedReport({
        id: result.id,
        submittedAt: result.submittedAt,
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setValidationError(err.message);
      } else {
        setValidationError(t.submitGenericError);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedReport) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-7 sm:p-11 text-center shadow-lg space-y-6">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t.success.title}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto leading-relaxed">
            {t.success.body}
          </p>
        </div>

        <div className="max-w-md mx-auto rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3.5 text-xs text-slate-600">
          <span className="block font-semibold uppercase tracking-wider text-slate-400 mb-1">
            {t.success.referenceLabel}
          </span>
          <span className="font-mono text-sm text-slate-900 select-all">
            {submittedReport.id}
          </span>
        </div>

        <div>
          <button
            type="button"
            onClick={handleResetForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 py-3.5 text-sm font-semibold text-white hover:bg-brand-800 shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            {t.success.submitAnother}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Honeypot input (hidden from humans) */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {areaError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 shadow-sm">
          {areaError}
        </div>
      )}

      {/* Question 1: Age Demographic (always visible first question) */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
        <QuestionHeader
          number="01"
          category={t.qAge.category}
          title={t.qAge.title}
          subtitle={t.qAge.subtitle}
          completed={qAgeDone}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {AGE_GROUP_OPTIONS.map((option) => {
            const selected = ageGroup === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => setAgeGroup(selected ? '' : option)}
                className={`text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between ${
                  selected
                    ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-400 shrink-0" />
                  {t.qAge.options[option]}
                </span>
                {selected && (
                  <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Question 2: Residential Area (always visible) */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
        <QuestionHeader
          number="02"
          category={t.q1.category}
          title={t.q1.title}
          subtitle={t.q1.subtitle}
          completed={q1Done}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div>
            <label
              htmlFor="province-select"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              {t.q1.provinceLabel}
            </label>
            <select
              id="province-select"
              value={LOCKED_PROVINCE}
              disabled
              aria-readonly="true"
              className="w-full rounded-xl border border-slate-300 bg-slate-100 px-3 py-3 text-sm font-medium text-slate-700 cursor-not-allowed"
            >
              <option value={LOCKED_PROVINCE}>{LOCKED_PROVINCE}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="district-select"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              {t.q1.districtLabel}
            </label>
            <select
              id="district-select"
              value={selectedDistrict}
              onChange={(e) => void handleDistrictChange(e.target.value)}
              disabled={!selectedProvince || districts.length === 0}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-3 text-sm text-slate-900 focus:bg-white focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-slate-100"
            >
              <option value="">{t.q1.districtPlaceholder}</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="commune-select"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              {t.q1.communeLabel}
            </label>
            <select
              id="commune-select"
              value={administrativeAreaId}
              onChange={(e) => setAdministrativeAreaId(e.target.value)}
              disabled={!selectedDistrict || communes.length === 0}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-3 text-sm text-slate-900 focus:bg-white focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-slate-100"
            >
              <option value="">{t.q1.communePlaceholder}</option>
              {communes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.commune}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Question 3 (always visible) */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
        <QuestionHeader
          number="03"
          category={t.q2.category}
          title={t.q2.title}
          completed={q2Done}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {AREA_FLOOD_FREQUENCY_OPTIONS.map((option) => {
            const selected = areaFloodFrequency === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => setAreaFloodFrequency(selected ? '' : option)}
                className={`text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between ${
                  selected
                    ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${FREQUENCY_DOT_STYLES[option]}`}
                  />
                  {t.q2.options[option]}
                </span>
                {selected && (
                  <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Question 4 (always-visible 3-way pathway toggle) */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
        <QuestionHeader
          number="04"
          category={t.q3.category}
          title={t.q3.title}
          completed={q3Done}
        />

        <div
          role="group"
          aria-label={t.q3.title}
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        >
          {ROAD_FLOODED_EXPERIENCE_OPTIONS.map((option) => {
            const selected = roadFloodedExperience === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setRoadFloodedExperience(selected ? '' : option);
                  setValidationError(null);
                }}
                className={`rounded-xl border px-4 py-3.5 text-sm font-semibold transition-all flex items-center justify-between ${
                  selected
                    ? 'border-brand-700 bg-brand-700 text-white shadow-sm ring-2 ring-brand-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>{t.q3.options[option]}</span>
                {selected && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {q3Done && (
          <p className="text-xs text-slate-500 pt-1">
            {isPathwayYes ? t.pathwayBadgeYes : t.pathwayBadgeObserved}
          </p>
        )}
      </section>

      {/* PATHWAY 1 (Q04 === Yes): Flooded commute road Q05 */}
      {isPathwayYes && (
        <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
            <QuestionHeader
              number="05"
              category={t.q4.category}
              title={t.q4.title}
              subtitle={t.q4.subtitle}
              completed={q4Done}
            />

            <RoadLocationPicker
              value={floodPin}
              onChange={setFloodPin}
              focusProvince={selectedProvince}
              pinColor="red"
              confirmLabel={t.q4.mapConfirm}
              labels={t.map}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label
                  htmlFor="flood-road-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {t.q4.roadNameLabel}
                </label>
                <input
                  id="flood-road-name"
                  type="text"
                  maxLength={MAX_ROAD_NAME_LENGTH}
                  value={floodRoadName}
                  onChange={(e) => setFloodRoadName(e.target.value)}
                  placeholder={t.q4.roadNamePlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
              </div>
              <div>
                <label
                  htmlFor="flood-location-desc"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {t.q4.descriptionLabel}
                </label>
                <input
                  id="flood-location-desc"
                  type="text"
                  maxLength={MAX_LOCATION_DESCRIPTION_LENGTH}
                  value={floodLocationDescription}
                  onChange={(e) =>
                    setFloodLocationDescription(e.target.value)
                  }
                  placeholder={t.q4.descriptionPlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
              </div>
            </div>

            <RoadFloodFrequencyPicker
              label={t.roadFloodFrequency.label}
              value={floodRoadFrequency}
              onChange={setFloodRoadFrequency}
              optionLabels={t.roadFloodFrequency.options}
            />
          </section>
      )}

      {/* PATHWAY 2 (Q04 === No or Not sure): Optional observed flooded road pathway */}
      {isPathwayObserved && (
        <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
          <QuestionHeader
            number="05"
            category={t.q4.category}
            title={t.q4.observedTitle}
            subtitle={t.q4.observedSubtitle}
            required={false}
            optionalLabel={t.optionalTag}
            completed={q4Done}
          />

          <div>
            <button
              type="button"
              aria-pressed={observedFloodChoice === 'provide'}
              onClick={() => {
                if (observedFloodChoice === 'provide') {
                  setObservedFloodChoice(null);
                  setFloodPin(null);
                  setFloodRoadFrequency('');
                  setFloodRoadName('');
                  setFloodLocationDescription('');
                  setSelectedFloodMonths([]);
                  setFloodDateType('');
                  setFloodTimePeriod('');
                } else {
                  setObservedFloodChoice('provide');
                }
              }}
              className={`w-full sm:w-auto rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between gap-3 ${
                observedFloodChoice === 'provide'
                  ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-700" />
                {t.q4.observedProvideOption}
              </span>
              {observedFloodChoice === 'provide' && (
                <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
              )}
            </button>
          </div>

          {observedFloodChoice === 'provide' && (
            <div className="space-y-4 pt-1">
              <RoadLocationPicker
                value={floodPin}
                onChange={setFloodPin}
                focusProvince={selectedProvince}
                pinColor="red"
                confirmLabel={t.q4.observedMapConfirm}
                labels={t.map}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="observed-flood-road-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {t.q4.roadNameLabel}
                  </label>
                  <input
                    id="observed-flood-road-name"
                    type="text"
                    maxLength={MAX_ROAD_NAME_LENGTH}
                    value={floodRoadName}
                    onChange={(e) => setFloodRoadName(e.target.value)}
                    placeholder={t.q4.roadNamePlaceholder}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
                  />
                </div>
                <div>
                  <label
                    htmlFor="observed-flood-location-desc"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {t.q4.descriptionLabel}
                  </label>
                  <input
                    id="observed-flood-location-desc"
                    type="text"
                    maxLength={MAX_LOCATION_DESCRIPTION_LENGTH}
                    value={floodLocationDescription}
                    onChange={(e) =>
                      setFloodLocationDescription(e.target.value)
                    }
                    placeholder={t.q4.descriptionPlaceholder}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
                  />
                </div>
              </div>

              <RoadFloodFrequencyPicker
                label={t.roadFloodFrequency.label}
                value={floodRoadFrequency}
                onChange={setFloodRoadFrequency}
                optionLabels={t.roadFloodFrequency.options}
              />
            </div>
          )}
        </section>
      )}

      {/* WHEN QUESTIONS (Q06 & Q07): shown in Pathway 1 OR in Pathway 2 when user pins a flooded road */}
      {showWhenQuestions && (
        <>
          <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
            <QuestionHeader
              number="06"
              category={t.q5.category}
              title={t.q5.title}
              subtitle={t.q5.subtitle}
              completed={q5Done}
            />

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 mr-1">
                  {t.q5.yearLabel}:
                </span>
                {availableFloodYears.map((yr) => {
                  const activeYear = floodYear === yr;
                  const countInYear = selectedFloodMonths.filter((ym) =>
                    ym.startsWith(`${yr}-`),
                  ).length;
                  return (
                    <button
                      key={yr}
                      type="button"
                      aria-pressed={activeYear}
                      onClick={() => setFloodYear(yr)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                        activeYear
                          ? 'border-brand-700 bg-brand-700 text-white shadow-sm'
                          : countInYear > 0
                            ? 'border-brand-400 bg-brand-50 text-brand-900'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{yr}</span>
                      {countInYear > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                            activeYear
                              ? 'bg-white/25 text-white'
                              : 'bg-brand-600 text-white'
                          }`}
                        >
                          {countInYear}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500">
                {t.q5.yearHint} · {t.q5.multiSelectTag}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {t.q5.months.map((monthLabel, idx) => {
                const monthNum = idx + 1;
                const mm = String(monthNum).padStart(2, '0');
                const ymKey = `${floodYear}-${mm}`;
                const isFutureMonth =
                  floodYear === currentYear && monthNum > currentMonth;
                const selected =
                  floodDateType !== 'not_sure' &&
                  selectedFloodMonths.includes(ymKey);

                return (
                  <button
                    key={ymKey}
                    type="button"
                    disabled={isFutureMonth}
                    aria-pressed={selected}
                    onClick={() => {
                      const nextMonths = selected
                        ? selectedFloodMonths.filter((item) => item !== ymKey)
                        : [...selectedFloodMonths, ymKey].sort();
                      setSelectedFloodMonths(nextMonths);
                      setFloodDateType(nextMonths.length > 0 ? 'estimated' : '');
                    }}
                    className={`rounded-xl border px-3.5 py-3 text-xs sm:text-sm font-medium transition-all flex items-center justify-between disabled:opacity-40 disabled:cursor-not-allowed ${
                      selected
                        ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{monthLabel}</span>
                    </span>
                    {selected && (
                      <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={floodDateType === 'not_sure'}
                onClick={() => {
                  if (floodDateType === 'not_sure') {
                    setFloodDateType('');
                  } else {
                    setSelectedFloodMonths([]);
                    setFloodDateType('not_sure');
                  }
                }}
                className={`col-span-2 sm:col-span-4 rounded-xl border px-4 py-3 text-sm font-medium transition-all flex items-center justify-between ${
                  floodDateType === 'not_sure'
                    ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  {t.q5.notSure}
                </span>
                {floodDateType === 'not_sure' && (
                  <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                )}
              </button>
            </div>

            {selectedFloodMonths.length > 0 && floodDateType !== 'not_sure' && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    {t.q5.selectedCountLabel(selectedFloodMonths.length)}
                  </span>
                  {selectedFloodMonths.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFloodMonths([]);
                        setFloodDateType('');
                      }}
                      className="text-slate-500 hover:text-slate-800 underline"
                    >
                      {t.q5.clearAll}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedFloodMonths.map((ym) => {
                    const [yrPart, moPart] = ym.split('-');
                    const monthName =
                      t.q5.months[Number(moPart) - 1] ?? moPart;
                    return (
                      <button
                        key={ym}
                        type="button"
                        onClick={() => {
                          const nextMonths = selectedFloodMonths.filter(
                            (item) => item !== ym,
                          );
                          setSelectedFloodMonths(nextMonths);
                          setFloodDateType(
                            nextMonths.length > 0 ? 'estimated' : '',
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-900 hover:bg-brand-100"
                      >
                        <span>
                          {monthName} {yrPart}
                        </span>
                        <span aria-hidden="true">×</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
            <QuestionHeader
              number="07"
              category={t.q6.category}
              title={t.q6.title}
              subtitle={t.q6.subtitle}
              completed={q6Done}
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {FLOOD_TIME_PERIOD_OPTIONS.map((option) => {
                const selected = floodTimePeriod === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFloodTimePeriod(selected ? '' : option)}
                    className={`rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between ${
                      selected
                        ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <TimePeriodIcon period={option} />
                      {t.q6.options[option]}
                    </span>
                    {selected && (
                      <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* PATHWAY 1 (Q04 === Yes): Depth & Duration (Q08 -> Q09) */}
      {isPathwayYes && (
        <>
          <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
            <QuestionHeader
              number="08"
              category={t.q7.category}
              title={t.q7.title}
              subtitle={t.q7.subtitle}
              completed={q7Done}
              accent="sky"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FLOOD_DEPTH_OPTIONS.map((option) => {
                const selected = floodDepth === option;
                const fillPct = DEPTH_FILL_PERCENT[option];
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFloodDepth(selected ? '' : option)}
                    className={`text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-all space-y-2 ${
                      selected
                        ? 'border-sky-600 bg-sky-50 text-slate-950 ring-2 ring-sky-200 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <Droplets
                          className={`w-4 h-4 shrink-0 ${
                            fillPct === 0 ? 'text-slate-400' : 'text-sky-600'
                          }`}
                        />
                        {t.q7.options[option]}
                      </span>
                      {selected && (
                        <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0" />
                      )}
                    </div>
                    {fillPct > 0 && (
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-brand-700"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
            <QuestionHeader
              number="09"
              category={t.q8.category}
              title={t.q8.title}
              completed={q8Done}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FLOOD_DURATION_OPTIONS.map((option) => {
                const selected = floodDuration === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFloodDuration(selected ? '' : option)}
                    className={`text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between ${
                      selected
                        ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                      {t.q8.options[option]}
                    </span>
                    {selected && (
                      <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Question 10 (shown ONLY in Pathway 1 when Q04 === Yes, optional) */}
      {isPathwayYes && (
        <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
          <QuestionHeader
            number="10"
            category={t.q9.category}
            title={t.q9.title}
            subtitle={t.q9.subtitle}
            required={false}
            optionalLabel={t.optionalTag}
            completed={q9Done}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={otherFloodChoice === 'provide'}
              onClick={() => {
                if (otherFloodChoice === 'provide') {
                  setOtherFloodChoice(null);
                  setOtherFloodPin(null);
                  setOtherFloodFrequency('');
                  setOtherFloodRoadName('');
                } else {
                  setOtherFloodChoice('provide');
                }
              }}
              className={`rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between ${
                otherFloodChoice === 'provide'
                  ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-700" />
                {t.q9.provideOption}
              </span>
              {otherFloodChoice === 'provide' && (
                <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
              )}
            </button>
            <button
              type="button"
              aria-pressed={otherFloodChoice === 'skip'}
              onClick={() => {
                if (otherFloodChoice === 'skip') {
                  setOtherFloodChoice(null);
                } else {
                  setOtherFloodChoice('skip');
                  setOtherFloodPin(null);
                  setOtherFloodFrequency('');
                  setOtherFloodRoadName('');
                }
              }}
              className={`rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between ${
                otherFloodChoice === 'skip'
                  ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>{t.q9.skipOption}</span>
              {otherFloodChoice === 'skip' && (
                <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
              )}
            </button>
          </div>

          {otherFloodChoice === 'provide' && (
            <div className="space-y-4 pt-1">
              <RoadLocationPicker
                value={otherFloodPin}
                onChange={setOtherFloodPin}
                focusProvince={selectedProvince}
                pinColor="red"
                confirmLabel={t.q9.mapConfirm}
                labels={t.map}
              />

              <div>
                <label
                  htmlFor="other-flood-road-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {t.q9.roadNameLabel}
                </label>
                <input
                  id="other-flood-road-name"
                  type="text"
                  maxLength={MAX_ROAD_NAME_LENGTH}
                  value={otherFloodRoadName}
                  onChange={(e) => setOtherFloodRoadName(e.target.value)}
                  placeholder={t.q9.roadNamePlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
              </div>

              <RoadFloodFrequencyPicker
                label={t.roadFloodFrequency.label}
                value={otherFloodFrequency}
                onChange={setOtherFloodFrequency}
                optionLabels={t.roadFloodFrequency.options}
              />
            </div>
          )}
        </section>
      )}

      {/* Final Question (shown at the end for all respondents once Q04 is answered) */}
      {q3Done && (
        <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
          <QuestionHeader
            number={
              isPathwayYes
                ? '11'
                : observedFloodChoice === 'provide'
                  ? '08'
                  : '06'
            }
            category={t.qApp.category}
            title={t.qApp.title}
            subtitle={t.qApp.subtitle}
            completed={qAppDone}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {APP_INTEREST_OPTIONS.map((option) => {
              const selected = appInterest === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAppInterest(selected ? '' : option)}
                  className={`text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between ${
                    selected
                      ? 'border-brand-700 bg-brand-50 text-brand-950 ring-2 ring-brand-200 shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
                    {t.qApp.options[option]}
                  </span>
                  {selected && (
                    <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-1">
            <label
              htmlFor="app-feedback-comment"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {t.qApp.commentLabel}
            </label>
            <textarea
              id="app-feedback-comment"
              rows={2}
              maxLength={MAX_APP_FEEDBACK_LENGTH}
              value={appFeedback}
              onChange={(e) => setAppFeedback(e.target.value)}
              placeholder={t.qApp.commentPlaceholder}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
          </div>
        </section>
      )}

      {validationError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-sm font-medium text-rose-900 shadow-sm"
        >
          {validationError}
        </div>
      )}

      {/* Completion & Submit Bar (only accepts submission once all questions are filled) */}
      {q3Done && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MapPin className="w-4 h-4 text-brand-700" />
              <span>
                {t.footer.progressOf(completedQuestions, totalQuestions)}
              </span>
            </div>
            <div className="h-1.5 w-48 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{
                  width: `${Math.round((completedQuestions / totalQuestions) * 100)}%`,
                }}
              />
            </div>
            {!allQuestionsFilled && (
              <p className="text-xs text-amber-700">{t.footer.incompleteHint}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !allQuestionsFilled}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-8 py-4 text-base font-bold text-white hover:from-emerald-700 hover:to-teal-700 shadow-md transition-all disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {t.footer.submittingButton}
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                {t.footer.submitButton}
              </>
            )}
          </button>
        </div>
      )}
    </form>
  );
}
