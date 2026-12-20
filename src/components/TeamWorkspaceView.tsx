import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Check, Copy, MailPlus, Trash2, UserPlus, Users } from 'lucide-react';
import { BUSINESS_TYPES, WORKSPACE_ROLES } from '../constants';
import type {
  BusinessType,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from '../types';

interface TeamWorkspaceViewProps {
  workspace: Workspace;
  members: WorkspaceMember[];
  pendingInvites: WorkspaceInvite[];
  currentUid: string;
  currentRole: WorkspaceRole;
  isSandbox?: boolean;
  onUpdateWorkspace: (name: string, businessType: BusinessType) => Promise<void>;
  onInviteMember: (email: string, role: Exclude<WorkspaceRole, 'owner'>) => Promise<WorkspaceInvite>;
  onUpdateMemberRole: (memberUid: string, role: Exclude<WorkspaceRole, 'owner'>) => Promise<void>;
  onRemoveMember: (memberUid: string) => Promise<void>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
}

export function TeamWorkspaceView({
  workspace,
  members,
  pendingInvites,
  currentUid,
  currentRole,
  isSandbox = false,
  onUpdateWorkspace,
  onInviteMember,
  onUpdateMemberRole,
  onRemoveMember,
  onRevokeInvite,
}: TeamWorkspaceViewProps) {
  const [name, setName] = useState(workspace.name);
  const [businessType, setBusinessType] = useState<BusinessType>(workspace.businessType);
  const [savingWs, setSavingWs] = useState(false);
  const [savedWs, setSavedWs] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<WorkspaceRole, 'owner'>>('editor');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setName(workspace.name);
    setBusinessType(workspace.businessType);
  }, [workspace.id, workspace.name, workspace.businessType]);

  const canManage = currentRole === 'owner' || currentRole === 'admin';

  const handleSaveWorkspace = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || name.trim().length < 2) return;
    setSavingWs(true);
    setSavedWs(false);
    try {
      await onUpdateWorkspace(name.trim(), businessType);
      setSavedWs(true);
      window.setTimeout(() => setSavedWs(false), 2200);
    } finally {
      setSavingWs(false);
    }
  };

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    const clean = inviteEmail.trim().toLowerCase();
    if (!clean.includes('@') || !clean.includes('.')) {
      setInviteError('Enter a valid work email address.');
      return;
    }
    if (members.some((m) => m.email.toLowerCase() === clean)) {
      setInviteError('That email is already a member of this workspace.');
      return;
    }
    if (pendingInvites.some((i) => i.email.toLowerCase() === clean)) {
      setInviteError('A pending invite already exists for that email.');
      return;
    }
    setInviting(true);
    setInviteError(null);
    try {
      await onInviteMember(clean, inviteRole);
      setInviteEmail('');
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Unable to send invite.');
    } finally {
      setInviting(false);
    }
  };

  const handleCopyInvite = async (inviteId: string) => {
    const link = `${window.location.origin}${window.location.pathname}?live=1&invite=${inviteId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(inviteId);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard fallback
    }
  };

  return (
    <div className="space-y-7">
      <div className="fluted-mist border border-[#DFE4EE] rounded-3xl px-6 sm:px-8 py-6">
        <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#121619]">
          Team &amp; <span className="font-editorial italic text-[1.12em]">Workspace</span>
        </h1>
        <p className="text-sm text-[#4B555C] mt-1.5">
          Manage your business workspace profile, invite teammates, and set campaign permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Business Profile */}
        <section className="lg:col-span-5 editorial-card p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4.5 h-4.5 text-[#1E4652]" />
            <h2 className="font-display text-base font-semibold text-[#121619]">
              Business Profile
            </h2>
          </div>
          <form onSubmit={handleSaveWorkspace} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#4B555C] mb-1.5">
                Workspace / business name
              </label>
              <input
                type="text"
                maxLength={60}
                disabled={!canManage}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6E1] rounded-xl bg-[#FAFAF8] focus:bg-white disabled:text-[#6A737A] focus:outline-none focus:border-[#2F6170]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B555C] mb-1.5">
                Business type
              </label>
              <select
                disabled={!canManage}
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                className="w-full px-3 py-2.5 text-sm border border-[#E4E6E1] rounded-xl bg-[#FAFAF8] disabled:text-[#6A737A]"
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt.id} value={bt.id}>
                    {bt.label} — {bt.desc}
                  </option>
                ))}
              </select>
            </div>
            {canManage && (
              <button
                type="submit"
                disabled={savingWs || name.trim().length < 2}
                className="inline-flex items-center gap-1.5 px-4.5 py-2 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-50 cursor-pointer transition-colors"
              >
                {savedWs && <Check className="w-4 h-4" />}
                {savingWs ? 'Saving...' : savedWs ? 'Workspace Updated' : 'Save Business Profile'}
              </button>
            )}
          </form>

          <div className="pt-4 border-t border-[#ECEDE9] space-y-2.5">
            <p className="text-xs font-semibold text-[#121619]">Role Permissions</p>
            <div className="space-y-2">
              {WORKSPACE_ROLES.map((r) => (
                <div key={r.id} className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#121619] shrink-0">{r.label}</span>
                  <span className="text-[#6A737A] text-right">{r.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Invite & Members */}
        <div className="lg:col-span-7 space-y-6">
          <section className="editorial-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <MailPlus className="w-4.5 h-4.5 text-[#1E4652]" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#121619]">
                  Invite Team Member
                </h2>
                <p className="text-xs text-[#6A737A]">
                  {isSandbox
                    ? 'Preview mode stores invites locally in this tab. Sign in to invite real Google accounts.'
                    : 'Invited teammates see this workspace automatically when they sign in with Google.'}
                </p>
              </div>
            </div>

            {canManage ? (
              <form onSubmit={handleInvite} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="teammate@company.com"
                    className="sm:col-span-7 px-3.5 py-2.5 text-sm border border-[#E4E6E1] rounded-xl bg-[#FAFAF8] focus:bg-white focus:outline-none focus:border-[#2F6170]"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as Exclude<WorkspaceRole, 'owner'>)
                    }
                    className="sm:col-span-3 px-3 py-2.5 text-sm border border-[#E4E6E1] rounded-xl bg-[#FAFAF8]"
                  >
                    <option value="admin">Admin</option>
                    <option value="editor">Editor</option>
                    <option value="analyst">Analyst</option>
                  </select>
                  <button
                    type="submit"
                    disabled={inviting}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-[13px] font-medium text-white bg-[#1E4652] rounded-full hover:bg-[#163741] disabled:opacity-60 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Invite
                  </button>
                </div>
                {inviteError && <p className="text-xs text-red-700">{inviteError}</p>}
              </form>
            ) : (
              <p className="text-xs text-[#6A737A] bg-[#F6F7F4] border border-[#E4E6E1] rounded-xl p-3">
                Only workspace owners and admins can invite or manage teammates.
              </p>
            )}
          </section>

          {/* Active Members */}
          <section className="editorial-card overflow-hidden">
            <div className="px-6 py-4 border-b border-[#ECEDE9] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#6A737A]" />
                <h2 className="font-display text-base font-semibold text-[#121619]">
                  Members ({members.length})
                </h2>
              </div>
            </div>
            <div className="divide-y divide-[#ECEDE9]">
              {members.map((member) => {
                const isSelf = member.uid === currentUid;
                const isOwner = member.role === 'owner';
                return (
                  <div
                    key={member.uid}
                    className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#121619] truncate">
                        {member.displayName}
                        {isSelf && (
                          <span className="text-xs font-normal text-[#6A737A] ml-1.5">(You)</span>
                        )}
                      </p>
                      <p className="text-xs text-[#6A737A] font-mono truncate">{member.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isOwner || !canManage ? (
                        <span className="text-xs font-medium text-[#4B555C] capitalize">
                          {member.role}
                        </span>
                      ) : (
                        <select
                          value={member.role}
                          onChange={(e) =>
                            onUpdateMemberRole(
                              member.uid,
                              e.target.value as Exclude<WorkspaceRole, 'owner'>
                            )
                          }
                          className="px-2.5 py-1.5 text-xs border border-[#E4E6E1] rounded-lg bg-white"
                        >
                          <option value="admin">Admin</option>
                          <option value="editor">Editor</option>
                          <option value="analyst">Analyst</option>
                        </select>
                      )}
                      {canManage && !isOwner && !isSelf && (
                        <button
                          type="button"
                          onClick={() => onRemoveMember(member.uid)}
                          className="p-1.5 text-[#848C92] hover:text-red-700 hover:bg-red-50 rounded-full cursor-pointer"
                          title="Remove teammate"
                          aria-label={`Remove ${member.displayName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pending Invites */}
          {pendingInvites.length > 0 && (
            <section className="editorial-card overflow-hidden">
              <div className="px-6 py-4 border-b border-[#ECEDE9]">
                <h2 className="font-display text-sm font-semibold text-[#121619]">
                  Pending Invitations ({pendingInvites.length})
                </h2>
              </div>
              <div className="divide-y divide-[#ECEDE9]">
                {pendingInvites.map((invite) => (
                  <div
                    key={invite.id}
                    className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-mono text-[#121619] truncate">{invite.email}</p>
                      <p className="text-xs text-[#6A737A] capitalize">
                        Invited as {invite.role}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(invite.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#121619] bg-[#F2F3F0] rounded-full hover:bg-[#E7E9E4] cursor-pointer"
                      >
                        {copiedId === invite.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedId === invite.id ? 'Copied' : 'Copy Link'}
                      </button>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => onRevokeInvite(invite.id)}
                          className="text-xs font-medium text-red-700 hover:underline px-1.5 cursor-pointer"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
