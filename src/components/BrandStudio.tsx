import { useState, type ChangeEvent } from 'react';
import { BookmarkPlus, Check, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import {
  ASPECT_RATIOS,
  ASSETS,
  BACKGROUND_PATTERNS,
  BRAND_FONTS,
  BRAND_PRESETS,
  FOIL_STYLES,
  getEffectiveLogoUrl,
  setLocalLogoDataUrl,
} from '../constants';
import { BrandMark } from './BrandMark';
import { BallotDrawCanvas } from './drawTemplates/BallotDrawCanvas';
import { ScratchCardCanvas } from './drawTemplates/ScratchCardCanvas';
import { SpinWheelCanvas } from './drawTemplates/SpinWheelCanvas';
import type {
  BackgroundPattern,
  BrandFontFamily,
  BrandKit,
  Campaign,
  Entry,
  FoilStyle,
  SavedBrandKit,
  VideoAspectRatio,
} from '../types';

interface BrandStudioProps {
  campaign: Campaign;
  entries: Entry[];
  savedKits: SavedBrandKit[];
  onSaveBrandKit: (kit: BrandKit) => Promise<void>;
  onSaveKitToLibrary: (name: string, kit: BrandKit) => Promise<void>;
  onDeleteSavedKit: (kitId: string) => Promise<void>;
}

export function BrandStudio({
  campaign,
  entries,
  savedKits,
  onSaveBrandKit,
  onSaveKitToLibrary,
  onDeleteSavedKit,
}: BrandStudioProps) {
  const [kit, setKit] = useState<BrandKit>({
    ...campaign.brandKit,
    fontFamily: campaign.brandKit.fontFamily || 'jakarta',
  });
  const [localLogo, setLocalLogo] = useState<string>(() =>
    getEffectiveLogoUrl(campaign.id, campaign.brandKit.logoUrl)
  );
  const [previewMode, setPreviewMode] = useState<'wheel' | 'ballot' | 'scratch'>('ballot');
  const [previewRatio, setPreviewRatio] = useState<VideoAspectRatio>('16:9');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [libraryName, setLibraryName] = useState('');
  const [savingLib, setSavingLib] = useState(false);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setLocalLogoDataUrl(campaign.id, dataUrl);
      setLocalLogo(dataUrl);
      setKit((prev) => ({ ...prev, logoUrl: '' }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearLogo = () => {
    setLocalLogoDataUrl(campaign.id, null);
    setLocalLogo('');
    setKit((prev) => ({ ...prev, logoUrl: '' }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedFlag(false);
    try {
      await onSaveBrandKit(kit);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  const handleAddToLibrary = async () => {
    const label = libraryName.trim() || kit.brandName.trim();
    if (label.length < 2) return;
    setSavingLib(true);
    try {
      await onSaveKitToLibrary(label, kit);
      setLibraryName('');
    } finally {
      setSavingLib(false);
    }
  };

  const effectiveLogo = localLogo || kit.logoUrl;

  return (
    <div className="space-y-6">
      <div className="fluted-mist border border-[#DFE4EE] rounded-3xl px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#121619]">
            Brand <span className="font-editorial italic text-[1.12em]">Kit</span> &amp; Video Theme
          </h1>
          <p className="text-sm text-[#4B555C] mt-1">
            Save reusable brand kits across campaigns and customize colors, typography, foil, and
            aspect ratios.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-60 whitespace-nowrap cursor-pointer"
        >
          {savedFlag ? <Check className="w-4 h-4" /> : null}
          {saving ? 'Saving Brand Kit...' : savedFlag ? 'Brand Kit Saved' : 'Apply to Campaign'}
        </button>
      </div>

      {/* Reusable Saved Brand Kit Library */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Saved Brand Kit Library ({savedKits.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Reuse a brand identity across any future giveaway campaign in one click.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={60}
              value={libraryName}
              onChange={(e) => setLibraryName(e.target.value)}
              placeholder={`Save as "${kit.brandName || 'Kit name'}"`}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg w-52"
            />
            <button
              type="button"
              onClick={handleAddToLibrary}
              disabled={savingLib}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E4652] rounded-full hover:bg-[#163741] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              {savingLib ? 'Saving...' : 'Save to Library'}
            </button>
          </div>
        </div>

        {savedKits.length === 0 ? (
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/70 rounded-lg px-4 py-3">
            No saved kits yet. Customize the colors, font, and foil finish below, then save it here to reuse across campaigns.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {savedKits.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white"
              >
                <button
                  type="button"
                  onClick={() =>
                    setKit({
                      ...item.brandKit,
                      fontFamily: item.brandKit.fontFamily || 'jakarta',
                    })
                  }
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span className="flex -space-x-1 shrink-0" aria-hidden="true">
                    <span
                      className="w-4 h-4 rounded-full border border-white"
                      style={{ backgroundColor: item.brandKit.primaryColor }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white"
                      style={{ backgroundColor: item.brandKit.secondaryColor }}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.brandKit.fontFamily || 'jakarta'} · {item.brandKit.foilStyle}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSavedKit(item.id)}
                  className="p-1 text-slate-400 hover:text-red-700 rounded cursor-pointer shrink-0"
                  aria-label={`Delete ${item.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-xs font-semibold text-slate-500 mb-2.5">Starter Palettes</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {BRAND_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setKit((prev) => ({ ...prev, ...preset.kit }))}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-slate-200 hover:border-slate-300 text-left cursor-pointer"
                >
                  <span className="flex -space-x-1 shrink-0" aria-hidden="true">
                    <span
                      className="w-4 h-4 rounded-full border border-white"
                      style={{ backgroundColor: preset.kit.primaryColor }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white"
                      style={{ backgroundColor: preset.kit.secondaryColor }}
                    />
                  </span>
                  <span className="text-xs font-medium text-slate-800 truncate">{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Brand name</label>
              <input
                type="text"
                maxLength={60}
                value={kit.brandName}
                onChange={(e) => setKit((prev) => ({ ...prev, brandName: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Video header tagline
              </label>
              <input
                type="text"
                maxLength={120}
                value={kit.tagline}
                onChange={(e) => setKit((prev) => ({ ...prev, tagline: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            {/* Custom Video Typography */}
            <div>
              <span className="text-xs font-medium text-slate-700 block mb-2">
                Video & Card Display Font
              </span>
              <div className="grid grid-cols-2 gap-2">
                {BRAND_FONTS.map((font) => (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() =>
                      setKit((prev) => ({ ...prev, fontFamily: font.id as BrandFontFamily }))
                    }
                    className={`px-3 py-2 text-left rounded-xl border cursor-pointer ${
                      (kit.fontFamily || 'jakarta') === font.id
                        ? 'border-[#121619] bg-[#F2F3F0] text-[#121619]'
                        : 'border-[#E4E6E1] text-[#4B555C] hover:border-[#C2C6BF]'
                    }`}
                  >
                    <span
                      className="block text-sm font-bold text-slate-900 truncate"
                      style={{ fontFamily: font.cssFamily }}
                    >
                      {font.label}
                    </span>
                    <span className="block text-[11px] text-slate-500">{font.sample}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">Brand logo</label>
              <div className="flex items-center gap-3">
                <BrandMark
                  name={kit.brandName}
                  logoUrl={effectiveLogo}
                  primaryColor={kit.primaryColor}
                  size="lg"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleLogoUpload}
                    />
                  </label>
                  {effectiveLogo && (
                    <button
                      type="button"
                      onClick={handleClearLogo}
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <input
                type="url"
                maxLength={500}
                value={kit.logoUrl}
                onChange={(e) => {
                  setLocalLogo('');
                  setLocalLogoDataUrl(campaign.id, null);
                  setKit((prev) => ({ ...prev, logoUrl: e.target.value }));
                }}
                placeholder="Or paste HTTPS logo URL..."
                className="w-full mt-2.5 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h2 className="text-xs font-semibold text-slate-500 mb-3">Brand Colors</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'primaryColor' as const, label: 'Primary' },
                { key: 'secondaryColor' as const, label: 'Secondary' },
                { key: 'accentColor' as const, label: 'Accent' },
                { key: 'surfaceColor' as const, label: 'Stage surface' },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="text-xs font-medium text-slate-700 block mb-1">
                    {field.label}
                  </span>
                  <div className="flex items-center gap-2 px-2.5 py-1.5 border border-slate-200 rounded-lg">
                    <input
                      type="color"
                      value={kit[field.key]}
                      onChange={(e) =>
                        setKit((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent p-0"
                    />
                    <span className="text-xs font-mono text-slate-700 uppercase">
                      {kit[field.key]}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div>
              <span className="text-xs font-medium text-slate-700 block mb-2">
                Scratch Card Foil Finish
              </span>
              <div className="grid grid-cols-2 gap-2">
                {FOIL_STYLES.map((foil) => (
                  <button
                    key={foil.id}
                    type="button"
                    onClick={() =>
                      setKit((prev) => ({ ...prev, foilStyle: foil.id as FoilStyle }))
                    }
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl border cursor-pointer ${
                      kit.foilStyle === foil.id
                        ? 'border-[#121619] bg-[#F2F3F0] text-[#121619]'
                        : 'border-[#E4E6E1] text-[#4B555C] hover:border-[#C2C6BF]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-sm shrink-0"
                      style={{ background: foil.swatch }}
                    />
                    <span className="truncate">{foil.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-700 block mb-2">
                Backdrop Texture
              </span>
              <div className="grid grid-cols-2 gap-2">
                {BACKGROUND_PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() =>
                      setKit((prev) => ({
                        ...prev,
                        backgroundPattern: pat.id as BackgroundPattern,
                      }))
                    }
                    className={`px-3 py-2 text-xs font-medium rounded-xl border cursor-pointer ${
                      kit.backgroundPattern === pat.id
                        ? 'border-[#121619] bg-[#F2F3F0] text-[#121619]'
                        : 'border-[#E4E6E1] text-[#4B555C] hover:border-[#C2C6BF]'
                    }`}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-700 block mb-2">
                Entry Portal Hero Banner
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { url: ASSETS.heroStudio, label: 'Studio Flat-Lay' },
                  { url: ASSETS.prizeBundle, label: 'Launch Gift Box' },
                ].map((opt) => (
                  <button
                    key={opt.url}
                    type="button"
                    onClick={() => setKit((prev) => ({ ...prev, bannerUrl: opt.url }))}
                    className={`rounded-xl overflow-hidden border text-left cursor-pointer ${
                      kit.bannerUrl === opt.url ? 'border-[#121619] ring-1 ring-[#121619]' : 'border-[#E4E6E1]'
                    }`}
                  >
                    <img
                      src={opt.url}
                      alt={opt.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-16 object-cover"
                    />
                    <span className="block px-2 py-1 text-[11px] font-medium text-slate-700">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="url"
                  maxLength={500}
                  value={kit.bannerUrl}
                  onChange={(e) => setKit((prev) => ({ ...prev, bannerUrl: e.target.value }))}
                  placeholder="Custom banner image URL"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview Column */}
        <div className="xl:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="inline-flex p-1 bg-slate-100 rounded-lg">
                {(['ballot', 'wheel', 'scratch'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPreviewMode(mode)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      previewMode === mode
                        ? 'bg-white text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode === 'ballot' ? 'Ballot' : mode === 'wheel' ? 'Wheel' : 'Scratch'}
                  </button>
                ))}
              </div>

              <div className="inline-flex p-1 bg-slate-100 rounded-lg">
                {ASPECT_RATIOS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreviewRatio(opt.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      previewRatio === opt.id
                        ? 'bg-white text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex items-center justify-center">
              <div
                className={
                  previewRatio === '9:16'
                    ? 'max-w-[300px] w-full'
                    : previewRatio === '1:1'
                    ? 'max-w-[460px] w-full'
                    : 'w-full'
                }
              >
                {previewMode === 'wheel' && (
                  <SpinWheelCanvas
                    entries={entries}
                    brandKit={kit}
                    prizeTitle={campaign.prizeTitle}
                    logoUrl={effectiveLogo}
                    soundEnabled={false}
                    aspectRatio={previewRatio}
                  />
                )}
                {previewMode === 'ballot' && (
                  <BallotDrawCanvas
                    entries={entries}
                    brandKit={kit}
                    prizeTitle={campaign.prizeTitle}
                    logoUrl={effectiveLogo}
                    aspectRatio={previewRatio}
                  />
                )}
                {previewMode === 'scratch' && (
                  <ScratchCardCanvas
                    entries={entries}
                    brandKit={kit}
                    prizeTitle={campaign.prizeTitle}
                    logoUrl={effectiveLogo}
                    candidateWinner={entries[0] || null}
                    aspectRatio={previewRatio}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
