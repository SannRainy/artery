import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { toast } from 'react-toastify';
import { LockClosedIcon, PlusIcon, TrashIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContexts';
import { getUserBoards, getBoardById, createBoard, deleteBoard } from '../../services/boards';
import { getImageUrl } from '../../utils/helpers';
import LoadingSpinner from '../ui/LoadingSpinner';
import UserPins from './UserPins';

export default function UserBoards({ userId, onPinClick }) {
  const { user: currentUser } = useAuth();
  const isOwner = currentUser && currentUser.id === parseInt(userId, 10);

  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [boardLoading, setBoardLoading] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadBoards = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getUserBoards(userId);
      setBoards(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Gagal memuat boards.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setSelectedBoard(null);
    loadBoards();
  }, [loadBoards]);

  const handleOpenBoard = async (boardId) => {
    setBoardLoading(true);
    try {
      const data = await getBoardById(boardId);
      setSelectedBoard(data);
    } catch {
      toast.error('Gagal membuka isi board.');
    } finally {
      setBoardLoading(false);
    }
  };

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const created = await createBoard({ title: newTitle.trim(), is_private: isPrivate });
      setBoards((prev) => [created, ...prev]);
      setNewTitle('');
      setIsPrivate(false);
      toast.success('Board berhasil dibuat!');
    } catch {
      toast.error('Gagal membuat board.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteBoard = async (e, boardId) => {
    e.stopPropagation();
    try {
      await deleteBoard(boardId);
      setBoards((prev) => prev.filter((b) => b.id !== boardId));
      if (selectedBoard?.id === boardId) {
        setSelectedBoard(null);
      }
      toast.success('Board dihapus.');
    } catch {
      toast.error('Gagal menghapus board.');
    }
  };

  if (loading || boardLoading) {
    return (
      <div className="py-10 flex justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (selectedBoard) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <button
            type="button"
            onClick={() => setSelectedBoard(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-black"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Kembali ke semua Boards
          </button>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-gray-900">{selectedBoard.title}</h3>
            {selectedBoard.is_private && <LockClosedIcon className="h-4 w-4 text-gray-500" />}
          </div>
        </div>
        <UserPins pins={selectedBoard.pins || []} onPinClick={onPinClick} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isOwner && (
        <form
          onSubmit={handleCreateBoard}
          className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Nama board baru..."
            className="flex-1 w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white"
          />
          <label className="flex items-center gap-1.5 text-xs text-gray-600 whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="rounded border-gray-300 text-primary focus:ring-primary"
            />
            Privat
          </label>
          <button
            type="submit"
            disabled={creating || !newTitle.trim()}
            className="px-4 py-2 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <PlusIcon className="h-4 w-4" />
            Buat Board
          </button>
        </form>
      )}

      {boards.length === 0 ? (
        <div className="text-center py-10 text-gray-500">
          <p>Belum ada board yang dibuat.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {boards.map((board) => (
            <div
              key={board.id}
              onClick={() => handleOpenBoard(board.id)}
              className="group cursor-pointer rounded-xl border border-gray-200 overflow-hidden bg-white hover:shadow-md transition"
            >
              <div className="relative h-40 bg-gray-100">
                {board.cover_image ? (
                  <Image
                    src={getImageUrl(board.cover_image)}
                    alt={board.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                    Belum ada pin
                  </div>
                )}
                {isOwner && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteBoard(e, board.id)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-white/80 text-gray-600 hover:text-red-600 hover:bg-white shadow-sm opacity-0 group-hover:opacity-100 transition"
                    title="Hapus board"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-gray-900 truncate">{board.title}</h4>
                  {board.is_private && <LockClosedIcon className="h-4 w-4 text-gray-400 flex-shrink-0" />}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{board.pin_count || 0} pin</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
