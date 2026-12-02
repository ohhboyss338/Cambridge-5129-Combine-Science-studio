import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type {
  ChatMessage,
  ChatThread,
  DirectoryUser,
  Friendship,
  StudentProfile,
} from '../types.ts';

function toIsoString(val: unknown): string {
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function clampName(name: string): string {
  const clean = name.trim().slice(0, 60);
  return clean.length >= 2 ? clean : 'Studio User';
}

function clampClass(className: string): string {
  const clean = className.trim().slice(0, 30);
  return clean.length >= 1 ? clean : 'General';
}

export function buildFriendCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '0').padStart(5, '0').slice(0, 5);
  return `CS${suffix}`;
}

export function makePairIds(uidA: string, uidB: string): {
  pairId: string;
  uid1: string;
  uid2: string;
} {
  const [uid1, uid2] = uidA < uidB ? [uidA, uidB] : [uidB, uidA];
  return {
    pairId: `${uid1}_${uid2}`,
    uid1,
    uid2,
  };
}

export async function syncDirectoryProfile(profile: StudentProfile): Promise<DirectoryUser> {
  const path = `directory/${profile.id}`;
  const ref = doc(db, 'directory', profile.id);
  const name = clampName(profile.name);
  const className = clampClass(profile.className);
  const friendCode = buildFriendCode(profile.id);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: profile.id,
        name,
        className,
        role: profile.role,
        friendCode,
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data();
      if (
        existing.name !== name ||
        existing.className !== className ||
        existing.friendCode !== friendCode
      ) {
        await updateDoc(ref, {
          name,
          className,
          friendCode,
          updatedAt: serverTimestamp(),
        });
      }
    }
    return {
      uid: profile.id,
      name,
      className,
      role: profile.role,
      friendCode,
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeDirectoryUsers(
  onChange: (users: DirectoryUser[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'directory';
  const q = query(collection(db, 'directory'), where('role', 'in', ['student', 'teacher']));
  return onSnapshot(
    q,
    (snap) => {
      const list: DirectoryUser[] = [];
      snap.forEach((d) => {
        const data = d.data();
        if (typeof data.uid === 'string' && typeof data.name === 'string') {
          list.push({
            uid: data.uid,
            name: data.name,
            className: String(data.className || 'General'),
            role: data.role === 'teacher' ? 'teacher' : 'student',
            friendCode: String(data.friendCode || buildFriendCode(data.uid)),
            updatedAt: toIsoString(data.updatedAt),
          });
        }
      });
      list.sort((a, b) => a.name.localeCompare(b.name));
      onChange(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

function mapFriendshipDoc(id: string, data: Record<string, unknown>): Friendship {
  return {
    id,
    uid1: String(data.uid1 || ''),
    uid2: String(data.uid2 || ''),
    uid1Name: String(data.uid1Name || 'User'),
    uid1Class: String(data.uid1Class || 'General'),
    uid2Name: String(data.uid2Name || 'User'),
    uid2Class: String(data.uid2Class || 'General'),
    requesterId: String(data.requesterId || ''),
    status: data.status === 'accepted' ? 'accepted' : 'pending',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function subscribeMyFriendships(
  myUid: string,
  onChange: (items: Friendship[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'friendships';
  let part1: Friendship[] = [];
  let part2: Friendship[] = [];

  const emit = () => {
    const merged = new Map<string, Friendship>();
    for (const item of [...part1, ...part2]) {
      merged.set(item.id, item);
    }
    const list = Array.from(merged.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    onChange(list);
  };

  const unsub1 = onSnapshot(
    query(collection(db, 'friendships'), where('uid1', '==', myUid)),
    (snap) => {
      part1 = snap.docs.map((d) => mapFriendshipDoc(d.id, d.data()));
      emit();
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    },
  );

  const unsub2 = onSnapshot(
    query(collection(db, 'friendships'), where('uid2', '==', myUid)),
    (snap) => {
      part2 = snap.docs.map((d) => mapFriendshipDoc(d.id, d.data()));
      emit();
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    },
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export async function sendFriendRequest(
  me: StudentProfile,
  target: DirectoryUser,
): Promise<void> {
  if (me.id === target.uid) {
    throw new Error('You cannot add yourself as a friend.');
  }
  const { pairId, uid1, uid2 } = makePairIds(me.id, target.uid);
  const meIsFirst = me.id === uid1;
  const uid1Name = clampName(meIsFirst ? me.name : target.name);
  const uid1Class = clampClass(meIsFirst ? me.className : target.className);
  const uid2Name = clampName(meIsFirst ? target.name : me.name);
  const uid2Class = clampClass(meIsFirst ? target.className : me.className);

  const path = `friendships/${pairId}`;
  try {
    await setDoc(doc(db, 'friendships', pairId), {
      id: pairId,
      uid1,
      uid2,
      uid1Name,
      uid1Class,
      uid2Name,
      uid2Class,
      requesterId: me.id,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function acceptFriendRequest(pairId: string): Promise<void> {
  const path = `friendships/${pairId}`;
  try {
    await updateDoc(doc(db, 'friendships', pairId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeFriendship(pairId: string): Promise<void> {
  const path = `friendships/${pairId}`;
  try {
    await deleteDoc(doc(db, 'friendships', pairId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function mapThreadDoc(id: string, data: Record<string, unknown>): ChatThread {
  return {
    id,
    uid1: String(data.uid1 || ''),
    uid2: String(data.uid2 || ''),
    lastMessage: String(data.lastMessage || ''),
    lastSenderId: String(data.lastSenderId || ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function subscribeMyChatThreads(
  myUid: string,
  onChange: (threads: Record<string, ChatThread>) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'chats';
  let part1: ChatThread[] = [];
  let part2: ChatThread[] = [];

  const emit = () => {
    const map: Record<string, ChatThread> = {};
    for (const t of [...part1, ...part2]) {
      map[t.id] = t;
    }
    onChange(map);
  };

  const unsub1 = onSnapshot(
    query(collection(db, 'chats'), where('uid1', '==', myUid)),
    (snap) => {
      part1 = snap.docs.map((d) => mapThreadDoc(d.id, d.data()));
      emit();
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    },
  );

  const unsub2 = onSnapshot(
    query(collection(db, 'chats'), where('uid2', '==', myUid)),
    (snap) => {
      part2 = snap.docs.map((d) => mapThreadDoc(d.id, d.data()));
      emit();
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    },
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export function subscribeThreadMessages(
  pairId: string,
  myUid: string,
  uid1: string,
  onChange: (messages: ChatMessage[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `chats/${pairId}/messages`;
  const filterField = myUid === uid1 ? 'uid1' : 'uid2';
  const q = query(collection(db, 'chats', pairId, 'messages'), where(filterField, '==', myUid));
  return onSnapshot(
    q,
    (snap) => {
      const list: ChatMessage[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          senderId: String(data.senderId || ''),
          senderName: String(data.senderName || 'User'),
          uid1: String(data.uid1 || ''),
          uid2: String(data.uid2 || ''),
          text: String(data.text || ''),
          createdAt: toIsoString(data.createdAt),
        };
      });
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      onChange(list);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export async function sendFriendMessage(params: {
  pairId: string;
  uid1: string;
  uid2: string;
  sender: StudentProfile;
  text: string;
  threadExists: boolean;
}): Promise<void> {
  const cleanText = params.text.trim().slice(0, 500);
  if (!cleanText) return;

  const senderName = clampName(params.sender.name);
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const threadRef = doc(db, 'chats', params.pairId);
  const msgRef = doc(db, 'chats', params.pairId, 'messages', messageId);

  const batch = writeBatch(db);
  if (params.threadExists) {
    batch.update(threadRef, {
      lastMessage: cleanText,
      lastSenderId: params.sender.id,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(threadRef, {
      id: params.pairId,
      uid1: params.uid1,
      uid2: params.uid2,
      lastMessage: cleanText,
      lastSenderId: params.sender.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(msgRef, {
    senderId: params.sender.id,
    senderName,
    uid1: params.uid1,
    uid2: params.uid2,
    text: cleanText,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `chats/${params.pairId}/messages/${messageId}`);
  }
}

export async function deleteOwnMessage(pairId: string, messageId: string): Promise<void> {
  const path = `chats/${pairId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'chats', pairId, 'messages', messageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
