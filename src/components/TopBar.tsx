import { ArrowLeft, ExternalLink, Menu, Plus, Settings2 } from 'lucide-react';
import type { Campaign, WorkspaceView } from '../types';

interface TopBarProps {
  activeView: WorkspaceView;
  activeCampaign: Campaign | null;
  onOpenMobileMenu: () => void;
  onBack: () => void;
  backLabel: string;
  onNewCampaign: () => void;
  onEditCampaign: () => void;
  onPreviewEntryForm: () => void;
}

const VIEW_LABELS: Record<WorkspaceView, string> = {
  overview: 'Analytics',
  workflows: 'Workflows',
  studio: 'Selection Studio',
  entries: 'Entries & Social',
  brand: 'Brand Kit',
  forms: 'Entry Form',
  team: 'Team & Workspace',
};

export function TopBar({
  activeView,
  activeCampaign,
  onOpenMobileMenu,
  onBack,
  backLabel,
  onNewCampaign,
  onEditCampaign,
  onPreviewEntryForm,
}: TopBarProps) {
  return (
    <header className="h-16 px-4 sm:px-6 lg:px-8 bg-[#F2F3F0]/85 backdrop-blur-md border-b border-[#E4E6E1] flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-1 text-[#4B555C] hover:text-[#121619] hover:bg-white rounded-full cursor-pointer shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onBack}
          title={backLabel}
          aria-label={backLabel}
          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white border border-[#E4E6E1] text-[#4B555C] hover:text-[#121619] hover:bg-[#F7F7F5] transition-colors shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13.5px] min-w-0">
          <span className="text-[#6A737A] hidden sm:inline whitespace-nowrap shrink-0">
            Campaigns
          </span>
          {activeCampaign && (
            <>
              <span className="text-[#C2C6BF] hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-medium text-[#121619] truncate max-w-[180px] sm:max-w-[280px]">
                {activeCampaign.title}
              </span>
            </>
          )}
          <span className="text-[#C2C6BF]" aria-hidden="true">/</span>
          <span className="text-[#6A737A] whitespace-nowrap shrink-0">
            {VIEW_LABELS[activeView]}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {activeCampaign ? (
          <>
            <button
              type="button"
              onClick={onEditCampaign}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-[#121619] bg-white border border-[#E4E6E1] rounded-full hover:bg-[#F7F7F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#6A737A]" />
              Settings
            </button>
            <button
              type="button"
              onClick={onPreviewEntryForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Live Entry Page</span>
              <span className="sm:hidden">Entry Page</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onNewCampaign}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Campaign
          </button>
        )}
      </div>
    </header>
  );
}
