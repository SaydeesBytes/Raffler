import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_BRAND_KIT,
  DRAW_TEMPLATES,
  SOCIAL_PLATFORMS,
} from '../constants';
import type {
  Campaign,
  CampaignStatus,
  DrawTemplate,
  SocialPlatform,
} from '../types';

interface CampaignModalProps {
  open: boolean;
  editingCampaign: Campaign | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    prizeTitle: string;
    description: string;
    status: CampaignStatus;
    drawTemplate: DrawTemplate;
    socialPlatform: SocialPlatform;
    triggerKeyword: string;
    requireTag: boolean;
    endsAt: string;
    brandName?: string;
  }) => Promise<void>;
  onDelete?: (campaignId: string) => Promise<void>;
}

export function CampaignModal({
  open,
  editingCampaign,
  onClose,
  onSave,
  onDelete,
}: CampaignModalProps) {
  const [title, setTitle] = useState('');
  const [prizeTitle, setPrizeTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<CampaignStatus>('active');
  const [drawTemplate, setDrawTemplate] = useState<DrawTemplate>('wheel');
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatform>('instagram');
  const [triggerKeyword, setTriggerKeyword] = useState('#Giveaway');
  const [requireTag, setRequireTag] = useState(true);
  const [endsAt, setEndsAt] = useState('2027-02-01');
  const [brandName, setBrandName] = useState(DEFAULT_BRAND_KIT.brandName);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingCampaign) {
      setTitle(editingCampaign.title);
      setPrizeTitle(editingCampaign.prizeTitle);
      setDescription(editingCampaign.description);
      setStatus(editingCampaign.status);
      setDrawTemplate(editingCampaign.drawTemplate);
      setSocialPlatform(editingCampaign.socialPlatform);
      setTriggerKeyword(editingCampaign.triggerKeyword);
      setRequireTag(editingCampaign.requireTag);
      setEndsAt(editingCampaign.endsAt);
      setBrandName(editingCampaign.brandKit.brandName);
    } else {
      setTitle('');
      setPrizeTitle('');
      setDescription(
        'Enter on this page or comment the trigger keyword on our launch post to join the draw.'
      );
      setStatus('active');
      setDrawTemplate('wheel');
      setSocialPlatform('instagram');
      setTriggerKeyword('#Giveaway');
      setRequireTag(true);
      setEndsAt('2027-02-01');
      setBrandName('');
    }
  }, [open, editingCampaign]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Campaign title must be at least 2 characters.');
      return;
    }
    if (prizeTitle.trim().length < 2) {
      setError('Prize title must be at least 2 characters.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        title,
        prizeTitle,
        description,
        status,
        drawTemplate,
        socialPlatform,
        triggerKeyword,
        requireTag,
        endsAt,
        brandName: brandName.trim() || 'Your Brand',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save campaign.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#121619]/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto editorial-frame p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {editingCampaign ? 'Campaign Settings' : 'Create Giveaway Campaign'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Configure entry rules, social triggers, and your default selection template.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Campaign title
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Autumn Creator Giveaway"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            {!editingCampaign && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Brand name
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Northline Goods"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            )}
            <div className={!editingCampaign ? 'sm:col-span-2' : ''}>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Prize title
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={prizeTitle}
                onChange={(e) => setPrizeTitle(e.target.value)}
                placeholder="Signature Bundle + $250 Store Credit"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Entry instructions
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Default selection template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {DRAW_TEMPLATES.map((tpl) => {
                const selected = drawTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setDrawTemplate(tpl.id)}
                    className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#121619] bg-[#F2F3F0]'
                        : 'border-[#E4E6E1] bg-white hover:bg-[#F7F7F5]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">{tpl.label}</p>
                    <p className="text-xs text-slate-500 mt-1 leading-snug">{tpl.bestFor}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Primary social channel
              </label>
              <select
                value={socialPlatform}
                onChange={(e) => setSocialPlatform(e.target.value as SocialPlatform)}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Comment trigger keyword
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={triggerKeyword}
                onChange={(e) => setTriggerKeyword(e.target.value)}
                placeholder="#Giveaway"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CampaignStatus)}
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="active">Active (accepting entries)</option>
                <option value="draft">Draft</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Closing date
              </label>
              <input
                type="date"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <label className="flex items-start gap-3 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={requireTag}
                onChange={(e) => setRequireTag(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span className="text-sm text-slate-700">
                Require @mention in social comments
                <span className="block text-xs text-slate-500">
                  Marks social replies without a friend tag as ineligible automatically.
                </span>
              </span>
            </label>
          </div>

          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {error}
            </p>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              {editingCampaign && onDelete && (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-700 font-medium">Delete campaign?</span>
                    <button
                      type="button"
                      onClick={async () => {
                        setSaving(true);
                        await onDelete(editingCampaign.id);
                        setSaving(false);
                        onClose();
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-sm font-medium text-red-700 hover:text-red-800 cursor-pointer"
                  >
                    Delete campaign
                  </button>
                )
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4.5 py-2.5 text-sm font-medium text-[#121619] bg-white border border-[#E4E6E1] rounded-full hover:bg-[#F7F7F5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : editingCampaign ? 'Save Changes' : 'Create Campaign'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
