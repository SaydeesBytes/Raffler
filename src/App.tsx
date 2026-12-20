import { useEffect, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Plus, RotateCcw, Sparkles } from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  acceptWorkspaceInvite,
  batchCreateEntries,
  batchUpdateEntryQualification,
  createCampaign,
  createEntry,
  createWorkspace,
  createWorkspaceInvite,
  deleteCampaign,
  deleteEntry,
  deleteSavedBrandKit,
  fetchPublicCampaign,
  fetchPublicVerification,
  makeId,
  makeVerificationCode,
  recordDrawWinner,
  removeWorkspaceMember,
  revokeWorkspaceInvite,
  saveBrandKitToLibrary,
  subscribeCampaigns,
  subscribeDraws,
  subscribeEntries,
  subscribePendingInvitesForEmail,
  subscribeSavedBrandKits,
  subscribeWorkspaceInvitesBySender,
  subscribeWorkspaceMembers,
  subscribeWorkspaces,
  updateCampaignBrandKit,
  updateCampaignCustomFields,
  updateCampaignDetails,
  updateCampaignTemplate,
  updateEntryQualification,
  updateEntryScouting,
  updateMemberRole,
  updateWorkspaceDetails,
} from './lib/firestoreService';
import { loadFairnessConfig, saveFairnessConfig } from './lib/fairness';
import { buildSampleSandboxData, SANDBOX_OWNER_ID, type SampleSandboxData } from './lib/sampleData';
import { seedSampleCampaign } from './lib/seed';
import {
  ASSETS,
  DEFAULT_BRAND_KIT,
  DEFAULT_FAIRNESS_CONFIG,
  type WorkflowPlaybook,
} from './constants';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SignInScreen } from './components/SignInScreen';
import { WorkspaceOnboardingScreen } from './components/WorkspaceOnboardingScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewDashboard } from './components/OverviewDashboard';
import { WorkflowsView } from './components/WorkflowsView';
import { TeamWorkspaceView } from './components/TeamWorkspaceView';
import { EntriesView } from './components/EntriesView';
import { SelectionStudio } from './components/SelectionStudio';
import { BrandStudio } from './components/BrandStudio';
import { FormBuilder } from './components/FormBuilder';
import { PublicEntryPortal } from './components/PublicEntryPortal';
import { PublicVerificationPage } from './components/PublicVerificationPage';
import { CampaignModal } from './components/CampaignModal';
import type {
  BrandKit,
  BusinessType,
  Campaign,
  CreatorTier,
  CustomFieldDef,
  DrawRecord,
  DrawRole,
  DrawTemplate,
  Entry,
  FairnessConfig,
  ParsedSocialComment,
  PublicVerification,
  SavedBrandKit,
  ScoutingStatus,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
  WorkspaceView,
} from './types';

function WorkspaceApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Public shareable routes
  const [publicEntryId, setPublicEntryId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('entry');
  });
  const [verifyCode, setVerifyCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('verify');
  });

  const [publicCampaign, setPublicCampaign] = useState<Campaign | null>(null);
  const [publicLoading, setPublicLoading] = useState<boolean>(Boolean(publicEntryId));
  const [publicError, setPublicError] = useState<string | null>(null);

  const [verifyRecord, setVerifyRecord] = useState<PublicVerification | null>(null);
  const [verifyLoading, setVerifyLoading] = useState<boolean>(Boolean(verifyCode));
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Admin workspace state
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspacesLoaded, setWorkspacesLoaded] = useState(false);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMember[]>([]);
  const [outgoingInvites, setOutgoingInvites] = useState<WorkspaceInvite[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<WorkspaceInvite[]>([]);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [savedBrandKits, setSavedBrandKits] = useState<SavedBrandKit[]>([]);
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draws, setDraws] = useState<DrawRecord[]>([]);
  const [fairnessConfig, setFairnessConfig] = useState<FairnessConfig>(DEFAULT_FAIRNESS_CONFIG);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [entriesLoading, setEntriesLoading] = useState(false);

  // Sample sandbox mode (enabled by default for immediate analytics preview; ?live=1 bypasses to live sign-in)
  const [sandboxMode, setSandboxMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('live') !== '1';
  });
  const [sandboxData, setSandboxData] = useState<SampleSandboxData>(() => buildSampleSandboxData());

  const [activeView, setActiveView] = useState<WorkspaceView>('overview');
  const [viewHistory, setViewHistory] = useState<WorkspaceView[]>([]);
  const [showLanding, setShowLanding] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewingPublic, setPreviewingPublic] = useState(false);
  const [importDrawerOpen, setImportDrawerOpen] = useState(false);
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    if (!sandboxMode) testConnection();
  }, [sandboxMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!publicEntryId) return;
    setPublicLoading(true);
    setPublicError(null);
    fetchPublicCampaign(publicEntryId)
      .then((cmp) => {
        if (!cmp) setPublicError('This giveaway campaign was not found or is no longer public.');
        else setPublicCampaign(cmp);
      })
      .catch(() => {
        setPublicError('Unable to load this giveaway entry page.');
      })
      .finally(() => setPublicLoading(false));
  }, [publicEntryId]);

  useEffect(() => {
    if (!verifyCode) return;
    if (verifyCode.startsWith('DEMO-')) {
      const demoRecord = sandboxData.verificationsByCode[verifyCode];
      if (demoRecord) {
        setVerifyRecord(demoRecord);
        setVerifyError(null);
      } else {
        setVerifyError('Sample verification code not found.');
      }
      setVerifyLoading(false);
      return;
    }
    setVerifyLoading(true);
    setVerifyError(null);
    fetchPublicVerification(verifyCode)
      .then((rec) => {
        if (!rec) setVerifyError('Verification code not found. Double-check the link from the giveaway post.');
        else setVerifyRecord(rec);
      })
      .catch(() => {
        setVerifyError('Unable to load verification certificate.');
      })
      .finally(() => setVerifyLoading(false));
  }, [verifyCode, sandboxData.verificationsByCode]);

  const uid = user?.uid ?? null;

  const userEmail = user?.email ?? '';

  // Subscribe to business workspaces and incoming email invites in live mode
  useEffect(() => {
    if (sandboxMode || !authReady || !uid || publicEntryId || verifyCode) {
      if (!sandboxMode) {
        setWorkspaces([]);
        setWorkspacesLoaded(false);
        setIncomingInvites([]);
      }
      return;
    }
    const unsubWs = subscribeWorkspaces(
      uid,
      (list) => {
        setWorkspaces(list);
        setWorkspacesLoaded(true);
        setActiveWorkspaceId((prev) => {
          if (prev && list.some((w) => w.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      },
      (err) => {
        setWorkspacesLoaded(true);
        setRuntimeError(err.message);
      }
    );
    const unsubIncoming = userEmail
      ? subscribePendingInvitesForEmail(
          userEmail,
          (list) => setIncomingInvites(list),
          () => {}
        )
      : () => {};
    return () => {
      unsubWs();
      unsubIncoming();
    };
  }, [sandboxMode, authReady, uid, userEmail, publicEntryId, verifyCode]);

  // Subscribe to workspace members & pending outgoing invites
  useEffect(() => {
    if (sandboxMode || !authReady || !uid || !activeWorkspaceId || publicEntryId || verifyCode) {
      if (!sandboxMode) {
        setWorkspaceMembers([]);
        setOutgoingInvites([]);
      }
      return;
    }
    const unsubMembers = subscribeWorkspaceMembers(
      activeWorkspaceId,
      (list) => setWorkspaceMembers(list),
      () => {}
    );
    const unsubOutgoing = subscribeWorkspaceInvitesBySender(
      uid,
      activeWorkspaceId,
      (list) => setOutgoingInvites(list),
      () => {}
    );
    return () => {
      unsubMembers();
      unsubOutgoing();
    };
  }, [sandboxMode, authReady, uid, activeWorkspaceId, publicEntryId, verifyCode]);

  useEffect(() => {
    if (sandboxMode || !authReady || !uid || publicEntryId || verifyCode) {
      if (!sandboxMode) {
        setCampaigns([]);
        setSavedBrandKits([]);
      }
      return;
    }
    setCampaignsLoading(true);
    const unsubCampaigns = subscribeCampaigns(
      uid,
      (list) => {
        setCampaigns(list);
        setCampaignsLoading(false);
        setActiveCampaignId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      },
      (err) => {
        setCampaignsLoading(false);
        setRuntimeError(err.message);
      },
      activeWorkspaceId
    );
    const unsubKits = subscribeSavedBrandKits(
      uid,
      (kits) => setSavedBrandKits(kits),
      (err) => setRuntimeError(err.message)
    );
    return () => {
      unsubCampaigns();
      unsubKits();
    };
  }, [sandboxMode, authReady, uid, activeWorkspaceId, publicEntryId, verifyCode]);

  useEffect(() => {
    if (!activeCampaignId && !sandboxMode) return;
    const targetId = sandboxMode
      ? activeCampaignId && sandboxData.campaigns.some((c) => c.id === activeCampaignId)
        ? activeCampaignId
        : sandboxData.campaigns[0]?.id
      : activeCampaignId;
    if (targetId) {
      setFairnessConfig(loadFairnessConfig(targetId, DEFAULT_FAIRNESS_CONFIG));
    }
  }, [activeCampaignId, sandboxMode, sandboxData.campaigns]);

  useEffect(() => {
    if (sandboxMode || !authReady || !uid || !activeCampaignId || publicEntryId || verifyCode) {
      if (!sandboxMode) {
        setEntries([]);
        setDraws([]);
      }
      return;
    }
    const isShared = Boolean(
      campaigns.find((c) => c.id === activeCampaignId)?.workspaceId
    );
    setEntriesLoading(true);
    const unsubEntries = subscribeEntries(
      activeCampaignId,
      uid,
      (list) => {
        setEntries(list);
        setEntriesLoading(false);
      },
      (err) => {
        setEntriesLoading(false);
        setRuntimeError(err.message);
      },
      isShared
    );
    const unsubDraws = subscribeDraws(
      activeCampaignId,
      uid,
      (list) => setDraws(list),
      (err) => setRuntimeError(err.message),
      isShared
    );
    return () => {
      unsubEntries();
      unsubDraws();
    };
  }, [sandboxMode, authReady, uid, activeCampaignId, campaigns, publicEntryId, verifyCode]);

  const effectiveWorkspace: Workspace | null = sandboxMode
    ? sandboxData.workspace
    : workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;
  const effectiveMembers: WorkspaceMember[] = sandboxMode
    ? sandboxData.members
    : workspaceMembers;
  const effectivePendingInvites: WorkspaceInvite[] = sandboxMode
    ? sandboxData.pendingInvites
    : outgoingInvites;
  const currentMemberRole: WorkspaceRole = sandboxMode
    ? 'owner'
    : effectiveMembers.find((m) => m.uid === uid)?.role ?? 'owner';

  const effectiveCampaigns = sandboxMode ? sandboxData.campaigns : campaigns;
  const effectiveBrandKits = sandboxMode ? sandboxData.savedBrandKits : savedBrandKits;
  const effectiveCampaignId = sandboxMode
    ? activeCampaignId && sandboxData.campaigns.some((c) => c.id === activeCampaignId)
      ? activeCampaignId
      : sandboxData.campaigns[0]?.id ?? null
    : activeCampaignId;
  const activeCampaign = effectiveCampaigns.find((c) => c.id === effectiveCampaignId) ?? null;
  const effectiveEntries = sandboxMode
    ? effectiveCampaignId
      ? sandboxData.entriesByCampaign[effectiveCampaignId] ?? []
      : []
    : entries;
  const effectiveDraws = sandboxMode
    ? effectiveCampaignId
      ? sandboxData.drawsByCampaign[effectiveCampaignId] ?? []
      : []
    : draws;
  const effectiveCampaignsLoading = sandboxMode ? false : campaignsLoading;
  const effectiveEntriesLoading = sandboxMode ? false : entriesLoading;

  const enterSandbox = () => {
    const fresh = buildSampleSandboxData();
    setSandboxData(fresh);
    setSandboxMode(true);
    setActiveCampaignId(fresh.campaigns[0].id);
    setActiveView('overview');
    setShowLanding(false);
    setPreviewingPublic(false);
    setRuntimeError(null);
  };

  const navigateView = (next: WorkspaceView) => {
    setActiveView((prev) => {
      if (prev === next) return prev;
      setViewHistory((hist) => [...hist.slice(-15), prev]);
      return next;
    });
  };

  const handleBack = () => {
    if (viewHistory.length > 0) {
      const prev = viewHistory[viewHistory.length - 1];
      setViewHistory((hist) => hist.slice(0, -1));
      setActiveView(prev);
      return;
    }
    if (activeView !== 'overview') {
      setActiveView('overview');
      return;
    }
    handleGoHome();
  };

  const backLabel =
    viewHistory.length > 0
      ? 'Back to previous page'
      : activeView !== 'overview'
      ? 'Back to Analytics'
      : 'Back to landing page';

  const handleGoHome = () => {
    setShowLanding(true);
    setPreviewingPublic(false);
    setMobileMenuOpen(false);
    if (verifyCode || publicEntryId) {
      const url = new URL(window.location.href);
      if (verifyCode) {
        setVerifyCode(null);
        setVerifyRecord(null);
        setVerifyError(null);
        url.searchParams.delete('verify');
      }
      if (publicEntryId) {
        setPublicEntryId(null);
        setPublicCampaign(null);
        setPublicError(null);
        url.searchParams.delete('entry');
      }
      window.history.replaceState({}, '', url.toString());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitSandbox = () => {
    setSandboxMode(false);
    setActiveCampaignId(null);
    setPreviewingPublic(false);
    setActiveView('overview');
    const url = new URL(window.location.href);
    if (url.searchParams.has('demo')) {
      url.searchParams.delete('demo');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const resetSandbox = () => {
    const fresh = buildSampleSandboxData();
    setSandboxData(fresh);
    setActiveCampaignId(fresh.campaigns[0].id);
    setFairnessConfig(DEFAULT_FAIRNESS_CONFIG);
  };

  const handleUpdateFairnessConfig = (next: FairnessConfig) => {
    setFairnessConfig(next);
    if (effectiveCampaignId) {
      saveFairnessConfig(effectiveCampaignId, next);
    }
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setShowLanding(false);
      setSandboxMode(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveCampaignId(null);
    setPreviewingPublic(false);
    setRuntimeError(null);
  };

  const handleSeedSample = async () => {
    if (!uid) return;
    setSeeding(true);
    setRuntimeError(null);
    try {
      const id = await seedSampleCampaign(uid);
      setActiveCampaignId(id);
      setActiveView('overview');
    } catch (err) {
      setRuntimeError(err instanceof Error ? err.message : 'Unable to load sample campaign.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveCampaign = async (data: {
    title: string;
    prizeTitle: string;
    description: string;
    status: Campaign['status'];
    drawTemplate: DrawTemplate;
    socialPlatform: Campaign['socialPlatform'];
    triggerKeyword: string;
    requireTag: boolean;
    endsAt: string;
    brandName?: string;
  }) => {
    if (sandboxMode) {
      const nowTs = Timestamp.fromDate(new Date());
      if (editingCampaign) {
        setSandboxData((prev) => ({
          ...prev,
          campaigns: prev.campaigns.map((c) =>
            c.id === editingCampaign.id
              ? {
                  ...c,
                  title: data.title,
                  prizeTitle: data.prizeTitle,
                  description: data.description,
                  status: data.status,
                  drawTemplate: data.drawTemplate,
                  socialPlatform: data.socialPlatform,
                  triggerKeyword: data.triggerKeyword,
                  requireTag: data.requireTag,
                  endsAt: data.endsAt,
                  updatedAt: nowTs,
                }
              : c
          ),
        }));
      } else {
        const newId = makeId('demo-cmp');
        const created: Campaign = {
          id: newId,
          ownerId: SANDBOX_OWNER_ID,
          title: data.title,
          prizeTitle: data.prizeTitle,
          description: data.description,
          status: data.status,
          drawTemplate: data.drawTemplate,
          socialPlatform: data.socialPlatform,
          triggerKeyword: data.triggerKeyword,
          requireTag: data.requireTag,
          endsAt: data.endsAt,
          brandKit: {
            ...DEFAULT_BRAND_KIT,
            brandName: data.brandName || 'Your Brand',
            bannerUrl: ASSETS.heroStudio,
          },
          customFields: [],
          createdAt: nowTs,
          updatedAt: nowTs,
        };
        setSandboxData((prev) => ({
          ...prev,
          campaigns: [created, ...prev.campaigns],
          entriesByCampaign: { ...prev.entriesByCampaign, [newId]: [] },
          drawsByCampaign: { ...prev.drawsByCampaign, [newId]: [] },
        }));
        setActiveCampaignId(newId);
        setActiveView('overview');
      }
      return;
    }

    if (!uid) return;
    if (editingCampaign) {
      await updateCampaignDetails(editingCampaign.id, {
        title: data.title,
        prizeTitle: data.prizeTitle,
        description: data.description,
        status: data.status,
        drawTemplate: data.drawTemplate,
        socialPlatform: data.socialPlatform,
        triggerKeyword: data.triggerKeyword,
        requireTag: data.requireTag,
        endsAt: data.endsAt,
      });
    } else {
      const id = await createCampaign(uid, {
        title: data.title,
        prizeTitle: data.prizeTitle,
        description: data.description,
        status: data.status,
        drawTemplate: data.drawTemplate,
        socialPlatform: data.socialPlatform,
        triggerKeyword: data.triggerKeyword,
        requireTag: data.requireTag,
        endsAt: data.endsAt,
        brandKit: {
          ...DEFAULT_BRAND_KIT,
          brandName: data.brandName || effectiveWorkspace?.name || 'Your Brand',
          bannerUrl: ASSETS.heroStudio,
        },
        customFields: [],
        workspaceId: activeWorkspaceId ?? undefined,
      });
      setActiveCampaignId(id);
      setActiveView('overview');
    }
  };

  const handleImportSocial = async (items: ParsedSocialComment[]): Promise<number> => {
    if (!activeCampaign) return 0;
    if (sandboxMode) {
      const nowTs = Timestamp.fromDate(new Date());
      const created: Entry[] = items.map((item) => ({
        id: makeId('demo-ent'),
        campaignId: activeCampaign.id,
        ownerId: SANDBOX_OWNER_ID,
        channel: 'social',
        platform: item.platform,
        displayName: item.displayName,
        email: '',
        handle: item.handle,
        commentText: item.commentText,
        ageGroup: 'unspecified',
        gender: 'unspecified',
        region: 'Unspecified',
        primaryInterest: item.primaryInterest,
        motivation: item.motivation,
        discoverySource: 'Feed Post',
        sentiment: item.sentiment,
        qualified: item.qualified,
        isWinner: false,
        customAnswers: {},
        createdAt: nowTs,
      }));
      setSandboxData((prev) => ({
        ...prev,
        entriesByCampaign: {
          ...prev.entriesByCampaign,
          [activeCampaign.id]: [...created, ...(prev.entriesByCampaign[activeCampaign.id] ?? [])],
        },
      }));
      return created.length;
    }

    if (!uid) return 0;
    return batchCreateEntries(
      activeCampaign.id,
      items.map((item) => ({
        ownerId: uid,
        channel: 'social',
        platform: item.platform,
        displayName: item.displayName,
        email: '',
        handle: item.handle,
        commentText: item.commentText,
        ageGroup: 'unspecified',
        gender: 'unspecified',
        region: 'Unspecified',
        primaryInterest: item.primaryInterest,
        motivation: item.motivation,
        discoverySource: 'Feed Post',
        sentiment: item.sentiment,
        qualified: item.qualified,
        isWinner: false,
        customAnswers: {},
      }))
    );
  };

  // --- Route 1: Public Draw Verification Certificate (?verify=<code>) ---
  if (verifyCode) {
    if (verifyLoading) {
      return (
        <div className="min-h-screen bg-[#F2F3F0] flex items-center justify-center p-6">
          <p className="text-sm text-[#6A737A]">Checking verification record...</p>
        </div>
      );
    }
    if (verifyError || !verifyRecord) {
      return (
        <div className="min-h-screen bg-[#F2F3F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full editorial-frame p-8 text-center">
            <h1 className="font-display text-lg font-semibold text-[#121619] mb-2">
              Verification unavailable
            </h1>
            <p className="text-sm text-[#4B555C]">{verifyError}</p>
          </div>
        </div>
      );
    }
    return <PublicVerificationPage record={verifyRecord} onGoHome={handleGoHome} />;
  }

  // --- Route 2: Direct Public Entry Portal (?entry=<campaignId>) ---
  if (publicEntryId) {
    if (publicLoading) {
      return (
        <div className="min-h-screen bg-[#F2F3F0] flex items-center justify-center p-6">
          <p className="text-sm text-[#6A737A]">Loading giveaway entry form...</p>
        </div>
      );
    }
    if (publicError || !publicCampaign) {
      return (
        <div className="min-h-screen bg-[#F2F3F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full editorial-frame p-8 text-center">
            <h1 className="font-display text-lg font-semibold text-[#121619] mb-2">
              Giveaway unavailable
            </h1>
            <p className="text-sm text-[#4B555C]">{publicError}</p>
          </div>
        </div>
      );
    }
    return <PublicEntryPortal campaign={publicCampaign} onGoHome={handleGoHome} />;
  }

  if (!sandboxMode && !authReady) {
    return (
      <div className="min-h-screen bg-[#F2F3F0] flex items-center justify-center">
        <p className="text-sm text-[#6A737A]">Starting workspace...</p>
      </div>
    );
  }

  if (showLanding || (!sandboxMode && !user)) {
    return (
      <SignInScreen
        onSignIn={async () => {
          if (user) {
            setSandboxMode(false);
            setShowLanding(false);
          } else {
            await handleSignIn();
          }
        }}
        onOpenSandbox={() => {
          if (sandboxMode) {
            setShowLanding(false);
          } else {
            enterSandbox();
          }
        }}
        onBackToWorkspace={sandboxMode || user ? () => setShowLanding(false) : undefined}
        authError={authError}
      />
    );
  }

  // First-time live sign-in: prompt user to name their business workspace (or accept a team invite)
  if (!sandboxMode && user && workspacesLoaded && workspaces.length === 0) {
    return (
      <WorkspaceOnboardingScreen
        userEmail={user.email || ''}
        userName={user.displayName || ''}
        pendingInvites={incomingInvites}
        onCreateWorkspace={async (name: string, businessType: BusinessType) => {
          const ws = await createWorkspace(
            {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || user.email?.split('@')[0] || 'Owner',
            },
            name,
            businessType
          );
          setWorkspaces([ws]);
          setActiveWorkspaceId(ws.id);
        }}
        onAcceptInvite={async (invite) => {
          await acceptWorkspaceInvite(invite, {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email?.split('@')[0] || 'Member',
          });
          setActiveWorkspaceId(invite.workspaceId);
        }}
        onSignOut={handleSignOut}
        onGoHome={handleGoHome}
      />
    );
  }

  if (previewingPublic && activeCampaign) {
    return (
      <PublicEntryPortal
        campaign={activeCampaign}
        onBackToAdmin={() => setPreviewingPublic(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F2F3F0] text-[#121619]">
      <Sidebar
        activeView={activeView}
        onSelectView={navigateView}
        campaigns={effectiveCampaigns}
        activeCampaignId={effectiveCampaignId}
        onSelectCampaign={(id) => setActiveCampaignId(id)}
        onNewCampaign={() => {
          setEditingCampaign(null);
          setCampaignModalOpen(true);
        }}
        onSignOut={handleSignOut}
        user={user}
        workspaceName={effectiveWorkspace?.name}
        isSandbox={sandboxMode}
        onEnterSandbox={enterSandbox}
        onExitSandbox={exitSandbox}
        onGoHome={handleGoHome}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          activeCampaign={activeCampaign}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onBack={handleBack}
          backLabel={backLabel}
          onNewCampaign={() => {
            setEditingCampaign(null);
            setCampaignModalOpen(true);
          }}
          onEditCampaign={() => {
            if (!activeCampaign) return;
            setEditingCampaign(activeCampaign);
            setCampaignModalOpen(true);
          }}
          onPreviewEntryForm={() => setPreviewingPublic(true)}
        />

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {sandboxMode && (
            <div className="mb-6 bg-white/90 border border-[#E4E6E1] rounded-2xl px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#4B555C] leading-relaxed">
                <span className="font-semibold text-[#121619]">Sample preview</span> ·{' '}
                {effectiveWorkspace?.name || 'Northline Studio Co.'} with{' '}
                {sandboxData.campaigns.length} campaigns and{' '}
                {Object.values(sandboxData.entriesByCampaign).reduce(
                  (sum, list) => sum + list.length,
                  0
                )}{' '}
                entries. Changes stay local in this browser.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={resetSandbox}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#121619] bg-[#F2F3F0] hover:bg-[#E7E9E4] rounded-full transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset sample
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (user) {
                      exitSandbox();
                    } else {
                      exitSandbox();
                      await handleSignIn();
                    }
                  }}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {user ? 'Back to live workspace' : 'Sign in for live sync'}
                </button>
              </div>
            </div>
          )}

          {runtimeError && (
            <div className="mb-6 bg-red-50/90 border border-red-200 rounded-2xl px-5 py-3 flex items-center justify-between gap-3">
              <p className="text-xs text-red-800 break-words">
                {runtimeError.includes('Quota exceeded')
                  ? 'Daily Firestore quota exceeded. Quota resets at midnight Pacific.'
                  : 'Sync issue detected. Check your connection or campaign permissions.'}
              </p>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                className="text-xs font-medium text-red-700 hover:underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {effectiveCampaignsLoading ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-12 w-72 bg-white border border-[#E4E6E1] rounded-2xl" />
              <div className="h-64 bg-white border border-[#E4E6E1] rounded-2xl" />
            </div>
          ) : !activeCampaign ? (
            <div className="editorial-frame p-10 lg:p-14 text-center max-w-2xl mx-auto mt-8">
              <img
                src={ASSETS.prizeBundle}
                alt="Minimalist launch giveaway prize box"
                referrerPolicy="no-referrer"
                className="w-48 h-36 object-cover rounded-2xl mx-auto mb-6 border border-[#E4E6E1]"
              />
              <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-[#121619] mb-2">
                Launch your first <span className="font-editorial italic text-[1.12em]">campaign</span>
              </h1>
              <p className="text-sm text-[#4B555C] leading-relaxed max-w-md mx-auto mb-8">
                Create a custom campaign from scratch, or load a sample giveaway with 8 mixed social
                and web form entries to preview analytics, anti-fraud checks, and all three draw
                templates immediately.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCampaign(null);
                    setCampaignModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create Campaign
                </button>
                <button
                  type="button"
                  onClick={handleSeedSample}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#121619] bg-[#F2F3F0] hover:bg-[#E7E9E4] rounded-full disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#1E4652]" />
                  {seeding ? 'Loading sample...' : 'Load Sample Campaign'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeView === 'overview' && (
                <OverviewDashboard
                  campaign={activeCampaign}
                  entries={effectiveEntries}
                  draws={effectiveDraws}
                  fairnessConfig={fairnessConfig}
                  loading={effectiveEntriesLoading}
                  onNavigate={navigateView}
                  onOpenImport={() => {
                    navigateView('entries');
                    setImportDrawerOpen(true);
                  }}
                />
              )}
              {activeView === 'entries' && (
                <EntriesView
                  campaign={activeCampaign}
                  entries={effectiveEntries}
                  fairnessConfig={fairnessConfig}
                  onUpdateFairnessConfig={handleUpdateFairnessConfig}
                  importDrawerOpen={importDrawerOpen}
                  onSetImportDrawerOpen={setImportDrawerOpen}
                  onToggleQualified={async (entryId, nextVal) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        entriesByCampaign: {
                          ...prev.entriesByCampaign,
                          [activeCampaign.id]: (prev.entriesByCampaign[activeCampaign.id] ?? []).map((e) =>
                            e.id === entryId ? { ...e, qualified: nextVal } : e
                          ),
                        },
                      }));
                      return;
                    }
                    await updateEntryQualification(activeCampaign.id, entryId, nextVal);
                  }}
                  onBulkFlagRiskEntries={async (entryIds) => {
                    if (sandboxMode) {
                      const setIds = new Set(entryIds);
                      setSandboxData((prev) => ({
                        ...prev,
                        entriesByCampaign: {
                          ...prev.entriesByCampaign,
                          [activeCampaign.id]: (prev.entriesByCampaign[activeCampaign.id] ?? []).map((e) =>
                            setIds.has(e.id) ? { ...e, qualified: false } : e
                          ),
                        },
                      }));
                      return entryIds.length;
                    }
                    return batchUpdateEntryQualification(activeCampaign.id, entryIds, false);
                  }}
                  onDeleteEntry={async (entryId) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        entriesByCampaign: {
                          ...prev.entriesByCampaign,
                          [activeCampaign.id]: (prev.entriesByCampaign[activeCampaign.id] ?? []).filter(
                            (e) => e.id !== entryId
                          ),
                        },
                      }));
                      return;
                    }
                    await deleteEntry(activeCampaign.id, entryId);
                  }}
                  onImportSocial={handleImportSocial}
                  onAddManualEntry={async (data) => {
                    if (sandboxMode) {
                      const newEntry: Entry = {
                        ...data,
                        id: makeId('demo-ent'),
                        campaignId: activeCampaign.id,
                        ownerId: SANDBOX_OWNER_ID,
                        createdAt: Timestamp.fromDate(new Date()),
                      };
                      setSandboxData((prev) => ({
                        ...prev,
                        entriesByCampaign: {
                          ...prev.entriesByCampaign,
                          [activeCampaign.id]: [newEntry, ...(prev.entriesByCampaign[activeCampaign.id] ?? [])],
                        },
                      }));
                      return;
                    }
                    if (!uid) return;
                    await createEntry(activeCampaign.id, { ...data, ownerId: uid });
                  }}
                />
              )}
              {activeView === 'studio' && (
                <SelectionStudio
                  key={activeCampaign.id}
                  campaign={activeCampaign}
                  entries={effectiveEntries}
                  draws={effectiveDraws}
                  fairnessConfig={fairnessConfig}
                  onChangeDefaultTemplate={async (tpl) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        campaigns: prev.campaigns.map((c) =>
                          c.id === activeCampaign.id ? { ...c, drawTemplate: tpl } : c
                        ),
                      }));
                      return;
                    }
                    await updateCampaignTemplate(activeCampaign.id, tpl);
                  }}
                  onRecordWinner={async (winner, tpl, poolSize, weightedPoolSize, drawRole: DrawRole) => {
                    if (sandboxMode) {
                      const code = `DEMO-${makeVerificationCode().slice(0, 8)}`;
                      const nowTs = Timestamp.fromDate(new Date());
                      const drawRec: DrawRecord = {
                        id: makeId('demo-drw'),
                        campaignId: activeCampaign.id,
                        ownerId: SANDBOX_OWNER_ID,
                        entryId: winner.id,
                        winnerName: winner.displayName,
                        winnerHandle: winner.handle,
                        winnerChannel: winner.channel,
                        winnerPlatform: winner.platform,
                        templateUsed: tpl,
                        prizeTitle: activeCampaign.prizeTitle,
                        poolSize,
                        verificationCode: code,
                        drawRole,
                        drawnAt: nowTs,
                      };
                      const verifyRec: PublicVerification = {
                        id: code,
                        ownerId: SANDBOX_OWNER_ID,
                        campaignId: activeCampaign.id,
                        verificationCode: code,
                        brandName: activeCampaign.brandKit.brandName,
                        primaryColor: activeCampaign.brandKit.primaryColor,
                        campaignTitle: activeCampaign.title,
                        prizeTitle: activeCampaign.prizeTitle,
                        winnerName: winner.displayName,
                        winnerHandle: winner.handle,
                        winnerPlatform: winner.platform,
                        templateUsed: tpl,
                        drawRole,
                        poolSize,
                        weightedPoolSize,
                        drawnAt: nowTs,
                      };
                      setSandboxData((prev) => ({
                        ...prev,
                        entriesByCampaign: {
                          ...prev.entriesByCampaign,
                          [activeCampaign.id]: (prev.entriesByCampaign[activeCampaign.id] ?? []).map((e) =>
                            e.id === winner.id ? { ...e, isWinner: true } : e
                          ),
                        },
                        drawsByCampaign: {
                          ...prev.drawsByCampaign,
                          [activeCampaign.id]: [drawRec, ...(prev.drawsByCampaign[activeCampaign.id] ?? [])],
                        },
                        verificationsByCode: {
                          ...prev.verificationsByCode,
                          [code]: verifyRec,
                        },
                      }));
                      return drawRec;
                    }
                    return recordDrawWinner(
                      activeCampaign,
                      winner,
                      tpl,
                      poolSize,
                      weightedPoolSize,
                      drawRole
                    );
                  }}
                  onNavigate={navigateView}
                />
              )}
              {activeView === 'brand' && (
                <BrandStudio
                  key={activeCampaign.id}
                  campaign={activeCampaign}
                  entries={effectiveEntries}
                  savedKits={effectiveBrandKits}
                  onSaveBrandKit={async (kit: BrandKit) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        campaigns: prev.campaigns.map((c) =>
                          c.id === activeCampaign.id ? { ...c, brandKit: kit } : c
                        ),
                      }));
                      return;
                    }
                    await updateCampaignBrandKit(activeCampaign.id, kit);
                  }}
                  onSaveKitToLibrary={async (name: string, kit: BrandKit) => {
                    if (sandboxMode) {
                      const created: SavedBrandKit = {
                        id: makeId('demo-kit'),
                        ownerId: SANDBOX_OWNER_ID,
                        name,
                        brandKit: kit,
                        createdAt: Timestamp.fromDate(new Date()),
                      };
                      setSandboxData((prev) => ({
                        ...prev,
                        savedBrandKits: [created, ...prev.savedBrandKits],
                      }));
                      return;
                    }
                    if (!uid) return;
                    await saveBrandKitToLibrary(uid, name, kit);
                  }}
                  onDeleteSavedKit={async (kitId: string) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        savedBrandKits: prev.savedBrandKits.filter((k) => k.id !== kitId),
                      }));
                      return;
                    }
                    await deleteSavedBrandKit(kitId);
                  }}
                />
              )}
              {activeView === 'workflows' && (
                <WorkflowsView
                  activeCampaign={activeCampaign}
                  entries={effectiveEntries}
                  onNavigate={navigateView}
                  onLaunchPlaybook={async (pb: WorkflowPlaybook) => {
                    if (sandboxMode) {
                      const newId = makeId('demo-wf');
                      const nowTs = Timestamp.fromDate(new Date());
                      const created: Campaign = {
                        id: newId,
                        ownerId: SANDBOX_OWNER_ID,
                        title: pb.defaultTitle,
                        prizeTitle: pb.defaultPrize,
                        description: pb.defaultDescription,
                        status: 'active',
                        drawTemplate: pb.defaultTemplate,
                        socialPlatform: pb.defaultPlatform,
                        triggerKeyword: pb.defaultKeyword,
                        requireTag: pb.id === 'giveaway',
                        endsAt: '2027-02-28',
                        workflowType: pb.id,
                        brandKit: {
                          ...DEFAULT_BRAND_KIT,
                          brandName: effectiveWorkspace?.name || 'Northline Goods',
                          bannerUrl: ASSETS.heroStudio,
                        },
                        customFields: pb.customFields,
                        createdAt: nowTs,
                        updatedAt: nowTs,
                      };
                      setSandboxData((prev) => ({
                        ...prev,
                        campaigns: [created, ...prev.campaigns],
                        entriesByCampaign: { ...prev.entriesByCampaign, [newId]: [] },
                        drawsByCampaign: { ...prev.drawsByCampaign, [newId]: [] },
                      }));
                      setActiveCampaignId(newId);
                      setActiveView('forms');
                      return;
                    }
                    if (!uid) return;
                    const id = await createCampaign(uid, {
                      title: pb.defaultTitle,
                      prizeTitle: pb.defaultPrize,
                      description: pb.defaultDescription,
                      status: 'active',
                      drawTemplate: pb.defaultTemplate,
                      socialPlatform: pb.defaultPlatform,
                      triggerKeyword: pb.defaultKeyword,
                      requireTag: pb.id === 'giveaway',
                      endsAt: '2027-02-28',
                      brandKit: {
                        ...DEFAULT_BRAND_KIT,
                        brandName: effectiveWorkspace?.name || 'Your Brand',
                        bannerUrl: ASSETS.heroStudio,
                      },
                      customFields: pb.customFields,
                      workflowType: pb.id,
                      workspaceId: activeWorkspaceId ?? undefined,
                    });
                    setActiveCampaignId(id);
                    setActiveView('forms');
                  }}
                  onAppendFields={async (fields: CustomFieldDef[]) => {
                    if (!activeCampaign) return;
                    const existingIds = new Set(activeCampaign.customFields.map((f) => f.id));
                    const merged = [
                      ...activeCampaign.customFields,
                      ...fields.filter((f) => !existingIds.has(f.id)),
                    ].slice(0, 8);
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        campaigns: prev.campaigns.map((c) =>
                          c.id === activeCampaign.id ? { ...c, customFields: merged } : c
                        ),
                      }));
                      return;
                    }
                    await updateCampaignCustomFields(activeCampaign.id, merged);
                  }}
                  onUpdateScouting={async (
                    entryId: string,
                    tier: CreatorTier,
                    status: ScoutingStatus,
                    score: number
                  ) => {
                    if (!activeCampaign) return;
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        entriesByCampaign: {
                          ...prev.entriesByCampaign,
                          [activeCampaign.id]: (prev.entriesByCampaign[activeCampaign.id] ?? []).map((e) =>
                            e.id === entryId
                              ? { ...e, scoutingTier: tier, scoutingStatus: status, scoutingScore: score }
                              : e
                          ),
                        },
                      }));
                      return;
                    }
                    await updateEntryScouting(activeCampaign.id, entryId, tier, status, score);
                  }}
                />
              )}
              {activeView === 'team' && effectiveWorkspace && (
                <TeamWorkspaceView
                  workspace={effectiveWorkspace}
                  members={effectiveMembers}
                  pendingInvites={effectivePendingInvites}
                  currentUid={sandboxMode ? SANDBOX_OWNER_ID : uid || ''}
                  currentRole={currentMemberRole}
                  isSandbox={sandboxMode}
                  onUpdateWorkspace={async (name: string, businessType: BusinessType) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        workspace: { ...prev.workspace, name, businessType },
                      }));
                      return;
                    }
                    await updateWorkspaceDetails(effectiveWorkspace.id, name, businessType);
                  }}
                  onInviteMember={async (email: string, role: Exclude<WorkspaceRole, 'owner'>) => {
                    if (sandboxMode) {
                      const inv: WorkspaceInvite = {
                        id: makeId('demo-inv'),
                        workspaceId: effectiveWorkspace.id,
                        workspaceName: effectiveWorkspace.name,
                        email,
                        role,
                        invitedByUid: SANDBOX_OWNER_ID,
                        status: 'pending',
                        createdAt: Timestamp.fromDate(new Date()),
                      };
                      setSandboxData((prev) => ({
                        ...prev,
                        pendingInvites: [inv, ...prev.pendingInvites],
                      }));
                      return inv;
                    }
                    return createWorkspaceInvite(effectiveWorkspace, uid || '', email, role);
                  }}
                  onUpdateMemberRole={async (
                    memberUid: string,
                    role: Exclude<WorkspaceRole, 'owner'>
                  ) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        members: prev.members.map((m) =>
                          m.uid === memberUid ? { ...m, role } : m
                        ),
                      }));
                      return;
                    }
                    await updateMemberRole(effectiveWorkspace.id, memberUid, role);
                  }}
                  onRemoveMember={async (memberUid: string) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        members: prev.members.filter((m) => m.uid !== memberUid),
                      }));
                      return;
                    }
                    await removeWorkspaceMember(effectiveWorkspace.id, memberUid);
                  }}
                  onRevokeInvite={async (inviteId: string) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        pendingInvites: prev.pendingInvites.filter((i) => i.id !== inviteId),
                      }));
                      return;
                    }
                    await revokeWorkspaceInvite(inviteId);
                  }}
                />
              )}
              {activeView === 'forms' && (
                <FormBuilder
                  key={activeCampaign.id}
                  campaign={activeCampaign}
                  onSaveFields={async (fields: CustomFieldDef[]) => {
                    if (sandboxMode) {
                      setSandboxData((prev) => ({
                        ...prev,
                        campaigns: prev.campaigns.map((c) =>
                          c.id === activeCampaign.id ? { ...c, customFields: fields } : c
                        ),
                      }));
                      return;
                    }
                    await updateCampaignCustomFields(activeCampaign.id, fields);
                  }}
                  onOpenLivePortal={() => setPreviewingPublic(true)}
                />
              )}
            </>
          )}
        </main>
      </div>

      <CampaignModal
        open={campaignModalOpen}
        editingCampaign={editingCampaign}
        onClose={() => setCampaignModalOpen(false)}
        onSave={handleSaveCampaign}
        onDelete={async (id) => {
          if (sandboxMode) {
            setSandboxData((prev) => ({
              ...prev,
              campaigns: prev.campaigns.filter((c) => c.id !== id),
            }));
            setActiveCampaignId((prev) => (prev === id ? null : prev));
            return;
          }
          await deleteCampaign(id);
          setActiveCampaignId((prev) => (prev === id ? null : prev));
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
