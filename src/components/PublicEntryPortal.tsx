import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  AGE_GROUPS,
  DISCOVERY_SOURCES,
  GENDER_OPTIONS,
  getEffectiveLogoUrl,
  INTEREST_PRESETS,
  MOTIVATIONS,
  REGIONS,
} from '../constants';
import { classifySentiment } from '../lib/socialParser';
import { createEntry } from '../lib/firestoreService';
import { BrandMark } from './BrandMark';
import type {
  AgeGroup,
  Campaign,
  DiscoverySource,
  GenderIdentity,
  MotivationType,
  RegionName,
} from '../types';

interface PublicEntryPortalProps {
  campaign: Campaign;
  onBackToAdmin?: () => void;
  onGoHome?: () => void;
}

export function PublicEntryPortal({ campaign, onBackToAdmin, onGoHome }: PublicEntryPortalProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [handle, setHandle] = useState('');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('25-34');
  const [gender, setGender] = useState<GenderIdentity>('unspecified');
  const [region, setRegion] = useState<RegionName>('North America');
  const [primaryInterest, setPrimaryInterest] = useState(INTEREST_PRESETS[0]);
  const [motivation, setMotivation] = useState<MotivationType>('Brand Enthusiast');
  const [discoverySource, setDiscoverySource] = useState<DiscoverySource>('Feed Post');
  const [commentText, setCommentText] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logoUrl = getEffectiveLogoUrl(campaign.id, campaign.brandKit.logoUrl);
  const isClosed = campaign.status !== 'active';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isClosed) return;
    setError(null);
    setSubmitting(true);
    try {
      await createEntry(campaign.id, {
        ownerId: campaign.ownerId,
        channel: 'form',
        platform: 'web',
        displayName: displayName.trim(),
        email: email.trim(),
        handle: handle.trim(),
        commentText: commentText.trim(),
        ageGroup,
        gender,
        region,
        primaryInterest,
        motivation,
        discoverySource,
        sentiment: classifySentiment(commentText),
        qualified: true,
        isWinner: false,
        customAnswers,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message.includes('PERMISSION_DENIED')
            ? 'This campaign is not accepting public submissions right now.'
            : 'Unable to submit entry. Please try again.'
          : 'Unable to submit entry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen py-8 px-4 sm:px-6"
      style={{ backgroundColor: campaign.brandKit.surfaceColor || '#F7F8FA' }}
    >
      <div className="max-w-2xl mx-auto">
        {(onBackToAdmin || onGoHome) && (
          <button
            type="button"
            onClick={onBackToAdmin || onGoHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#E4E6E1] text-sm font-medium text-[#121619] hover:bg-white transition-colors mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {onBackToAdmin ? 'Back to workspace' : 'Back to Raffler'}
          </button>
        )}

        <div className="editorial-frame overflow-hidden">
          {campaign.brandKit.bannerUrl && (
            <div className="relative h-48 sm:h-56 bg-slate-100 overflow-hidden">
              <img
                src={campaign.brandKit.bannerUrl}
                alt={campaign.prizeTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/75 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 flex items-center gap-3 text-white">
                <BrandMark
                  name={campaign.brandKit.brandName}
                  logoUrl={logoUrl}
                  primaryColor={campaign.brandKit.primaryColor}
                  size="md"
                />
                <div>
                  <p className="font-display font-semibold text-sm leading-tight">
                    {campaign.brandKit.brandName}
                  </p>
                  <p className="text-xs text-slate-200">{campaign.brandKit.tagline}</p>
                </div>
              </div>
            </div>
          )}

          <div className="p-6 sm:p-8">
            <p className="text-xs text-slate-500 mb-1.5">
              {campaign.title}
              {campaign.endsAt ? ` · Closes ${campaign.endsAt}` : ''}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2">
              {campaign.prizeTitle}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {campaign.description}
            </p>

            {submitted ? (
              <div className="py-10 text-center space-y-3 border-t border-slate-100">
                <CheckCircle2
                  className="w-10 h-10 mx-auto"
                  style={{ color: campaign.brandKit.primaryColor }}
                />
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Your entry is confirmed
                </h2>
                <p className="text-sm text-slate-600 max-w-sm mx-auto">
                  Thanks for entering, {displayName}. Also comment{' '}
                  <span className="font-mono font-medium text-slate-900">
                    {campaign.triggerKeyword}
                  </span>{' '}
                  on the social post if you want to engage there too.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setDisplayName('');
                    setEmail('');
                    setHandle('');
                    setCommentText('');
                    setCustomAnswers({});
                  }}
                  className="mt-4 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Submit another entry
                </button>
              </div>
            ) : isClosed ? (
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-600">
                This giveaway is currently {campaign.status} and not accepting new web entries.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5 pt-4 border-t border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Full name <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Email address <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Social handle
                    </label>
                    <input
                      type="text"
                      maxLength={64}
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="@alexrivera"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Where did you find this giveaway?
                    </label>
                    <select
                      value={discoverySource}
                      onChange={(e) => setDiscoverySource(e.target.value as DiscoverySource)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {DISCOVERY_SOURCES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Age group
                    </label>
                    <select
                      value={ageGroup}
                      onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {AGE_GROUPS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Identity
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as GenderIdentity)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Region
                    </label>
                    <select
                      value={region}
                      onChange={(e) => setRegion(e.target.value as RegionName)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {REGIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Primary interest
                    </label>
                    <select
                      value={primaryInterest}
                      onChange={(e) => setPrimaryInterest(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {INTEREST_PRESETS.map((i) => (
                        <option key={i} value={i}>
                          {i}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      What drew you to enter?
                    </label>
                    <select
                      value={motivation}
                      onChange={(e) => setMotivation(e.target.value as MotivationType)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {MOTIVATIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Custom Campaign Fields */}
                {(campaign.customFields || []).length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    {campaign.customFields.map((field) => (
                      <div key={field.id}>
                        {field.type === 'checkbox' ? (
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              required={field.required}
                              checked={customAnswers[field.id] === 'Yes'}
                              onChange={(e) =>
                                setCustomAnswers((prev) => ({
                                  ...prev,
                                  [field.id]: e.target.checked ? 'Yes' : 'No',
                                }))
                              }
                              className="mt-0.5 w-4 h-4 rounded border-slate-300"
                            />
                            <span className="text-sm text-slate-700">
                              {field.label}
                              {field.required && <span className="text-red-600 ml-1">*</span>}
                            </span>
                          </label>
                        ) : field.type === 'select' ? (
                          <>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">
                              {field.label}
                              {field.required && <span className="text-red-600 ml-1">*</span>}
                            </label>
                            <select
                              required={field.required}
                              value={customAnswers[field.id] || ''}
                              onChange={(e) =>
                                setCustomAnswers((prev) => ({
                                  ...prev,
                                  [field.id]: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                            >
                              <option value="">Select an option</option>
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </>
                        ) : (
                          <>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">
                              {field.label}
                              {field.required && <span className="text-red-600 ml-1">*</span>}
                            </label>
                            <input
                              type="text"
                              required={field.required}
                              maxLength={240}
                              value={customAnswers[field.id] || ''}
                              onChange={(e) =>
                                setCustomAnswers((prev) => ({
                                  ...prev,
                                  [field.id]: e.target.value,
                                }))
                              }
                              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Leave a quick note or comment (optional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Why would you love to win this?"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg resize-none"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 text-sm font-medium text-white rounded-full transition-opacity hover:opacity-92 disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: campaign.brandKit.primaryColor }}
                >
                  {submitting ? 'Submitting Entry...' : 'Enter Giveaway'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
