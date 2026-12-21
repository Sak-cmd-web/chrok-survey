import Link from 'next/link';
import { CheckCircle2, Home, PlusCircle } from 'lucide-react';
import { PlovChrokLogo } from '@/components/PlovChrokLogo';

interface SuccessPageProps {
  searchParams: Promise<{ id?: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ReportSuccessPage({
  searchParams,
}: SuccessPageProps) {
  const params = await searchParams;
  const reportId =
    params.id && UUID_REGEX.test(params.id) ? params.id : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 h-16 flex items-center">
          <Link href="/" className="flex items-center gap-2.5">
            <PlovChrokLogo size={32} />
            <span className="font-bold text-slate-900 text-base tracking-tight">
              Plov Chrok
            </span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 text-center shadow-sm">
          <div className="mx-auto w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Thank you! Your report was submitted.
          </h1>

          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            Your anonymous flood report has been saved safely. Community
            submissions are reviewed by our team before being marked as
            verified for flood mapping.
          </p>

          {reportId && (
            <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span className="block font-medium text-slate-500">
                Report Reference ID
              </span>
              <span className="font-mono text-slate-900 select-all">
                {reportId}
              </span>
            </div>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/report"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800"
            >
              <PlusCircle className="w-4 h-4" />
              Submit Another Report
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Home className="w-4 h-4" />
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
