import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase, Profile, Student, Staff } from '../lib/supabase';

type AuthUser = {
  user: User | null;
  profile: Profile | null;
  student: Student | null;
  staff: Staff | null;
  loading: boolean;
};

type AuthContextType = AuthUser & {
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, role: 'student' | 'staff', additionalData: Record<string, unknown>) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthUser>({
    user: null,
    profile: null,
    student: null,
    staff: null,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;

    const fetchUserData = async (sessionUser: User) => {
      const userId = sessionUser.id;
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();

        if (error || !profile) {
          if (mounted) {
            setAuthState(prev => ({ ...prev, loading: false }));
          }
          return;
        }

        const roleDataPromise = profile.role === 'student'
          ? supabase.from('students').select('*, profiles(*)').eq('user_id', userId).maybeSingle()
          : profile.role === 'staff'
            ? supabase.from('staff').select('*, profiles(*)').eq('user_id', userId).maybeSingle()
            : Promise.resolve({ data: null });

        const [{ data: roleData }] = await Promise.all([roleDataPromise]);

        if (!mounted) return;

        setAuthState({
          user: sessionUser,
          profile,
          student: profile.role === 'student' ? roleData : null,
          staff: profile.role === 'staff' ? roleData : null,
          loading: false,
        });
      } catch (error) {
        console.error('Error fetching user data:', error);
        if (mounted) {
          setAuthState(prev => ({ ...prev, loading: false }));
        }
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        fetchUserData(session.user);
      } else if (event === 'SIGNED_OUT') {
        if (mounted) {
          setAuthState({
            user: null,
            profile: null,
            student: null,
            staff: null,
            loading: false,
          });
        }
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchUserData(session.user);
      } else if (mounted) {
        setAuthState(prev => ({ ...prev, loading: false }));
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (!authState.user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', authState.user.id)
      .maybeSingle();

    let student = null;
    let staff = null;

    if (profile?.role === 'student') {
      const { data } = await supabase
        .from('students')
        .select('*, profiles(*)')
        .eq('user_id', authState.user.id)
        .maybeSingle();
      student = data;
    } else if (profile?.role === 'staff') {
      const { data } = await supabase
        .from('staff')
        .select('*, profiles(*)')
        .eq('user_id', authState.user.id)
        .maybeSingle();
      staff = data;
    }

    setAuthState(prev => ({
      ...prev,
      profile,
      student,
      staff,
    }));
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    role: 'student' | 'staff',
    additionalData: Record<string, unknown>
  ) => {
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error('User creation failed');

      // Run inserts in parallel
      const profilePromise = supabase.from('profiles').insert({
        user_id: data.user.id,
        email,
        full_name: fullName,
        role,
      });

      let rolePromise;
      if (role === 'student') {
        rolePromise = supabase.from('students').insert({
          user_id: data.user.id,
          profile_id: data.user.id,
          roll_number: additionalData.roll_number,
          department: additionalData.department,
          semester: additionalData.semester,
          phone: additionalData.phone || null,
          address: additionalData.address || null,
        });
      } else {
        rolePromise = supabase.from('staff').insert({
          user_id: data.user.id,
          profile_id: data.user.id,
          employee_id: additionalData.employee_id,
          department: additionalData.department,
          designation: additionalData.designation,
          phone: additionalData.phone || null,
        });
      }

      await Promise.all([profilePromise, rolePromise]);

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setAuthState({
      user: null,
      profile: null,
      student: null,
      staff: null,
      loading: false,
    });
  };

  return (
    <AuthContext.Provider value={{ ...authState, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
