import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { XMarkIcon, BookmarkIcon, PlusIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid';
import { getMyBoards, createBoard, togglePinInBoard } from '../../services/boards';
import LoadingSpinner from '../ui/LoadingSpinner';

export default function SaveToBoardModal({ isOpen, onClose, pinId }) {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadBoards = useCallback(async () => {
    if (!pinId) return;
    setLoading(true);
    try {
      const data = await getMyBoards(pinId);
      setBoards(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Gagal memuat daftar board.');
    } finally {
      setLoading(false);
    }
  }, [pinId]);

  useEffect(() => {
    if (isOpen) {
      loadBoards();
    }
  }, [isOpen, loadBoards]);

  const handleToggle = async (boardId) => {
    setTogglingId(boardId);
    try {
      const res = await togglePinInBoard(boardId, pinId);
      setBoards((prev) =>
        prev.map((b) =>
          b.id === boardId
            ? {
                ...b,
                has_pin: res.saved,
                pin_count: Math.max(0, (b.pin_count || 0) + (res.saved ? 1 : -1)),
              }
            : b
        )
      );
      toast.success(res.message);
    } catch {
      toast.error('Gagal menyimpan pin ke board.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateAndSave = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const created = await createBoard({
        title: newTitle.trim(),
        is_private: isPrivate,
      });
      await togglePinInBoard(created.id, pinId);
      setBoards((prev) => [{ ...created, has_pin: true, pin_count: 1 }, ...prev]);
      setNewTitle('');
      setIsPrivate(false);
      toast.success(`Board "${created.title}" dibuat dan pin disimpan!`);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Gagal membuat board.');
    } finally {
      setCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-lg font-bold text-gray-900">Simpan ke Board</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1 rounded-full"
            aria-label="Tutup"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleCreateAndSave} className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Buat board baru..."
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              disabled={creating || !newTitle.trim()}
              className="px-3 py-2 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 disabled:opacity-50 flex items-center gap-1"
            >
              <PlusIcon className="h-4 w-4" />
              Buat
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="rounded border-gray-300 text-primary focus:ring-primary"
            />
            Jadikan board privat (hanya saya yang bisa melihat)
          </label>
        </form>

        <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
          {loading ? (
            <div className="py-6 flex justify-center">
              <LoadingSpinner />
            </div>
          ) : boards.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">
              Belum ada board. Buat board pertama Anda di atas.
            </p>
          ) : (
            boards.map((board) => (
              <div
                key={board.id}
                className="flex items-center justify-between py-2.5 px-1 hover:bg-gray-50 rounded-lg"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-gray-900 truncate">{board.title}</p>
                    {board.is_private && (
                      <LockClosedIcon className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" title="Privat" />
                    )}
                  </div>
                  <p className="text-xs text-gray-500">{board.pin_count || 0} pin</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle(board.id)}
                  disabled={togglingId === board.id}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 transition ${
                    board.has_pin
                      ? 'bg-black text-white hover:bg-gray-800'
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  {board.has_pin ? (
                    <>
                      <BookmarkSolidIcon className="h-3.5 w-3.5" /> Disimpan
                    </>
                  ) : (
                    <>
                      <BookmarkIcon className="h-3.5 w-3.5" /> Simpan
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
