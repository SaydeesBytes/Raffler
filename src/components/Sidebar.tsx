import type { User } from 'firebase/auth';
import {
  BarChart3,
  Briefcase,
  Building2,
  ClipboardList,
  LogOut,
  Palette,
  Plus,
  Sparkles,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import type { Campaign, WorkspaceView } from '../types';
import { ASSETS } from '../constants';
import { RafflerWordmark } from './BrandMark';

interface SidebarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  campaigns: Campaign[];
  activeCampaignId: string | null;
  onSelectCampaign: (id: string) => void;
  onNewCampaign: () => void;
  onSignOut: () => void;
  user: User | null;
  workspaceName?: string;
  isSandbox?: boolean;
  onEnterSandbox?: () => void;
  onExitSandbox?: () => void;
  onGoHome?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: WorkspaceView; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Analytics', icon: BarChart3 },
  { id: 'workflows', label: 'Workflows', icon: Briefcase },
  { id: 'studio', label: 'Selection Studio', icon: Sparkles },
  { id: 'entries', label: 'Entries & Social', icon: Users },
  { id: 'brand', label: 'Brand Kit', icon: Palette },
  { id: 'forms', label: 'Entry Form', icon: ClipboardList },
  { id: 'team', label: 'Team & Workspace', icon: UsersRound },
];

export function Sidebar({
  activeView,
  onSelectView,
  campaigns,
  activeCampaignId,
  onSelectCampaign,
  onNewCampaign,
  onSignOut,
  user,
  workspaceName,
  isSandbox = false,
  onEnterSandbox,
  onExitSandbox,
  onGoHome,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex flex-col h-full w-[256px] bg-white/95 backdrop-blur-sm border-r border-[#E4E6E1]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#ECEDE9] shrink-0">
        <button
          type="button"
          onClick={() => {
            onGoHome?.();
            onCloseMobile();
          }}
          className="inline-flex items-center rounded-full focus:outline-none hover:opacity-75 transition-opacity cursor-pointer"
          title="Back to landing page"
          aria-label="Raffler — back to landing page"
        >
          <RafflerWordmark />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-[#6A737A] hover:text-[#121619] rounded-full cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {workspaceName && (
        <button
          type="button"
          onClick={() => {
            onSelectView('team');
            onCloseMobile();
          }}
          className="mx-3.5 mt-4 px-3.5 py-2.5 flex items-center gap-2.5 bg-[#F6F7F4] hover:bg-[#EEEFEA] border border-[#E4E6E1] rounded-xl transition-colors text-left cursor-pointer"
          title="Manage business workspace & team"
        >
          <Building2 className="w-4 h-4 text-[#1E4652] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-[#6A737A] leading-none">Workspace</p>
            <p className="text-xs font-semibold text-[#121619] truncate mt-1">
              {workspaceName}
            </p>
          </div>
        </button>
      )}

      <div className="flex-1 overflow-y-auto py-4 px-3.5 flex flex-col gap-6">
        <nav className="flex flex-col gap-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-[13.5px] font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left ${
                  active
                    ? 'bg-[#121619] text-white'
                    : 'text-[#4B555C] hover:bg-[#F3F4F1] hover:text-[#121619]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#848C92]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#ECEDE9]">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-[11.5px] font-medium text-[#6A737A]">Campaigns</span>
            <button
              type="button"
              onClick={() => {
                onNewCampaign();
                onCloseMobile();
              }}
              className="p-1 text-[#6A737A] hover:text-[#121619] hover:bg-[#F3F4F1] rounded-full transition-colors cursor-pointer"
              aria-label="Create new campaign"
              title="New campaign"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {campaigns.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[#848C92] leading-relaxed">
              No campaigns yet. Create one or load the sample campaign.
            </p>
          ) : (
            <div className="flex flex-col gap-0.5">
              {campaigns.map((c) => {
                const selected = c.id === activeCampaignId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectCampaign(c.id);
                      onCloseMobile();
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#F2F3F0] text-[#121619]'
                        : 'text-[#4B555C] hover:bg-[#F7F7F5] hover:text-[#121619]'
                    }`}
                  >
                    <p className="text-[13px] font-medium truncate">{c.title}</p>
                    <p className="text-[11.5px] text-[#6A737A] truncate mt-0.5">
                      {c.status.charAt(0).toUpperCase() + c.status.slice(1)} · {c.drawTemplate}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sandbox Switcher (when signed in) */}
      {!isSandbox && onEnterSandbox && (
        <div className="px-3.5 pb-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onEnterSandbox();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#1E4652] bg-[#F2F6F7] hover:bg-[#E7EFF1] border border-[#DCE5E7] rounded-full transition-colors cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            Try sample data preview
          </button>
        </div>
      )}

      {/* Account Footer */}
      <div className="p-3.5 border-t border-[#ECEDE9] flex items-center gap-3 shrink-0">
        <img
          src={user?.photoURL || ASSETS.marketerAvatar}
          alt={user?.displayName || 'Sample workspace'}
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-full object-cover border border-[#E4E6E1] shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-[#121619] truncate">
            {isSandbox ? 'Sample Preview' : user?.displayName || 'Marketer'}
          </p>
          <p className="text-[11.5px] text-[#6A737A] truncate">
            {isSandbox ? 'Local demo data' : user?.email}
          </p>
        </div>
        <button
          type="button"
          onClick={isSandbox && onExitSandbox ? onExitSandbox : onSignOut}
          className="p-2 text-[#6A737A] hover:text-[#121619] hover:bg-[#F3F4F1] rounded-full transition-colors shrink-0 cursor-pointer"
          title={isSandbox ? 'Exit sample preview' : 'Sign out'}
          aria-label={isSandbox ? 'Exit sample preview' : 'Sign out'}
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#121619]/35 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
