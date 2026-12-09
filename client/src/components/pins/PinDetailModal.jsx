import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '../../contexts/AuthContexts';
import {
  getPinById,
  addComment,
  toggleLikePin,
  toggleFollowUser,
  toggleCommentLike,
  repostPin,
  deletePin,
} from '../../services/pins';
import { formatDate, getImageUrl } from '../../utils/helpers';
import LoadingSpinner from '../ui/LoadingSpinner';
import { FaHeart, FaRegHeart, FaRetweet } from 'react-icons/fa';
import { PaperAirplaneIcon, XMarkIcon, BookmarkIcon, FlagIcon, ShareIcon, TrashIcon } from '@heroicons/react/24/solid';
import { toast } from 'react-toastify';
import SaveToBoardModal from './SaveToBoardModal';
import ReportModal from '../moderation/ReportModal';

export default function PinDetailModal({ pin: initialPin, isOpen, onClose, onPinDeleted }) {
  const { user } = useAuth();
  const [pin, setPin] = useState(initialPin);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isRepostOpen, setIsRepostOpen] = useState(false);
  const [quoteText, setQuoteText] = useState('');
  const [isReposting, setIsReposting] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const commentsEndRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !initialPin?.id) return;
    const fetchPinDetails = async () => {
      setLoading(true);
      try {
        const fullPinData = await getPinById(initialPin.id);
        setPin(fullPinData);
        setIsFollowing(fullPinData.user?.is_following || false);
      } catch (error) {
        console.error('Gagal memuat detail pin:', error);
        toast.error('Gagal memuat detail pin.');
        onClose();
      } finally {
        setLoading(false);
      }
    };
    fetchPinDetails();
  }, [initialPin, isOpen, onClose, user]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [pin?.comments]);

  const { topComments, repliesByParent } = useMemo(() => {
    const all = pin?.comments || [];
    const tops = [];
    const map = {};
    for (const c of all) {
      if (c.parent_id) {
        if (!map[c.parent_id]) map[c.parent_id] = [];
        map[c.parent_id].push(c);
      } else {
        tops.push(c);
      }
    }
    return { topComments: tops, repliesByParent: map };
  }, [pin?.comments]);

  const handleLike = useCallback(async () => {
    if (!user) return toast.info('Silakan login untuk menyukai pin.');
    const originalPin = { ...pin };
    setPin((p) => ({
      ...p,
      is_liked: !p.is_liked,
      like_count: p.is_liked ? p.like_count - 1 : p.like_count + 1,
    }));
    try {
      await toggleLikePin(pin.id);
    } catch {
      setPin(originalPin);
      toast.error('Gagal menyukai pin.');
    }
  }, [user, pin]);

  const handleToggleFollow = useCallback(async () => {
    if (!user) return toast.info('Silakan login untuk mengikuti pengguna.');
    if (!pin?.user?.id || user.id === pin.user.id) return;

    const originalUser = { ...pin.user };
    const optimisticUser = {
      ...pin.user,
      is_following: !isFollowing,
      follower_count: isFollowing
        ? (pin.user.follower_count || 0) - 1
        : (pin.user.follower_count || 0) + 1,
    };

    setIsFollowing(!isFollowing);
    setPin((prev) => ({ ...prev, user: optimisticUser }));

    try {
      const response = await toggleFollowUser(pin.user.id, !isFollowing);
      setIsFollowing(response.following);
      setPin((prev) => ({
        ...prev,
        user: {
          ...prev.user,
          is_following: response.following,
          follower_count: response.follower_count,
        },
      }));
    } catch {
      setIsFollowing(originalUser.is_following);
      setPin((prev) => ({ ...prev, user: originalUser }));
      toast.error('Terjadi kesalahan saat mengubah status mengikuti.');
    }
  }, [user, pin, isFollowing]);

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const newComment = await addComment(pin.id, commentText, replyingTo?.id || null);
      setPin((p) => ({
        ...p,
        comments: [...(p.comments || []), newComment],
        comment_count: (p.comment_count || 0) + 1,
      }));
      setCommentText('');
      setReplyingTo(null);
    } catch {
      toast.error('Gagal menambah komentar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleCommentLike = async (commentId) => {
    if (!user) return toast.info('Silakan login untuk menyukai komentar.');
    try {
      const res = await toggleCommentLike(commentId);
      setPin((p) => ({
        ...p,
        comments: (p.comments || []).map((c) =>
          c.id === commentId ? { ...c, is_liked: res.liked, like_count: res.like_count } : c
        ),
      }));
    } catch {
      toast.error('Gagal memproses like komentar.');
    }
  };

  const handleRepostSubmit = async (e) => {
    e.preventDefault();
    if (!user) return toast.info('Silakan login untuk repost.');
    setIsReposting(true);
    try {
      const res = await repostPin(pin.id, quoteText, false);
      setPin((p) => ({
        ...p,
        is_reposted: res.reposted,
        repost_count: res.repost_count,
      }));
      setQuoteText('');
      setIsRepostOpen(false);
      toast.success(res.message || 'Repost diperbarui!');
    } catch {
      toast.error('Gagal melakukan repost.');
    } finally {
      setIsReposting(false);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/pins/${pin.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link pin disalin!');
    } catch {
      toast.info('Salin link dari address bar browser.');
    }
  };

  const handleDeletePin = async () => {
    if (!window.confirm('Yakin ingin menghapus pin ini secara permanen?')) return;
    try {
      await deletePin(pin.id);
      toast.success('Pin berhasil dihapus.');
      if (onPinDeleted) {
        onPinDeleted(pin.id);
      } else {
        onClose();
      }
    } catch {
      toast.error('Gagal menghapus pin.');
    }
  };

  if (!isOpen) return null;

  const currentUserAvatar = getImageUrl(user?.avatar_url || '/img/default-avatar.png');

  const renderComment = (comment, isReply = false) => (
    <div key={comment.id} className={`flex items-start space-x-3 ${isReply ? 'ml-9 pl-3 border-l-2 border-gray-100' : ''}`}>
      <div className="relative w-7 h-7 rounded-full overflow-hidden flex-shrink-0">
        <Image
          src={getImageUrl(comment.user.avatar_url)}
          alt={comment.user.username}
          fill
          sizes="28px"
          style={{ objectFit: 'cover' }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="break-words">
          <Link href={`/users/${comment.user.id}`} className="font-semibold text-sm mr-2 hover:underline">
            {comment.user.username}
          </Link>
          <span className="text-sm text-gray-800">{comment.text}</span>
        </p>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
          <span>{formatDate(comment.created_at)}</span>
          {user && (
            <>
              <button
                type="button"
                onClick={() => handleToggleCommentLike(comment.id)}
                className={`inline-flex items-center gap-1 hover:text-red-500 ${
                  comment.is_liked ? 'text-red-500 font-semibold' : ''
                }`}
              >
                {comment.is_liked ? <FaHeart className="h-3 w-3" /> : <FaRegHeart className="h-3 w-3" />}
                {comment.like_count || 0}
              </button>
              {!isReply && (
                <button
                  type="button"
                  onClick={() => setReplyingTo(comment)}
                  className="hover:text-gray-700 font-medium"
                >
                  Balas
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setReportTarget({
                    targetType: 'comment',
                    targetId: comment.id,
                    targetLabel: `Komentar @${comment.user.username}`,
                  })
                }
                className="hover:text-red-500"
              >
                Laporkan
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center" onClick={onClose}>
      <div className="relative w-full h-full max-w-6xl max-h-full p-0 md:p-8 lg:p-12">
        <div
          className="relative bg-white dark:bg-gray-900 rounded-none md:rounded-3xl shadow-2xl w-full h-full flex flex-col md:flex-row overflow-y-auto md:overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Desktop Close Button */}
          <button
            onClick={onClose}
            className="hidden md:flex absolute top-4 right-4 text-gray-600 dark:text-gray-200 z-20 p-2 rounded-full bg-white/80 dark:bg-gray-800/80 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            aria-label="Tutup"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>

          {loading || !pin ? (
            <div className="flex w-full h-full justify-center items-center">
              <LoadingSpinner />
            </div>
          ) : (
            <>
              {/* Mobile Top Bar ala Instagram */}
              <div className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
                <Link href={`/users/${pin.user.id}`} className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                    <Image
                      src={getImageUrl(pin.user.avatar_url)}
                      alt={pin.user.username}
                      fill
                      sizes="32px"
                      style={{ objectFit: 'cover' }}
                    />
                  </div>
                  <span className="font-semibold text-sm text-gray-900 dark:text-white truncate">
                    {pin.user.username}
                  </span>
                </Link>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {user && user.id !== pin.user.id && (
                    <button
                      onClick={handleToggleFollow}
                      className={`font-semibold py-1.5 px-3 rounded-full text-xs transition-colors ${
                        isFollowing
                          ? 'bg-gray-200 dark:bg-gray-800 text-gray-900 dark:text-white'
                          : 'bg-primary text-white'
                      }`}
                    >
                      {isFollowing ? 'Diikuti' : 'Ikuti'}
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="p-1.5 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    aria-label="Tutup"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>
              </div>

              {/* Gambar Pin: natural full-width di mobile, split 50% di desktop */}
              <div className="w-full md:w-1/2 bg-black/5 dark:bg-gray-950 flex-shrink-0 md:h-full">
                {/* Mobile natural-aspect image (no zoom-out gray bars) */}
                <div className="md:hidden w-full">
                  <Image
                    src={getImageUrl(pin.image_url)}
                    alt={pin.title || 'Pin image'}
                    width={900}
                    height={1100}
                    sizes="100vw"
                    className="w-full h-auto max-h-[75vh] object-cover"
                    priority
                  />
                </div>
                {/* Desktop split-view image */}
                <div className="hidden md:block relative w-full h-full">
                  <Image
                    src={getImageUrl(pin.image_url)}
                    alt={pin.title || 'Pin image'}
                    fill
                    sizes="50vw"
                    style={{ objectFit: 'contain' }}
                    className="rounded-l-3xl"
                    priority
                  />
                </div>
              </div>

              <div className="w-full md:w-1/2 p-4 sm:p-6 flex flex-col md:min-h-0">
                <div className="flex-shrink-0 pb-4 border-b border-gray-200 dark:border-gray-800">
                  {/* Mobile Action Bar ala Instagram tepat di bawah foto */}
                  <div className="flex md:hidden items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleLike}
                        className="p-1.5 -ml-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                        aria-label="Sukai pin"
                      >
                        {pin.is_liked ? (
                          <FaHeart className="text-red-500 h-6 w-6" />
                        ) : (
                          <FaRegHeart className="h-6 w-6 text-gray-700 dark:text-gray-200" />
                        )}
                      </button>
                      {user && (
                        <button
                          type="button"
                          onClick={() => setIsRepostOpen((v) => !v)}
                          className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-full ${
                            pin.is_reposted
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200'
                          }`}
                        >
                          <FaRetweet className="h-4 w-4" />
                          {pin.repost_count || 0}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleShare}
                        className="p-1.5 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                        aria-label="Bagikan"
                      >
                        <ShareIcon className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {user && user.id === pin.user?.id && (
                        <button
                          type="button"
                          onClick={handleDeletePin}
                          className="p-1.5 rounded-full text-gray-400 hover:text-red-600"
                          aria-label="Hapus Pin"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      )}
                      {user && (
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              targetType: 'pin',
                              targetId: pin.id,
                              targetLabel: `Pin "${pin.title}"`,
                            })
                          }
                          className="p-1.5 rounded-full text-gray-400 hover:text-red-500"
                          aria-label="Laporkan Pin"
                        >
                          <FlagIcon className="h-5 w-5" />
                        </button>
                      )}
                      {user && (
                        <button
                          type="button"
                          onClick={() => setIsSaveModalOpen(true)}
                          className="font-semibold py-1.5 px-3 rounded-full text-xs bg-black text-white dark:bg-white dark:text-gray-900 flex items-center gap-1"
                        >
                          <BookmarkIcon className="h-3.5 w-3.5" />
                          Simpan
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="md:hidden text-sm font-bold text-gray-900 dark:text-white mb-1.5">
                    {pin.like_count || 0} Suka
                  </p>

                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white break-words md:pr-8">
                    {pin.title}
                  </h1>
                  {pin.description && (
                    <p className="text-gray-600 dark:text-gray-300 mt-1.5 text-sm break-words">
                      {pin.description}
                    </p>
                  )}
                  {pin.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {pin.tags.map((tag) => (
                        <span
                          key={tag.id || tag.name}
                          className="px-2.5 py-0.5 text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full"
                        >
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Desktop Author & Action Bar */}
                  <div className="hidden md:flex justify-between items-center mt-5 gap-2 flex-wrap">
                    <Link href={`/users/${pin.user.id}`} className="flex items-center space-x-3 group min-w-0">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                        <Image src={getImageUrl(pin.user.avatar_url)} alt={pin.user.username} fill sizes="40px" style={{ objectFit: 'cover' }}/>
                      </div>
                      <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 group-hover:underline truncate">{pin.user.username}</p>
                    </Link>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={handleShare}
                        className="p-2 rounded-full text-gray-500 dark:text-gray-300 hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                        title="Bagikan Link Pin"
                      >
                        <ShareIcon className="h-4 w-4" />
                      </button>
                      {user && user.id === pin.user?.id && (
                        <button
                          type="button"
                          onClick={handleDeletePin}
                          className="p-2 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                          title="Hapus Pin"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                      {user && (
                        <>
                          <button
                            type="button"
                            onClick={() => setIsSaveModalOpen(true)}
                            className="font-semibold py-2 px-3 rounded-full text-xs md:text-sm bg-black text-white hover:bg-gray-800 transition-colors flex items-center gap-1"
                          >
                            <BookmarkIcon className="h-4 w-4" />
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsRepostOpen((v) => !v)}
                            className={`font-semibold py-2 px-3 rounded-full text-xs md:text-sm transition-colors flex items-center gap-1 ${
                              pin.is_reposted
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200'
                            }`}
                            title="Repost / Quote"
                          >
                            <FaRetweet className="h-4 w-4" />
                            {pin.repost_count || 0}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({
                                targetType: 'pin',
                                targetId: pin.id,
                                targetLabel: `Pin "${pin.title}"`,
                              })
                            }
                            className="p-2 rounded-full text-gray-400 hover:text-red-500 hover:bg-gray-100 transition"
                            title="Laporkan Pin"
                          >
                            <FlagIcon className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {user && user.id !== pin.user.id && (
                        <button onClick={handleToggleFollow} className={`font-semibold py-2 px-4 rounded-full text-xs md:text-sm transition-colors ${isFollowing ? 'bg-gray-200 text-black' : 'bg-primary text-white'}`}>
                          {isFollowing ? 'Diikuti' : 'Ikuti'}
                        </button>
                      )}
                    </div>
                  </div>

                  {isRepostOpen && user && (
                    <form onSubmit={handleRepostSubmit} className="mt-3 p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                      <textarea
                        rows={2}
                        maxLength={280}
                        value={quoteText}
                        onChange={(e) => setQuoteText(e.target.value)}
                        placeholder="Tambahkan catatan quote (opsional)..."
                        className="w-full text-sm p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsRepostOpen(false)}
                          className="px-3 py-1 text-xs text-gray-600 hover:bg-gray-200 rounded-lg"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={isReposting}
                          className="px-3 py-1 text-xs font-semibold bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
                        >
                          {isReposting ? 'Memproses...' : 'Kirim Repost'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <div className="flex-grow my-4 overflow-y-auto pr-2 space-y-4">
                  <h2 className="font-semibold text-md sticky top-0 bg-white py-1">
                    Komentar ({pin.comment_count || pin.comments?.length || 0})
                  </h2>
                  {topComments.length > 0 ? (
                    topComments.map((comment) => (
                      <div key={comment.id} className="space-y-2.5">
                        {renderComment(comment, false)}
                        {(repliesByParent[comment.id] || []).map((reply) => renderComment(reply, true))}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">Belum ada komentar.</p>
                  )}
                  <div ref={commentsEndRef} />
                </div>

                {user && (
                  <div className="flex-shrink-0 mt-auto pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-lg font-bold">{pin.like_count || 0} Suka</p>
                      <button onClick={handleLike} className="p-2 rounded-full hover:bg-gray-100">
                        {pin.is_liked ? <FaHeart className="text-red-500 h-6 w-6" /> : <FaRegHeart className="h-6 w-6 text-gray-600" />}
                      </button>
                    </div>
                    {replyingTo && (
                      <div className="flex items-center justify-between text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg mb-2">
                        <span>
                          Membalas <strong>@{replyingTo.user?.username}</strong>
                        </span>
                        <button type="button" onClick={() => setReplyingTo(null)} className="font-bold">
                          &times;
                        </button>
                      </div>
                    )}
                    <form onSubmit={handleCommentSubmit} className="flex items-center space-x-2">
                      <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                        <Image src={currentUserAvatar} alt="Avatar Anda" fill sizes="32px" style={{ objectFit: 'cover' }}/>
                      </div>
                      <input
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder={replyingTo ? `Balas @${replyingTo.user?.username}...` : 'Tambahkan komentar...'}
                        className="flex-1 bg-gray-100 border-none rounded-full py-2 px-4 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                        disabled={isSubmitting}
                      />
                      <button type="submit" disabled={!commentText.trim() || isSubmitting} className="p-2 text-primary rounded-full hover:bg-gray-100 disabled:text-gray-300">
                        <PaperAirplaneIcon className="h-6 w-6"/>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <SaveToBoardModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        pinId={pin?.id}
      />

      <ReportModal
        isOpen={!!reportTarget}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.targetType}
        targetId={reportTarget?.targetId}
        targetLabel={reportTarget?.targetLabel}
      />
    </div>
  );
}
