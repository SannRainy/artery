// client/src/components/pins/PinCard.jsx
import { useState, useEffect, forwardRef, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContexts';
import { toggleLikePin } from '../../services/pins';
import { FaHeart, FaRegHeart, FaComment } from 'react-icons/fa';
import { useInView } from '../../hooks/useInView';
import { getImageUrl } from '../../utils/helpers';
import Image from 'next/image';

const PinCard = forwardRef(({ pin, index }, ref) => {
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(pin?.is_liked || false);
  const [likeCount, setLikeCount] = useState(pin?.like_count || 0);
  const [aspectRatio, setAspectRatio] = useState(3 / 4);

  const [animationRef, isInView] = useInView({ threshold: 0.1, triggerOnce: true });

  const setRefs = useCallback(
    (node) => {
      animationRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [animationRef, ref]
  );
  
  useEffect(() => {
    setIsLiked(pin?.is_liked || false);
    setLikeCount(pin?.like_count || 0);
  }, [pin]);

  const handleLike = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (!user) return;

    const originalIsLiked = isLiked;
    const originalLikeCount = likeCount;
    setIsLiked(!originalIsLiked);
    setLikeCount(prevCount => originalIsLiked ? prevCount - 1 : prevCount + 1);

    try {
      const response = await toggleLikePin(pin.id);
      if (response && typeof response.liked === 'boolean' && typeof response.new_like_count === 'number') {
        setIsLiked(response.liked);
        setLikeCount(response.new_like_count);
      }
    } catch (err) {
      console.error('Error toggling like:', err);
      setIsLiked(originalIsLiked);
      setLikeCount(originalLikeCount);
    }
  };

  if (!pin) return null;
  const pinUser = pin.user || {};

  return (
    <div
      ref={setRefs}
      className={`transition-all duration-700 ease-out ${
        isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
      style={{ transitionDelay: `${(index % 20) * 50}ms` }}
    >
      <div className="group cursor-zoom-in rounded-2xl overflow-hidden bg-white dark:bg-gray-900 relative shadow-sm hover:shadow-lg transition-shadow">
        <div className="relative">

          <Image
            src={getImageUrl(pin.image_url)}
            alt={pin.title || 'Pin image'}
            width={500}
            height={500}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="w-full h-auto object-cover"
            onLoad={({ target }) => {
              const { naturalWidth, naturalHeight } = target;
              if (naturalWidth > 0 && naturalHeight > 0) {
                 setAspectRatio(naturalWidth / naturalHeight);
              }
            }}
            style={{ aspectRatio: aspectRatio }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
             <h3 className="text-white font-semibold text-md drop-shadow-md line-clamp-2">{pin.title}</h3>
          </div>
        </div>

        <div className="p-2.5 sm:p-3">
          <div className="flex justify-between items-center gap-1.5">
            <div className="flex items-center space-x-1.5 sm:space-x-2 min-w-0 flex-1">
              <div className="relative w-5 h-5 sm:w-6 sm:h-6 rounded-full overflow-hidden flex-shrink-0">
                  <Image
                    src={getImageUrl(pinUser.avatar_url, '/img/default-avatar.png')}
                    alt={pinUser.username || 'User avatar'}
                    layout="fill"
                    objectFit="cover"
                  />
              </div>
              <span className="text-[11px] sm:text-xs font-medium text-gray-700 dark:text-gray-200 truncate">
                {pinUser.username || 'Anonymous'}
              </span>
            </div>
            
            <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
              <button onClick={handleLike} disabled={!user} className={`flex items-center space-x-1 ${!user ? 'opacity-50' : 'text-gray-500 dark:text-gray-400 hover:text-red-500'}`}>
                {isLiked ? <FaHeart className="text-red-500 h-3 w-3 sm:h-3.5 sm:w-3.5" /> : <FaRegHeart className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
                <span className="text-[11px] sm:text-xs">{likeCount}</span>
              </button>
              <div className="flex items-center space-x-1 text-gray-500 dark:text-gray-400">
                <FaComment className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span className="text-[11px] sm:text-xs">{pin.comment_count || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

PinCard.displayName = 'PinCard';
export default PinCard;