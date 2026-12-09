// client/src/components/layout/SearchHero.jsx
import { useState, useEffect, useRef } from 'react';
import { FiSearch, FiClock } from 'react-icons/fi';
import { getRandomPinTitles } from '../../services/pins';

const HISTORY_KEY = 'artery_search_history';
const MAX_HISTORY = 6;

export default function SearchHero({ onSearch, onSuggestionClick, searchQuery = '', onResetSearch }) {
  const [randomTitles, setRandomTitles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchHistory, setSearchHistory] = useState([]);
  const [isFocused, setIsFocused] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      if (Array.isArray(saved)) setSearchHistory(saved);
    } catch {
      setSearchHistory([]);
    }
  }, []);

  useEffect(() => {
    const fetchRandomTitles = async () => {
      try {
        setLoading(true);
        const titles = await getRandomPinTitles();
        setRandomTitles(Array.isArray(titles) ? titles : []);
      } catch (err) {
        console.error('Error fetching random titles:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRandomTitles();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const saveToHistory = (term) => {
    const clean = term.trim();
    if (!clean) return;
    setSearchHistory((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        MAX_HISTORY
      );
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const clearHistory = () => {
    setSearchHistory([]);
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      saveToHistory(searchQuery);
      setIsFocused(false);
    }
  };

  const handleHistorySelect = (term) => {
    saveToHistory(term);
    onSearch(term);
    setIsFocused(false);
  };

  return (
    <div
      className="relative w-full h-64 md:h-80 bg-cover bg-center rounded-2xl mb-8 flex flex-col items-center justify-center p-4 text-center text-white"
      style={{ backgroundImage: "linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)), url('/img/default-bg.jpg')" }}
    >
      <h1 className="text-3xl md:text-5xl font-bold mb-4 drop-shadow-lg">
        No Art No Game No Life
      </h1>
      <div ref={containerRef} className="w-full max-w-xl relative">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <FiSearch className="text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Apa yang sedang Anda cari?"
            onChange={(e) => onSearch(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleKeyDown}
            value={searchQuery}
            className="block w-full pl-12 pr-12 py-3 border border-gray-300 rounded-full bg-white text-black focus:outline-none focus:ring-2 focus:ring-primary text-sm shadow-md"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onResetSearch && onResetSearch()}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-800 text-2xl"
              aria-label="Reset search"
            >
              &times;
            </button>
          )}
        </div>

        {isFocused && searchHistory.length > 0 && (
          <div className="absolute left-0 right-0 mt-2 bg-white text-gray-800 rounded-xl shadow-lg border border-gray-100 p-3 z-30 text-left">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Pencarian Terakhir
              </span>
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs text-red-500 hover:underline"
              >
                Hapus
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {searchHistory.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleHistorySelect(term)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-xs font-medium text-gray-700 transition"
                >
                  <FiClock className="h-3 w-3 text-gray-400" />
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm font-semibold mr-2">Coba:</span>
          {!loading &&
            randomTitles.map((pin) => (
              <button
                key={pin.id}
                type="button"
                onClick={() => {
                  saveToHistory(pin.title);
                  onSuggestionClick(pin.title);
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full transition-colors"
              >
                {pin.title}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
