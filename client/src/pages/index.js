// client/src/pages/index.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContexts';
import { useRouter } from 'next/router';
import Masonry from 'react-masonry-css';
import PinCard from '../components/pins/PinCard';
import PinCreateModal from '../components/pins/PinCreateModal';
import PinDetailModal from '../components/pins/PinDetailModal';
import { getPins, searchPins } from '../services/pins';
import Header from '../components/layout/Header';
import debounce from 'lodash.debounce';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { PinGridSkeleton } from '../components/ui/Skeleton';
import SearchHero from '../components/layout/SearchHero';

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeFeed, setActiveFeed] = useState('for_you');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const categories = ['Semua', 'Pixel char', 'Illustration', 'Sketsa anime', 'Sketsa', 'Ilustrasi karakter'];

  const [selectedPin, setSelectedPin] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    if (router.isReady && router.query.create === '1' && user) {
      setIsCreateModalOpen(true);
      router.replace('/', undefined, { shallow: true });
    }
  }, [router.isReady, router.query.create, user, router]);

  useEffect(() => {
    if (router.isReady && router.query.pinId) {
      const pinId = parseInt(router.query.pinId, 10);
      const pinToOpen = pins.find(p => p.id === pinId) || { id: pinId };
      setSelectedPin(pinToOpen);
    } else if (router.isReady && !router.query.pinId) {
      setSelectedPin(null);
    }
  }, [router.isReady, router.query.pinId, pins]);

  const apiPageRef = useRef(1);

  const fetchAndSetPins = useCallback(async (pageNum, query, category, feedMode) => {
    setLoading(true);
    setError(null);

    const isAppending = pageNum > 1 && !query && category === activeCategory;
    const shouldLoop = !query && feedMode !== 'following';
    if (!isAppending) {
      apiPageRef.current = 1;
    }

    try {
      const categoryToSend = category === 'Semua' ? '' : category;
      const targetPage = shouldLoop ? apiPageRef.current : pageNum;

      let response = query
        ? await searchPins(query, targetPage)
        : await getPins({ page: targetPage, category: categoryToSend, feed: feedMode });

      let newPins = response?.data || [];
      let pagination = response?.pagination;

      // Hanya loop ulang pada feed eksplorasi ("Untuk Anda" & "Terbaru")
      if (shouldLoop && isAppending && newPins.length === 0) {
        apiPageRef.current = 1;
        response = await getPins({ page: 1, category: categoryToSend, feed: feedMode });
        newPins = response?.data || [];
        pagination = response?.pagination;
      }

      if (isAppending) {
        if (shouldLoop) {
          setPins(prev => [...prev, ...newPins]);
        } else {
          setPins(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const uniqueNewPins = newPins.filter(p => !existingIds.has(p.id));
            return [...prev, ...uniqueNewPins];
          });
        }
      } else {
        setPins(newPins);
      }

      if (!shouldLoop) {
        setHasMore(
          typeof pagination?.hasMore === 'boolean'
            ? pagination.hasMore
            : pagination?.totalPages
              ? pageNum < pagination.totalPages
              : newPins.length > 0
        );
      } else {
        const apiHasMore =
          typeof pagination?.hasMore === 'boolean'
            ? pagination.hasMore
            : newPins.length > 0;
        apiPageRef.current = apiHasMore ? apiPageRef.current + 1 : 1;
        setHasMore(newPins.length > 0 || isAppending);
      }
    } catch (err) {
      console.error('Failed to fetch pins:', err);
      setError('Gagal memuat pin.');
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    fetchAndSetPins(page, searchQuery, activeCategory, activeFeed);
  }, [page, searchQuery, activeCategory, activeFeed, fetchAndSetPins]);

  const handleFeedChange = (feedMode) => {
    if (activeFeed !== feedMode) {
      setInputSearch('');
      setSearchQuery('');
      setPins([]);
      setPage(1);
      setHasMore(true);
      setActiveFeed(feedMode);
    }
  };

  const [inputSearch, setInputSearch] = useState('');

  const handleCategoryClick = (category) => {
    if (activeCategory !== category) {
      setInputSearch('');
      setSearchQuery('');
      setPins([]);
      setPage(1);
      setHasMore(true);
      setActiveCategory(category);
    }
  };
  
  const debouncedSearch = useCallback(debounce((query) => {
    setActiveCategory('Semua');
    setPins([]);
    setPage(1);
    setHasMore(true);
    setSearchQuery(query);
  }, 500), []);

  const handleSearchChange = (value) => {
    setInputSearch(value);
    debouncedSearch(value);
  };

  const handleResetSearch = () => {
    setInputSearch('');
    setSearchQuery('');
    setPins([]);
    setPage(1);
    setHasMore(true);
  };

  const observer = useRef();
  const lastPinRef = useCallback(node => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !searchQuery) {
        setPage(prevPage => prevPage + 1);
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, searchQuery]);

  const handleOpenPinDetail = (pin) => {
    setSelectedPin(pin);
    router.push(`/?pinId=${pin.id}`, `/pins/${pin.id}`, { shallow: true });
  };
  
  const handleClosePinDetail = () => {
    setSelectedPin(null);
    router.push('/', undefined, { shallow: true });
  };

  const handlePinCreated = (newPin) => {
    setPins(prev => [newPin, ...prev]);
  };

  const breakpointColumnsObj = { default: 5, 1280: 4, 1024: 3, 768: 2, 640: 2 };

  if (authLoading) {
    return <div className="flex justify-center items-center h-screen bg-gray-50"><LoadingSpinner /></div>;
  }
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
      <Header onCreateClick={() => user ? setIsCreateModalOpen(true) : router.push('/login')} />
      <main className="container mx-auto px-4 pt-24 pb-24 md:pb-8">
        <SearchHero
          onSearch={handleSearchChange}
          onSuggestionClick={handleCategoryClick}
          searchQuery={inputSearch}
          onResetSearch={handleResetSearch}
        />
        
        <div className="flex items-center gap-2 mb-4 border-b border-gray-200 pb-3">
          {[
            { id: 'for_you', label: 'Untuk Anda' },
            { id: 'following', label: 'Mengikuti' },
            { id: 'latest', label: 'Terbaru' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFeedChange(tab.id)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                activeFeed === tab.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mb-8">
          <div className="flex overflow-x-auto pb-2 scrollbar-hide space-x-2">
            {categories.map(category => (
              <button key={category} onClick={() => handleCategoryClick(category)}
                className={`px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-colors ${
                  activeCategory === category ? 'bg-black text-white' : 'bg-gray-200 hover:bg-gray-300'
                }`}
              >{category}</button>
            ))}
          </div>
        </div>
        
        {(loading && pins.length === 0) ? (
          <PinGridSkeleton count={12} />
        ) : error ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-red-500">{error}</p>
            <button
              type="button"
              onClick={() => fetchAndSetPins(1, searchQuery, activeCategory, activeFeed)}
              className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-full hover:bg-primary-dark transition"
            >
              Coba Lagi
            </button>
          </div>
        ) : pins.length === 0 ? (
          <div className="text-center py-12 text-gray-500 space-y-3">
            <p>
              {activeFeed === 'following' && !user
                ? 'Silakan login untuk melihat pin dari kreator yang Anda ikuti.'
                : activeFeed === 'following'
                  ? 'Belum ada pin dari kreator yang Anda ikuti.'
                  : 'Tidak ada pin untuk ditampilkan.'}
            </p>
            {activeFeed === 'following' && !user && (
              <button
                type="button"
                onClick={() => router.push('/login')}
                className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-full hover:bg-primary-dark transition"
              >
                Login Sekarang
              </button>
            )}
            {searchQuery && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="px-4 py-2 bg-gray-200 text-gray-800 text-sm font-medium rounded-full hover:bg-gray-300 transition"
              >
                Reset Pencarian
              </button>
            )}
          </div>
        ) : (
          <Masonry
            breakpointCols={breakpointColumnsObj}
            className="masonry-grid"
            columnClassName="masonry-grid_column"
          >
            {pins.map((pin, index) => (
              <div key={`${pin.id}-${index}`} onClick={() => handleOpenPinDetail(pin)}>
                <PinCard 
                  pin={pin} 
                  index={index} 
                  ref={index === pins.length - 1 ? lastPinRef : null} 
                />
              </div>
            ))}
          </Masonry>
        )}

        {loading && pins.length > 0 && <div className="text-center py-8"><LoadingSpinner /></div>}

        {!hasMore && activeFeed === 'following' && pins.length > 0 && (
          <div className="text-center py-8 text-gray-400 text-xs">
            <p>Anda sudah melihat semua pin terbaru dari kreator yang Anda ikuti.</p>
          </div>
        )}
      </main>

      {selectedPin && (
        <PinDetailModal 
          pin={selectedPin}
          isOpen={!!selectedPin} 
          onClose={handleClosePinDetail}
          onPinDeleted={(deletedId) => {
            setPins(prev => prev.filter(p => p.id !== deletedId));
            handleClosePinDetail();
          }}
        />
      )}
      <PinCreateModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} onPinCreated={handlePinCreated} />
    </div>
  );
}