import { useEffect, useState } from 'react';

export interface MobileDeviceInfo {
  isMobile: boolean;
  isTouch: boolean;
  isLandscape: boolean;
  viewportWidth: number;
}

export function useMobileDevice(): MobileDeviceInfo {
  const [info, setInfo] = useState<MobileDeviceInfo>(() => {
    if (typeof window === 'undefined') {
      return { isMobile: false, isTouch: false, isLandscape: false, viewportWidth: 1280 };
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    return {
      isMobile: w < 768,
      isTouch,
      isLandscape: w > h,
      viewportWidth: w,
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isTouch =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;
      setInfo({
        isMobile: w < 768,
        isTouch,
        isLandscape: w > h,
        viewportWidth: w,
      });
    };

    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return info;
}
