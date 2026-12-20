import { useState } from 'react';
import { Check, Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';
import type { Campaign, CustomFieldDef, CustomFieldType } from '../types';

interface FormBuilderProps {
  campaign: Campaign;
  onSaveFields: (fields: CustomFieldDef[]) => Promise<void>;
  onOpenLivePortal: () => void;
}

export function FormBuilder({ campaign, onSaveFields, onOpenLivePortal }: FormBuilderProps) {
  const [fields, setFields] = useState<CustomFieldDef[]>(campaign.customFields || []);
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<CustomFieldType>('text');
  const [newOptions, setNewOptions] = useState('');
  const [newRequired, setNewRequired] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}${window.location.pathname}?entry=${campaign.id}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleAddField = () => {
    if (!newLabel.trim() || fields.length >= 8) return;
    const id = newLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 32) || `field_${fields.length + 1}`;
    const opts =
      newType === 'select'
        ? newOptions
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];
    setFields((prev) => [
      ...prev,
      {
        id: `${id}_${Math.random().toString(36).slice(2, 5)}`,
        label: newLabel.trim().slice(0, 80),
        type: newType,
        required: newRequired,
        options: opts.length > 0 ? opts : newType === 'select' ? ['Option A', 'Option B'] : [],
      },
    ]);
    setNewLabel('');
    setNewOptions('');
    setNewRequired(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedFlag(false);
    try {
      await onSaveFields(fields);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2400);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="fluted-teal-soft border border-[#DAE3E5] rounded-3xl px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#121619]">
            On-Site Entry <span className="font-editorial italic text-[1.12em]">Form</span>
          </h1>
          <p className="text-sm text-[#4B555C] mt-1">
            Combine standard audience fields with up to 8 custom campaign questions.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLivePortal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-[#121619] bg-white/90 border border-[#D4E1E4] rounded-full hover:bg-white whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#1E4652]" />
            Preview Form
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4.5 py-2 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {savedFlag ? <Check className="w-4 h-4" /> : null}
            {saving ? 'Saving...' : savedFlag ? 'Saved' : 'Save Fields'}
          </button>
        </div>
      </div>

      {/* Shareable URL Bar */}
      <div className="editorial-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#6A737A] mb-1">Shareable Entry Link</p>
          <p className="text-xs font-mono text-[#121619] truncate">{shareUrl}</p>
        </div>
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#121619] bg-[#F2F3F0] rounded-full hover:bg-[#E7E9E4] shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Link Copied' : 'Copy Link'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Built-in Fields */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Standard Entry & Profile Fields
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Automatically collected on the live page to populate your real-time demographic and
            psychographic dashboards.
          </p>
          <div className="divide-y divide-slate-100 text-sm">
            {[
              { name: 'Full Name & Email', tag: 'Required · PII isolated' },
              { name: 'Social Handle', tag: 'Optional' },
              { name: 'Age Bracket, Identity & Region', tag: 'Demographics' },
              { name: 'Primary Interest & Motivation', tag: 'Psychographics' },
              { name: 'Discovery Source', tag: 'Attribution' },
              { name: 'Comment / Entry Note', tag: 'Sentiment analysis' },
            ].map((item) => (
              <div key={item.name} className="py-3 flex items-center justify-between gap-3">
                <span className="font-medium text-slate-800">{item.name}</span>
                <span className="text-xs text-slate-500 shrink-0">{item.tag}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Custom Fields Builder */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Custom Campaign Fields ({fields.length}/8)
            </h2>
          </div>

          {fields.length > 0 ? (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {fields.map((field) => (
                <div key={field.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {field.label}
                      {field.required && (
                        <span className="text-xs text-red-600 ml-1">*</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {field.type === 'select'
                        ? `Dropdown · ${field.options.join(', ')}`
                        : field.type === 'checkbox'
                        ? 'Checkbox opt-in'
                        : 'Short text input'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFields((prev) => prev.filter((f) => f.id !== field.id))}
                    className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                    aria-label={`Remove ${field.label}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg p-4">
              No custom fields added yet. Use the form below to collect campaign-specific insights
              like preferred product shade, newsletter opt-in, or event city.
            </p>
          )}

          {/* Add Field Form */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h3 className="text-xs font-semibold text-slate-700">Add a custom field</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                maxLength={80}
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Question label..."
                className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as CustomFieldType)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="text">Short text</option>
                <option value="select">Dropdown select</option>
                <option value="checkbox">Checkbox</option>
              </select>
            </div>
            {newType === 'select' && (
              <input
                type="text"
                value={newOptions}
                onChange={(e) => setNewOptions(e.target.value)}
                placeholder="Comma-separated options (e.g. Matte Black, Cobalt, Silver)"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            )}
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newRequired}
                  onChange={(e) => setNewRequired(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                Required field
              </label>
              <button
                type="button"
                onClick={handleAddField}
                disabled={!newLabel.trim() || fields.length >= 8}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Field
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
