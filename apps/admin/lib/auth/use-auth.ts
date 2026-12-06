'use client';
import { useEffect, useState, createContext, useContext } from 'react';
import * as React from 'react';
import type { User } from '@supabase/supabase-js';
import { getBrowserClient } from '@repo/database';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<AuthContextValue>({
  user: null,
  loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = getBrowserClient();
    client.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: sub } = client.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await getBrowserClient().auth.signOut();
    setUser(null);
  };

  return React.createElement(AuthCtx.Provider, { value: { user, loading, signOut } }, children);
}

export function useAuth() {
  return useContext(AuthCtx);
}
