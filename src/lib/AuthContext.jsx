import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo } from 'react';
import { localBackend, supabase } from '@/api/localClient';
import { currentUrl } from '@/lib/authReturnTo';

export const authQuery = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: async () => {
    if (!supabase) return { user: null, error: { type: 'config', message: 'Supabase is not configured. Add the environment variables.' } };
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!session) return { user: null, error: null };
    return { user: await localBackend.auth.me(), error: null };
  },
  staleTime: Infinity,
  retry: false,
});
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);
  useEffect(() => {
    if (!supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      queryClient.invalidateQueries({ queryKey: authQuery.queryKey });
    });
    return () => subscription.unsubscribe();
  }, [queryClient]);
  const value = useMemo(() => ({
    user: data?.user ?? null,
    isAuthenticated: !!data?.user,
    isLoadingAuth: isPending,
    authError: data?.error ?? (error ? { type: 'unknown', message: error.message ?? 'Failed to load session' } : null),
    refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
    logout: () => localBackend.auth.logout(),
    navigateToLogin: () => localBackend.auth.redirectToLogin(currentUrl()),
  }), [data, error, isPending, queryClient]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
