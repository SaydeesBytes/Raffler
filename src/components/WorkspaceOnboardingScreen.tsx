import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Building2, Check, Mail } from 'lucide-react';
import { BUSINESS_TYPES } from '../constants';
import { RafflerWordmark } from './BrandMark';
import type { BusinessType, WorkspaceInvite } from '../types';

interface WorkspaceOnboardingScreenProps {
  userEmail: string;
  userName: string;
  pendingInvites: WorkspaceInvite[];
  onCreateWorkspace: (name: string, businessType: BusinessType) => Promise<void>;
  onAcceptInvite: (invite: WorkspaceInvite) => Promise<void>;
  onSignOut: () => void;
  onGoHome?: () => void;
}

export function WorkspaceOnboardingScreen({
  userEmail,
  userName,
  pendingInvites,
  onCreateWorkspace,
  onAcceptInvite,
  onSignOut,
  onGoHome,
}: WorkspaceOnboardingScreenProps) {
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('brand');
  const [submitting, setSubmitting] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = businessName.trim();
    if (trimmed.length < 2) {
      setError('Please enter your business or workspace name (at least 2 characters).');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onCreateWorkspace(trimmed, businessType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (invite: WorkspaceInvite) => {
    setAcceptingId(invite.id);
    setError(null);
    try {
      await onAcceptInvite(invite);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to accept invite.');
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#ECECE7] text-[#121619] flex flex-col">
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
        <div className="flex items-center gap-4 text-xs text-[#6A737A]">
          <span className="hidden sm:inline truncate max-w-[240px]">{userEmail}</span>
          <button
            type="button"
            onClick={onSignOut}
            className="text-[#121619] hover:text-[#1E4652] font-medium cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-xl space-y-6">
          {pendingInvites.length > 0 && (
            <section className="editorial-frame p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Mail className="w-4.5 h-4.5 text-[#1E4652] mt-0.5 shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#121619]">
                    You have pending team invites
                  </h2>
                  <p className="text-xs text-[#6A737A] mt-0.5">
                    Join an existing business workspace right away, or create your own below.
                  </p>
                </div>
              </div>
              <div className="divide-y divide-[#ECEDE9] border border-[#E4E6E1] rounded-2xl overflow-hidden">
                {pendingInvites.map((invite) => (
                  <div
                    key={invite.id}
                    className="p-3.5 flex items-center justify-between gap-3 bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#121619] truncate">
                        {invite.workspaceName}
                      </p>
                      <p className="text-xs text-[#6A737A] capitalize">
                        Role: {invite.role}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={acceptingId === invite.id}
                      onClick={() => handleAccept(invite)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-60 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {acceptingId === invite.id ? 'Joining...' : 'Accept Invite'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="editorial-frame overflow-hidden">
            {/* Soft fluted mineral teal top strip echoing Clarity */}
            <div className="fluted-teal-soft px-7 sm:px-8 pt-7 pb-6 border-b border-[#E4E6E1]">
              <div className="flex items-center gap-2 text-[#1E4652] mb-2.5">
                <Building2 className="w-4 h-4" />
                <span className="text-xs font-medium">First-time workspace setup</span>
              </div>
              <h1 className="font-display text-3xl font-medium tracking-[-0.025em] text-[#121619]">
                Name your{' '}
                <span className="font-editorial italic font-normal text-[1.12em]">business</span>{' '}
                workspace
              </h1>
              <p className="text-sm text-[#4B555C] mt-2 leading-relaxed">
                Welcome{userName ? `, ${userName.split(' ')[0]}` : ''}. Name this workspace after
                your brand, agency, or team—you can invite teammates and launch giveaway, survey,
                creator, or lead workflows next.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-7 sm:p-8 space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#121619] mb-1.5">
                  Business or team name
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Northline Goods, Horizon Social Agency"
                  className="w-full px-4 py-2.5 text-sm border border-[#E4E6E1] rounded-xl bg-[#FAFAF8] focus:bg-white focus:outline-none focus:border-[#2F6170]"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#121619] mb-2">
                  Primary business focus
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BUSINESS_TYPES.map((bt) => {
                    const selected = businessType === bt.id;
                    return (
                      <button
                        key={bt.id}
                        type="button"
                        onClick={() => setBusinessType(bt.id)}
                        className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#121619] bg-[#F2F3F0]'
                            : 'border-[#E4E6E1] bg-white hover:bg-[#F7F7F5]'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#121619]">{bt.label}</p>
                        <p className="text-xs text-[#6A737A] mt-0.5 leading-snug">{bt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Creating workspace...' : 'Launch Business Workspace'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
