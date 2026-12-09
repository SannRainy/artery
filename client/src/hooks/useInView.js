// client/src/hooks/useInView.js
import { useState, useEffect, useRef } from 'react';

export const useInView = (options) => {
  const containerRef = useRef(null);
  const [isInView, setIsInView] = useState(false);
  const threshold = options?.threshold ?? 0.1;
  const rootMargin = options?.rootMargin ?? '0px';

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold, rootMargin }
    );

    const currentRef = containerRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
      observer.disconnect();
    };
  }, [threshold, rootMargin]);

  return [containerRef, isInView];
};