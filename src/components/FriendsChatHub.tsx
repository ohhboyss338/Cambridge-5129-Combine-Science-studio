import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  MessageCircle,
  Search,
  Send,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  acceptFriendRequest,
  buildFriendCode,
  deleteOwnMessage,
  makePairIds,
  removeFriendship,
  sendFriendMessage,
  sendFriendRequest,
  subscribeDirectoryUsers,
  subscribeMyChatThreads,
  subscribeThreadMessages,
} from '../services/friendsChatService.ts';
import type {
  ChatMessage,
  ChatThread,
  DirectoryUser,
  Friendship,
  StudentProfile,
} from '../types.ts';

interface FriendsChatHubProps {
  student: StudentProfile;
  friendships: Friendship[];
}

type LeftSubTab = 'chats' | 'requests' | 'find';

const QUICK_STUDY_PROMPTS = [
  'Let’s revise Biology together!',
  'Want to compare Chemistry notes?',
  'Can you explain this Physics formula?',
  'Challenge me on a 10-question quiz!',
];

function formatClock(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const FriendsChatHub: React.FC<FriendsChatHubProps> = ({
  student,
  friendships,
}) => {
  const [directory, setDirectory] = useState<DirectoryUser[]>([]);
  const [threads, setThreads] = useState<Record<string, ChatThread>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [leftTab, setLeftTab] = useState<LeftSubTab>('chats');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPairId, setSelectedPairId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [busyPair, setBusyPair] = useState<string | null>(null);
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [error, setError] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const myFriendCode = useMemo(() => buildFriendCode(student.id), [student.id]);

  // Subscribe to directory users & my active chat threads
  useEffect(() => {
    const unsubDir = subscribeDirectoryUsers(
      (users) => setDirectory(users),
      () => {
        setError('Unable to load classmate directory right now.');
      },
    );
    const unsubThreads = subscribeMyChatThreads(
      student.id,
      (map) => setThreads(map),
      () => {
        // Keep current threads if transient error
      },
    );
    return () => {
      unsubDir();
      unsubThreads();
    };
  }, [student.id]);

  const acceptedFriends = useMemo(() => {
    const list = friendships.filter((f) => f.status === 'accepted');
    return list.sort((a, b) => {
      const tA = threads[a.id]?.updatedAt || a.updatedAt;
      const tB = threads[b.id]?.updatedAt || b.updatedAt;
      return new Date(tB).getTime() - new Date(tA).getTime();
    });
  }, [friendships, threads]);

  const incomingRequests = useMemo(
    () =>
      friendships.filter(
        (f) => f.status === 'pending' && f.requesterId !== student.id,
      ),
    [friendships, student.id],
  );

  const outgoingRequests = useMemo(
    () =>
      friendships.filter(
        (f) => f.status === 'pending' && f.requesterId === student.id,
      ),
    [friendships, student.id],
  );

  const selectedFriendship = useMemo(
    () => acceptedFriends.find((f) => f.id === selectedPairId) || null,
    [acceptedFriends, selectedPairId],
  );

  // If the selected friend was removed/unfriended, clear selection
  useEffect(() => {
    if (selectedPairId && !selectedFriendship) {
      setSelectedPairId(null);
      setMessages([]);
      setConfirmUnfriend(false);
    }
  }, [selectedPairId, selectedFriendship]);

  // Subscribe to messages for the currently open chat thread
  useEffect(() => {
    if (!selectedFriendship) {
      setMessages([]);
      return;
    }
    const unsub = subscribeThreadMessages(
      selectedFriendship.id,
      student.id,
      selectedFriendship.uid1,
      (list) => setMessages(list),
      () => setError('Unable to sync messages for this chat.'),
    );
    return () => unsub();
  }, [selectedFriendship?.id, student.id]);

  // Scroll to bottom when messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedFriendship?.id]);

  const directoryByUid = useMemo(() => {
    const map = new Map<string, DirectoryUser>();
    for (const u of directory) map.set(u.uid, u);
    return map;
  }, [directory]);

  const friendshipByOtherUid = useMemo(() => {
    const map = new Map<string, Friendship>();
    for (const f of friendships) {
      const otherUid = f.uid1 === student.id ? f.uid2 : f.uid1;
      map.set(otherUid, f);
    }
    return map;
  }, [friendships, student.id]);

  const filteredDirectory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return directory
      .filter((u) => u.uid !== student.id)
      .filter((u) => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.className.toLowerCase().includes(q) ||
          u.friendCode.toLowerCase().includes(q)
        );
      });
  }, [directory, searchTerm, student.id]);

  const getFriendDetails = (f: Friendship) => {
    const otherUid = f.uid1 === student.id ? f.uid2 : f.uid1;
    const dir = directoryByUid.get(otherUid);
    return {
      uid: otherUid,
      name: dir?.name || (f.uid1 === student.id ? f.uid2Name : f.uid1Name),
      className: dir?.className || (f.uid1 === student.id ? f.uid2Class : f.uid1Class),
      role: dir?.role || 'student',
      friendCode: dir?.friendCode || buildFriendCode(otherUid),
    };
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(myFriendCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const handleAddFriend = async (target: DirectoryUser) => {
    setError('');
    setBusyPair(target.uid);
    try {
      await sendFriendRequest(student, target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send friend request.');
    } finally {
      setBusyPair(null);
    }
  };

  const handleAccept = async (pairId: string) => {
    setError('');
    setBusyPair(pairId);
    try {
      await acceptFriendRequest(pairId);
      setSelectedPairId(pairId);
      setLeftTab('chats');
    } catch {
      setError('Unable to accept friend request right now.');
    } finally {
      setBusyPair(null);
    }
  };

  const handleRemoveFriendship = async (pairId: string) => {
    setError('');
    setBusyPair(pairId);
    try {
      await removeFriendship(pairId);
      if (selectedPairId === pairId) {
        setSelectedPairId(null);
      }
      setConfirmUnfriend(false);
    } catch {
      setError('Unable to update friendship right now.');
    } finally {
      setBusyPair(null);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent, presetText?: string) => {
    if (e) e.preventDefault();
    if (!selectedFriendship || sending) return;
    const textToSend = (presetText ?? draftText).trim();
    if (!textToSend) return;

    setSending(true);
    setError('');
    try {
      await sendFriendMessage({
        pairId: selectedFriendship.id,
        uid1: selectedFriendship.uid1,
        uid2: selectedFriendship.uid2,
        sender: student,
        text: textToSend,
        threadExists: Boolean(threads[selectedFriendship.id]),
      });
      if (!presetText) setDraftText('');
    } catch {
      setError('Failed to send message. Please check your connection.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMsg = async (msgId: string) => {
    if (!selectedFriendship) return;
    try {
      await deleteOwnMessage(selectedFriendship.id, msgId);
    } catch {
      setError('Unable to delete message.');
    }
  };

  const activeFriendInfo = selectedFriendship
    ? getFriendDetails(selectedFriendship)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Header + My Friend Code */}
      <div className="bg-gradient-to-r from-emerald-50/80 via-white to-sky-50/80 border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Study Friends & Chat
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Find classmates by name, class, or friend code, accept friend requests, and chat live while studying.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              My Friend Code
            </p>
            <p className="font-mono text-base font-bold text-emerald-700 tracking-wider">
              {myFriendCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-red-700 hover:text-red-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split View: Friends/Requests/Search Left + Live Chat Right */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Sidebar */}
        <div
          className={`lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col ${
            selectedFriendship ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* 3 Always-Visible Subtabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/80 p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setLeftTab('chats')}
              className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leftTab === 'chats'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Friends ({acceptedFriends.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab('requests')}
              className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leftTab === 'requests'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Requests</span>
              {incomingRequests.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                  {incomingRequests.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLeftTab('find')}
              className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                leftTab === 'find'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Friends</span>
            </button>
          </div>

          {/* Sidebar Body */}
          <div className="p-4 flex-1 space-y-3 max-h-[560px] overflow-y-auto">
            {leftTab === 'chats' && (
              <>
                {acceptedFriends.length === 0 ? (
                  <div className="py-12 px-4 text-center space-y-3">
                    <Users className="w-8 h-8 text-slate-300 mx-auto" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-800">
                        No study friends added yet
                      </p>
                      <p className="text-xs text-slate-500">
                        Add classmates using their name, class, or Friend Code to start chatting.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLeftTab('find')}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Find & Add Friends</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {acceptedFriends.map((f) => {
                      const info = getFriendDetails(f);
                      const thread = threads[f.id];
                      const active = selectedPairId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setSelectedPairId(f.id);
                            setConfirmUnfriend(false);
                          }}
                          className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                            active
                              ? 'border-emerald-600 bg-emerald-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-display text-sm font-bold text-slate-900 truncate">
                                {info.name}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                                {info.className}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 truncate">
                              {thread?.lastMessage
                                ? `${thread.lastSenderId === student.id ? 'You: ' : ''}${thread.lastMessage}`
                                : 'Tap to start chatting'}
                            </p>
                          </div>
                          {thread?.updatedAt && (
                            <span className="text-[11px] font-mono text-slate-400 shrink-0">
                              {formatClock(thread.updatedAt)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {leftTab === 'requests' && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Incoming Friend Requests ({incomingRequests.length})
                  </h2>
                  {incomingRequests.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3 px-3 rounded-xl bg-slate-50 border border-slate-200">
                      No pending incoming requests.
                    </p>
                  ) : (
                    incomingRequests.map((req) => {
                      const info = getFriendDetails(req);
                      const busy = busyPair === req.id;
                      return (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">{info.name}</p>
                            <p className="text-xs text-slate-600">
                              {info.className} · Code {info.friendCode}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAccept(req.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRemoveFriendship(req.id)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Sent Requests ({outgoingRequests.length})
                  </h2>
                  {outgoingRequests.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3 px-3 rounded-xl bg-slate-50 border border-slate-200">
                      No pending outgoing requests.
                    </p>
                  ) : (
                    outgoingRequests.map((req) => {
                      const info = getFriendDetails(req);
                      const busy = busyPair === req.id;
                      return (
                        <div
                          key={req.id}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{info.name}</p>
                            <p className="text-xs text-slate-500">{info.className} · Waiting for reply</p>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveFriendship(req.id)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {leftTab === 'find' && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name, class, or friend code..."
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                </div>

                {filteredDirectory.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No matching classmates found. Share your Friend Code ({myFriendCode}) with friends after they log in!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredDirectory.map((user) => {
                      const relation = friendshipByOtherUid.get(user.uid);
                      const { pairId } = makePairIds(student.id, user.uid);
                      const busy = busyPair === user.uid || busyPair === pairId;

                      return (
                        <div
                          key={user.uid}
                          className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {user.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {user.className} · <span className="font-mono">{user.friendCode}</span>
                            </p>
                          </div>

                          {!relation ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAddFriend(user)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Add Friend</span>
                            </button>
                          ) : relation.status === 'accepted' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPairId(relation.id);
                                setLeftTab('chats');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Chat</span>
                            </button>
                          ) : relation.requesterId === student.id ? (
                            <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold shrink-0">
                              Requested
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAccept(relation.id)}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                            >
                              Accept
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Active Chat Area */}
        <div
          className={`lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col min-h-[520px] ${
            !selectedFriendship ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!selectedFriendship || !activeFriendInfo ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-sm">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Select a Friend to Chat
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Choose an existing friend on the left or switch to Add Friends to send a friend request by name, class, or friend code.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPairId(null)}
                    className="lg:hidden px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Friends</span>
                  </button>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      {activeFriendInfo.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {activeFriendInfo.className} · Code {activeFriendInfo.friendCode}
                    </p>
                  </div>
                </div>

                {!confirmUnfriend ? (
                  <button
                    type="button"
                    onClick={() => setConfirmUnfriend(true)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                    <span>Unfriend</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
                    <span className="text-xs font-semibold text-red-900">Remove friend?</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFriendship(selectedFriendship.id)}
                      className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmUnfriend(false)}
                      className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {/* Message Feed */}
              <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[420px] bg-slate-50/40">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-3">
                    <p className="text-xs text-slate-500">
                      You and {activeFriendInfo.name} are now friends! Say hello or pick a study prompt below.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 max-w-md">
                      {QUICK_STUDY_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => handleSendMessage(undefined, prompt)}
                          className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-medium cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === student.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`group max-w-[82%] sm:max-w-[72%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-xs ${
                            isMine
                              ? 'bg-emerald-700 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                          }`}
                        >
                          <p className="break-words whitespace-pre-wrap">{msg.text}</p>
                        </div>
                        <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-slate-400">
                          <span>{isMine ? 'You' : activeFriendInfo.name}</span>
                          <span>·</span>
                          <span>{formatClock(msg.createdAt)}</span>
                          {isMine && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMsg(msg.id)}
                              className="text-slate-400 hover:text-red-600 cursor-pointer"
                              title="Delete message"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={(e) => handleSendMessage(e)}
                className="p-3.5 sm:p-4 border-t border-slate-200 bg-white flex items-center gap-2.5"
              >
                <input
                  type="text"
                  maxLength={500}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={`Message ${activeFriendInfo.name}...`}
                  className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sending || !draftText.trim()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
