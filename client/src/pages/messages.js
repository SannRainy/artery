// client/src/pages/messages.js
import { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '../contexts/AuthContexts';
import { getConversations, getMessages, sendMessage } from '../services/messages';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { PaperAirplaneIcon, ArrowLeftIcon, UserPlusIcon, ChatBubbleLeftRightIcon } from '@heroicons/react/24/solid';
import { formatDate, getImageUrl } from '../utils/helpers';
import FindUserModal from '../components/messages/FindUserModal';

export default function MessagesPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();

  const [isFindUserModalOpen, setIsFindUserModalOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessagesForConversation = useCallback(async (conversationId, silent = false) => {
    if (!silent) setLoadingMessages(true);
    try {
      const msgs = await getMessages(conversationId);
      setMessages(Array.isArray(msgs) ? msgs : []);
    } catch (err) {
      console.error('Gagal memuat pesan:', err);
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, []);

  const handleSelectConversation = useCallback(
    async (conversation) => {
      if (selectedConversation?.conversationId === conversation.conversationId) return;
      setSelectedConversation(conversation);
      setMessages([]);
      await fetchMessagesForConversation(conversation.conversationId);
    },
    [selectedConversation, fetchMessagesForConversation]
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoadingConversations(true);
    getConversations()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setConversations(list);
        if (list.length > 0 && typeof window !== 'undefined' && window.innerWidth >= 768) {
          setSelectedConversation((prev) => prev || list[0]);
        }
      })
      .catch((err) => console.error('Gagal memuat percakapan:', err))
      .finally(() => setLoadingConversations(false));
  }, [isAuthenticated]);

  useEffect(() => {
    if (!selectedConversation?.conversationId) return;
    fetchMessagesForConversation(selectedConversation.conversationId);
    const interval = setInterval(() => {
      fetchMessagesForConversation(selectedConversation.conversationId, true);
    }, 10000);
    return () => clearInterval(interval);
  }, [selectedConversation?.conversationId, fetchMessagesForConversation]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || isSending) return;

    setIsSending(true);
    const textToSend = newMessage.trim();
    try {
      const sentMessage = await sendMessage(selectedConversation.conversationId, textToSend);
      setMessages((prev) => [...prev, { ...sentMessage, user }]);
      setConversations((prev) =>
        prev.map((c) =>
          c.conversationId === selectedConversation.conversationId
            ? { ...c, lastMessage: textToSend }
            : c
        )
      );
      setNewMessage('');
      await fetchMessagesForConversation(selectedConversation.conversationId, true);
    } catch (err) {
      console.error('Gagal mengirim pesan:', err);
    } finally {
      setIsSending(false);
    }
  };

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-white dark:bg-gray-950">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 bg-gray-50 dark:bg-gray-950">
        <p className="text-gray-600 dark:text-gray-300">Silakan login untuk melihat pesan.</p>
        <Link href="/login" className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-full">
          Login
        </Link>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Pesan | Artery Project</title>
      </Head>
      <div className="h-screen w-screen flex bg-white dark:bg-gray-950 overflow-hidden pb-16 md:pb-0">
        {/* Sidebar Percakapan */}
        <div
          className={`${
            selectedConversation ? 'hidden md:flex' : 'flex'
          } w-full md:w-1/3 lg:w-1/4 border-r border-gray-200 dark:border-gray-800 flex-col bg-white dark:bg-gray-900`}
        >
          <div className="px-4 py-3.5 border-b border-gray-200 dark:border-gray-800 flex-shrink-0 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link href="/" className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                <ArrowLeftIcon className="h-5 w-5 text-gray-700 dark:text-gray-200" />
              </Link>
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">Pesan</h1>
            </div>

            <button
              type="button"
              onClick={() => setIsFindUserModalOpen(true)}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200"
              title="Mulai obrolan baru"
            >
              <UserPlusIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-grow overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
            {loadingConversations ? (
              <div className="p-6 flex justify-center">
                <LoadingSpinner />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400 space-y-2">
                <ChatBubbleLeftRightIcon className="h-8 w-8 mx-auto text-gray-300 dark:text-gray-600" />
                <p>Belum ada percakapan.</p>
                <button
                  type="button"
                  onClick={() => setIsFindUserModalOpen(true)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Cari pengguna untuk mulai chat
                </button>
              </div>
            ) : (
              conversations.map((convo) => {
                const isSelected = selectedConversation?.conversationId === convo.conversationId;
                return (
                  <button
                    key={convo.conversationId}
                    type="button"
                    onClick={() => handleSelectConversation(convo)}
                    className={`w-full text-left flex items-center px-4 py-3 transition-colors ${
                      isSelected
                        ? 'bg-gray-100 dark:bg-gray-800'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    <div className="relative w-11 h-11 rounded-full overflow-hidden mr-3 flex-shrink-0 bg-gray-200 dark:bg-gray-700">
                      <Image
                        src={getImageUrl(convo.participantAvatar, '/img/default-avatar.png')}
                        fill
                        sizes="44px"
                        className="object-cover"
                        alt={convo.participantUsername}
                      />
                    </div>
                    <div className="flex-grow min-w-0">
                      <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">
                        {convo.participantUsername}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {convo.lastMessage || 'Belum ada pesan...'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Area Chat */}
        <div
          className={`${
            selectedConversation ? 'flex' : 'hidden md:flex'
          } w-full md:w-2/3 lg:w-3/4 flex-col bg-gray-50 dark:bg-gray-950`}
        >
          {selectedConversation ? (
            <>
              <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center gap-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedConversation(null)}
                  className="md:hidden p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                  aria-label="Kembali ke daftar pesan"
                >
                  <ArrowLeftIcon className="h-5 w-5 text-gray-700 dark:text-gray-200" />
                </button>
                <Link
                  href={`/users/${selectedConversation.participantId}`}
                  className="flex items-center gap-3 group"
                >
                  <div className="relative w-9 h-9 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700">
                    <Image
                      src={getImageUrl(selectedConversation.participantAvatar, '/img/default-avatar.png')}
                      fill
                      sizes="36px"
                      className="object-cover"
                      alt={selectedConversation.participantUsername}
                    />
                  </div>
                  <h2 className="font-semibold text-sm text-gray-900 dark:text-white group-hover:underline">
                    {selectedConversation.participantUsername}
                  </h2>
                </Link>
              </div>

              <div className="flex-grow p-4 overflow-y-auto space-y-2.5">
                {loadingMessages ? (
                  <div className="py-10 flex justify-center">
                    <LoadingSpinner />
                  </div>
                ) : messages.length > 0 ? (
                  messages.map((msg) => {
                    const isMine = msg.sender_id === user.id;
                    return (
                      <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`py-2 px-3.5 rounded-2xl max-w-xs sm:max-w-md text-sm ${
                            isMine
                              ? 'bg-primary text-white rounded-br-sm'
                              : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700 rounded-bl-sm'
                          }`}
                        >
                          <p className="break-words">{msg.text}</p>
                          <p
                            className={`text-[10px] mt-1 text-right ${
                              isMine ? 'text-white/75' : 'text-gray-400'
                            }`}
                          >
                            {formatDate(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="h-full flex items-center justify-center text-center text-gray-500 dark:text-gray-400">
                    <div>
                      <p className="text-sm">Mulai percakapan dengan</p>
                      <p className="font-semibold text-gray-800 dark:text-gray-200">
                        {selectedConversation.participantUsername}
                      </p>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-3 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex-shrink-0">
                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Tulis pesan..."
                    className="flex-grow py-2.5 px-4 text-sm rounded-full bg-gray-100 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={isSending}
                  />
                  <button
                    type="submit"
                    disabled={isSending || !newMessage.trim()}
                    className="p-2.5 rounded-full bg-primary text-white disabled:bg-gray-300 dark:disabled:bg-gray-700 transition-colors flex items-center justify-center"
                    aria-label="Kirim pesan"
                  >
                    {isSending ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                    ) : (
                      <PaperAirplaneIcon className="h-5 w-5" />
                    )}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center text-gray-400 gap-2">
              <ChatBubbleLeftRightIcon className="h-10 w-10 text-gray-300 dark:text-gray-700" />
              <p className="text-sm">Pilih percakapan untuk mulai mengobrol.</p>
            </div>
          )}
        </div>
      </div>

      <FindUserModal
        isOpen={isFindUserModalOpen}
        onClose={() => setIsFindUserModalOpen(false)}
      />
    </>
  );
}
