'use client';

import { useEffect } from 'react';
import { useAuth } from '@/lib/auth-store';

// Restores the session (via refresh cookie) once on mount.
export function AuthBootstrap() {
  const bootstrap = useAuth((s) => s.bootstrap);
  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);
  return null;
}
