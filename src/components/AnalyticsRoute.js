'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function AnalyticsRoute() {
  const pathname = usePathname();
  useEffect(() => {
    window.dispatchEvent(new Event('ck-route'));
  }, [pathname]);
  return null;
}
