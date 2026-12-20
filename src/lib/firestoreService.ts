import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  BrandKit,
  BusinessType,
  Campaign,
  CampaignStatus,
  CreatorTier,
  CustomFieldDef,
  DrawRecord,
  DrawRole,
  DrawTemplate,
  Entry,
  PublicVerification,
  SavedBrandKit,
  ScoutingStatus,
  SocialPlatform,
  WorkflowType,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from '../types';

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function makeVerificationCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'RF-';
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function normalizeBrandKit(brandKit: BrandKit) {
  return {
    brandName: brandKit.brandName.trim().slice(0, 60) || 'Brand',
    primaryColor: brandKit.primaryColor.slice(0, 24),
    secondaryColor: brandKit.secondaryColor.slice(0, 24),
    accentColor: brandKit.accentColor.slice(0, 24),
    surfaceColor: brandKit.surfaceColor.slice(0, 24),
    logoUrl: brandKit.logoUrl.slice(0, 500),
    bannerUrl: brandKit.bannerUrl.slice(0, 500),
    tagline: brandKit.tagline.slice(0, 120),
    foilStyle: brandKit.foilStyle,
    backgroundPattern: brandKit.backgroundPattern,
    fontFamily: brandKit.fontFamily || 'jakarta',
  };
}

export function subscribeWorkspaces(
  uid: string,
  onData: (workspaces: Workspace[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'workspaces';
  const q = query(collection(db, path), where('memberUids', 'array-contains', uid), limit(20));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Workspace[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Workspace, 'id'>),
      }));
      list.sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function createWorkspace(
  owner: { uid: string; email: string; displayName: string },
  name: string,
  businessType: BusinessType
): Promise<Workspace> {
  const workspaceId = makeId('ws');
  const cleanName = name.trim().slice(0, 60) || 'My Business';
  const batch = writeBatch(db);
  const wsRef = doc(db, 'workspaces', workspaceId);
  const memberRef = doc(db, 'workspaces', workspaceId, 'members', owner.uid);

  batch.set(wsRef, {
    name: cleanName,
    businessType,
    ownerId: owner.uid,
    memberUids: [owner.uid],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(memberRef, {
    workspaceId,
    uid: owner.uid,
    email: owner.email.trim().toLowerCase().slice(0, 160),
    displayName: owner.displayName.trim().slice(0, 80) || 'Workspace Owner',
    role: 'owner',
    joinedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      id: workspaceId,
      name: cleanName,
      businessType,
      ownerId: owner.uid,
      memberUids: [owner.uid],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}`);
  }
}

export async function updateWorkspaceDetails(
  workspaceId: string,
  name: string,
  businessType: BusinessType
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      name: name.trim().slice(0, 60) || 'My Business',
      businessType,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeWorkspaceMembers(
  workspaceId: string,
  onData: (members: WorkspaceMember[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `workspaces/${workspaceId}/members`;
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: WorkspaceMember[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<WorkspaceMember, 'id'>),
      }));
      const rank: Record<WorkspaceRole, number> = { owner: 0, admin: 1, editor: 2, analyst: 3 };
      list.sort((a, b) => rank[a.role] - rank[b.role]);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function updateMemberRole(
  workspaceId: string,
  memberUid: string,
  role: Exclude<WorkspaceRole, 'owner'>
): Promise<void> {
  const path = `workspaces/${workspaceId}/members/${memberUid}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'members', memberUid), { role });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeWorkspaceMember(
  workspaceId: string,
  memberUid: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/members/${memberUid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'workspaces', workspaceId, 'members', memberUid));
    batch.update(doc(db, 'workspaces', workspaceId), {
      memberUids: arrayRemove(memberUid),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePendingInvitesForEmail(
  email: string,
  onData: (invites: WorkspaceInvite[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const cleanEmail = email.trim().toLowerCase();
  const path = 'workspaceInvites';
  const q = query(collection(db, path), where('email', '==', cleanEmail), limit(20));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: WorkspaceInvite[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WorkspaceInvite, 'id'>),
        }))
        .filter((inv) => inv.status === 'pending');
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export function subscribeWorkspaceInvitesBySender(
  invitedByUid: string,
  workspaceId: string,
  onData: (invites: WorkspaceInvite[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'workspaceInvites';
  const q = query(collection(db, path), where('invitedByUid', '==', invitedByUid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: WorkspaceInvite[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WorkspaceInvite, 'id'>),
        }))
        .filter((inv) => inv.workspaceId === workspaceId && inv.status === 'pending');
      list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function createWorkspaceInvite(
  workspace: Workspace,
  invitedByUid: string,
  email: string,
  role: Exclude<WorkspaceRole, 'owner'>
): Promise<WorkspaceInvite> {
  const inviteId = makeId('inv');
  const cleanEmail = email.trim().toLowerCase().slice(0, 160);
  const path = `workspaceInvites/${inviteId}`;
  try {
    await setDoc(doc(db, 'workspaceInvites', inviteId), {
      workspaceId: workspace.id,
      workspaceName: workspace.name.slice(0, 60),
      email: cleanEmail,
      role,
      invitedByUid,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return {
      id: inviteId,
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      email: cleanEmail,
      role,
      invitedByUid,
      status: 'pending',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptWorkspaceInvite(
  invite: WorkspaceInvite,
  user: { uid: string; email: string; displayName: string }
): Promise<void> {
  const path = `workspaces/${invite.workspaceId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'workspaces', invite.workspaceId, 'members', user.uid), {
      workspaceId: invite.workspaceId,
      uid: user.uid,
      email: user.email.trim().toLowerCase().slice(0, 160),
      displayName: user.displayName.trim().slice(0, 80) || user.email.split('@')[0] || 'Member',
      role: invite.role,
      inviteId: invite.id,
      joinedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'workspaces', invite.workspaceId), {
      memberUids: arrayUnion(user.uid),
      lastInviteId: invite.id,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'workspaceInvites', invite.id), {
      status: 'accepted',
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokeWorkspaceInvite(inviteId: string): Promise<void> {
  const path = `workspaceInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'workspaceInvites', inviteId), {
      status: 'revoked',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCampaigns(
  uid: string,
  onData: (campaigns: Campaign[]) => void,
  onError?: (err: Error) => void,
  workspaceId?: string | null
): Unsubscribe {
  const path = 'campaigns';
  const q = workspaceId
    ? query(collection(db, path), where('workspaceId', '==', workspaceId), limit(40))
    : query(collection(db, path), where('ownerId', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Campaign[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Campaign, 'id'>),
      }));
      list.sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export function subscribeSavedBrandKits(
  uid: string,
  onData: (kits: SavedBrandKit[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'brandKits';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(24));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: SavedBrandKit[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SavedBrandKit, 'id'>),
      }));
      list.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function saveBrandKitToLibrary(
  ownerId: string,
  name: string,
  brandKit: BrandKit
): Promise<string> {
  const id = makeId('kit');
  const path = `brandKits/${id}`;
  try {
    await setDoc(doc(db, 'brandKits', id), {
      ownerId,
      name: name.trim().slice(0, 60) || brandKit.brandName.slice(0, 60),
      brandKit: normalizeBrandKit(brandKit),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSavedBrandKit(kitId: string): Promise<void> {
  const path = `brandKits/${kitId}`;
  try {
    await deleteDoc(doc(db, 'brandKits', kitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeEntries(
  campaignId: string,
  uid: string,
  onData: (entries: Entry[]) => void,
  onError?: (err: Error) => void,
  isSharedWorkspace = false
): Unsubscribe {
  const path = `campaigns/${campaignId}/entries`;
  const q = isSharedWorkspace
    ? query(collection(db, path), limit(250))
    : query(collection(db, path), where('ownerId', '==', uid), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Entry[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Entry, 'id'>),
      }));
      list.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export function subscribeDraws(
  campaignId: string,
  uid: string,
  onData: (draws: DrawRecord[]) => void,
  onError?: (err: Error) => void,
  isSharedWorkspace = false
): Unsubscribe {
  const path = `campaigns/${campaignId}/draws`;
  const q = isSharedWorkspace
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: DrawRecord[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DrawRecord, 'id'>),
      }));
      list.sort((a, b) => {
        const ta = a.drawnAt?.toMillis?.() ?? 0;
        const tb = b.drawnAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function fetchPublicCampaign(campaignId: string): Promise<Campaign | null> {
  const cleanId = sanitizeId(campaignId);
  if (!cleanId) return null;
  const path = `campaigns/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'campaigns', cleanId));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<Campaign, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublicVerification(code: string): Promise<PublicVerification | null> {
  const clean = sanitizeId(code.toUpperCase());
  if (!clean) return null;
  const path = `verifications/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'verifications', clean));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<PublicVerification, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCampaign(
  ownerId: string,
  payload: {
    title: string;
    prizeTitle: string;
    description: string;
    status: CampaignStatus;
    drawTemplate: DrawTemplate;
    socialPlatform: SocialPlatform;
    triggerKeyword: string;
    requireTag: boolean;
    endsAt: string;
    brandKit: BrandKit;
    customFields: CustomFieldDef[];
    workflowType?: WorkflowType;
    workspaceId?: string;
  }
): Promise<string> {
  const id = makeId('cmp');
  const path = `campaigns/${id}`;
  const docData: Record<string, unknown> = {
    ownerId,
    title: payload.title.trim().slice(0, 120),
    prizeTitle: payload.prizeTitle.trim().slice(0, 140),
    description: payload.description.trim().slice(0, 600),
    status: payload.status,
    drawTemplate: payload.drawTemplate,
    socialPlatform: payload.socialPlatform,
    triggerKeyword: payload.triggerKeyword.trim().slice(0, 60) || '#Giveaway',
    requireTag: payload.requireTag,
    endsAt: payload.endsAt.slice(0, 40),
    brandKit: normalizeBrandKit(payload.brandKit),
    customFields: payload.customFields.slice(0, 8),
    workflowType: payload.workflowType || 'giveaway',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (payload.workspaceId) docData.workspaceId = payload.workspaceId;
  try {
    await setDoc(doc(db, 'campaigns', id), docData);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCampaignDetails(
  campaignId: string,
  updates: {
    title: string;
    prizeTitle: string;
    description: string;
    status: CampaignStatus;
    drawTemplate: DrawTemplate;
    socialPlatform: SocialPlatform;
    triggerKeyword: string;
    requireTag: boolean;
    endsAt: string;
  }
): Promise<void> {
  const path = `campaigns/${campaignId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId), {
      title: updates.title.trim().slice(0, 120),
      prizeTitle: updates.prizeTitle.trim().slice(0, 140),
      description: updates.description.trim().slice(0, 600),
      status: updates.status,
      drawTemplate: updates.drawTemplate,
      socialPlatform: updates.socialPlatform,
      triggerKeyword: updates.triggerKeyword.trim().slice(0, 60) || '#Giveaway',
      requireTag: updates.requireTag,
      endsAt: updates.endsAt.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCampaignTemplate(campaignId: string, drawTemplate: DrawTemplate): Promise<void> {
  const path = `campaigns/${campaignId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId), {
      drawTemplate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCampaignBrandKit(campaignId: string, brandKit: BrandKit): Promise<void> {
  const path = `campaigns/${campaignId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId), {
      brandKit: normalizeBrandKit(brandKit),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCampaignCustomFields(
  campaignId: string,
  customFields: CustomFieldDef[]
): Promise<void> {
  const path = `campaigns/${campaignId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId), {
      customFields: customFields.slice(0, 8),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampaign(campaignId: string): Promise<void> {
  const path = `campaigns/${campaignId}`;
  try {
    await deleteDoc(doc(db, 'campaigns', campaignId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createEntry(
  campaignId: string,
  entryData: Omit<Entry, 'id' | 'campaignId' | 'createdAt'>
): Promise<string> {
  const id = makeId('ent');
  const path = `campaigns/${campaignId}/entries/${id}`;
  const trimmedAnswers: Record<string, string> = {};
  Object.entries(entryData.customAnswers || {})
    .slice(0, 8)
    .forEach(([k, v]) => {
      trimmedAnswers[k.slice(0, 60)] = String(v).slice(0, 240);
    });

  try {
    await setDoc(doc(db, 'campaigns', campaignId, 'entries', id), {
      ownerId: entryData.ownerId,
      campaignId,
      channel: entryData.channel,
      platform: entryData.platform,
      displayName: entryData.displayName.trim().slice(0, 80) || 'Participant',
      email: entryData.email.trim().slice(0, 160),
      handle: entryData.handle.trim().slice(0, 64),
      commentText: entryData.commentText.trim().slice(0, 500),
      ageGroup: entryData.ageGroup,
      gender: entryData.gender,
      region: entryData.region,
      primaryInterest: entryData.primaryInterest.trim().slice(0, 60),
      motivation: entryData.motivation,
      discoverySource: entryData.discoverySource,
      sentiment: entryData.sentiment,
      qualified: entryData.qualified,
      isWinner: false,
      customAnswers: trimmedAnswers,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function batchCreateEntries(
  campaignId: string,
  entries: Omit<Entry, 'id' | 'campaignId' | 'createdAt'>[]
): Promise<number> {
  const path = `campaigns/${campaignId}/entries`;
  try {
    const batch = writeBatch(db);
    const slice = entries.slice(0, 50);
    for (const item of slice) {
      const id = makeId('soc');
      const ref = doc(db, 'campaigns', campaignId, 'entries', id);
      batch.set(ref, {
        ownerId: item.ownerId,
        campaignId,
        channel: item.channel,
        platform: item.platform,
        displayName: item.displayName.trim().slice(0, 80) || 'Social Participant',
        email: item.email.trim().slice(0, 160),
        handle: item.handle.trim().slice(0, 64),
        commentText: item.commentText.trim().slice(0, 500),
        ageGroup: item.ageGroup,
        gender: item.gender,
        region: item.region,
        primaryInterest: item.primaryInterest.trim().slice(0, 60),
        motivation: item.motivation,
        discoverySource: item.discoverySource,
        sentiment: item.sentiment,
        qualified: item.qualified,
        isWinner: false,
        customAnswers: {},
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return slice.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateEntryQualification(
  campaignId: string,
  entryId: string,
  qualified: boolean
): Promise<void> {
  const path = `campaigns/${campaignId}/entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId, 'entries', entryId), {
      qualified,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEntryScouting(
  campaignId: string,
  entryId: string,
  scoutingTier: CreatorTier,
  scoutingStatus: ScoutingStatus,
  scoutingScore: number
): Promise<void> {
  const path = `campaigns/${campaignId}/entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId, 'entries', entryId), {
      scoutingTier,
      scoutingStatus,
      scoutingScore: Math.max(0, Math.min(5, Math.round(scoutingScore))),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function batchUpdateEntryQualification(
  campaignId: string,
  entryIds: string[],
  qualified: boolean
): Promise<number> {
  const path = `campaigns/${campaignId}/entries`;
  const slice = entryIds.slice(0, 50);
  if (slice.length === 0) return 0;
  try {
    const batch = writeBatch(db);
    for (const id of slice) {
      batch.update(doc(db, 'campaigns', campaignId, 'entries', id), { qualified });
    }
    await batch.commit();
    return slice.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEntry(campaignId: string, entryId: string): Promise<void> {
  const path = `campaigns/${campaignId}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'campaigns', campaignId, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordDrawWinner(
  campaign: Campaign,
  winner: Entry,
  templateUsed: DrawTemplate,
  poolSize: number,
  weightedPoolSize: number,
  drawRole: DrawRole = 'winner'
): Promise<DrawRecord> {
  const drawId = makeId('drw');
  const verificationCode = makeVerificationCode();
  const path = `campaigns/${campaign.id}/draws/${drawId}`;
  try {
    const batch = writeBatch(db);
    const entryRef = doc(db, 'campaigns', campaign.id, 'entries', winner.id);
    const drawRef = doc(db, 'campaigns', campaign.id, 'draws', drawId);
    const verifyRef = doc(db, 'verifications', verificationCode);

    batch.update(entryRef, { isWinner: true });
    batch.set(drawRef, {
      ownerId: campaign.ownerId,
      campaignId: campaign.id,
      entryId: winner.id,
      winnerName: winner.displayName.slice(0, 80),
      winnerHandle: winner.handle.slice(0, 64),
      winnerChannel: winner.channel,
      winnerPlatform: winner.platform,
      templateUsed,
      prizeTitle: campaign.prizeTitle.slice(0, 140),
      poolSize: Math.max(1, poolSize),
      verificationCode,
      drawRole,
      drawnAt: serverTimestamp(),
    });
    batch.set(verifyRef, {
      ownerId: campaign.ownerId,
      campaignId: campaign.id,
      verificationCode,
      brandName: campaign.brandKit.brandName.slice(0, 60) || 'Brand',
      primaryColor: campaign.brandKit.primaryColor.slice(0, 24),
      campaignTitle: campaign.title.slice(0, 120),
      prizeTitle: campaign.prizeTitle.slice(0, 140),
      winnerName: winner.displayName.slice(0, 80),
      winnerHandle: winner.handle.slice(0, 64),
      winnerPlatform: winner.platform,
      templateUsed,
      drawRole,
      poolSize: Math.max(1, poolSize),
      weightedPoolSize: Math.max(1, weightedPoolSize),
      drawnAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      id: drawId,
      ownerId: campaign.ownerId,
      campaignId: campaign.id,
      entryId: winner.id,
      winnerName: winner.displayName,
      winnerHandle: winner.handle,
      winnerChannel: winner.channel,
      winnerPlatform: winner.platform,
      templateUsed,
      prizeTitle: campaign.prizeTitle,
      poolSize,
      verificationCode,
      drawRole,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkHasAnyCampaign(uid: string): Promise<boolean> {
  const q = query(collection(db, 'campaigns'), where('ownerId', '==', uid), limit(1));
  const snap = await getDocs(q);
  return !snap.empty;
}
