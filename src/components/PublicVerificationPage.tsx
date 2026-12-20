import { ArrowLeft, Check, Copy, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { getPlatformLabel } from '../constants';
import type { PublicVerification } from '../types';
import { BrandMark, RafflerWordmark } from './BrandMark';

interface PublicVerificationPageProps {
  record: PublicVerification;
  onGoHome?: () => void;
}

export function PublicVerificationPage({ record, onGoHome }: PublicVerificationPageProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}${window.location.pathname}?verify=${record.verificationCode}`;
  const drawnDate =
    record.drawnAt && typeof record.drawnAt.toDate === 'function'
      ? record.drawnAt.toDate().toLocaleString()
      : 'Recorded on server';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-screen bg-[#ECECE7] flex flex-col">
      <header className="h-16 px-6 lg:px-10 bg-white/85 backdrop-blur-md border-b border-[#E4E6E1] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            title="Back to landing page"
            aria-label="Back to landing page"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F2F3F0] hover:bg-[#E7E9E4] text-[#4B555C] hover:text-[#121619] transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center rounded-full focus:outline-none hover:opacity-75 transition-opacity cursor-pointer"
            title="Back to landing page"
            aria-label="Raffler — back to landing page"
          >
            <RafflerWordmark />
          </button>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#121619] bg-[#F2F3F0] rounded-full hover:bg-[#E7E9E4] cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Link Copied' : 'Copy Proof Link'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full editorial-frame overflow-hidden">
          <div className="h-2 w-full" style={{ backgroundColor: record.primaryColor || '#1E4652' }} />
          <div className="p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <BrandMark
                  name={record.brandName}
                  primaryColor={record.primaryColor}
                  size="md"
                />
                <div>
                  <p className="font-display text-sm font-bold text-slate-900">{record.brandName}</p>
                  <p className="text-xs text-slate-500">{record.campaignTitle}</p>
                </div>
              </div>
              <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
            </div>

            <p className="text-xs font-mono text-slate-500 mb-1">
              {record.drawRole === 'backup' ? 'VERIFIED BACKUP RUNNER-UP' : 'VERIFIED OFFICIAL WINNER'}
            </p>
            <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
              {record.winnerName}
            </h1>
            <p className="font-mono text-base text-slate-600 mt-1">
              {record.winnerHandle || getPlatformLabel(record.winnerPlatform)}
            </p>

            <div className="mt-6 pt-5 border-t border-slate-100 divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Prize</span>
                <span className="font-medium text-slate-900 text-right">{record.prizeTitle}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Verification code</span>
                <span className="font-mono font-medium text-slate-900">{record.verificationCode}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Draw template</span>
                <span className="text-slate-900 capitalize">{record.templateUsed}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Eligible pool</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {record.poolSize} entries ({record.weightedPoolSize} weighted tickets)
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Source channel</span>
                <span className="text-slate-900">{getPlatformLabel(record.winnerPlatform)}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Timestamp</span>
                <span className="font-mono text-xs text-slate-700 text-right">{drawnDate}</span>
              </div>
            </div>

            <p className="mt-6 text-xs text-slate-500 leading-relaxed">
              This immutable proof certificate contains no participant email addresses or private
              form responses. Verify the code matches the announcement card published by{' '}
              {record.brandName}.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
