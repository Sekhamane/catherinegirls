// src/utils/authStorage.ts
import { supabase } from '@/lib/supabase';

export interface Student {
  id: string;
  fullName: string;
  email: string;
  age: number;
  grade: number;
  emailConfirmed?: boolean;
}

// Use the same key that Login.tsx is using
const SESSION_KEY = "currentUser"; // Changed from "cybersafe_current_user"
const PENDING_VERIFICATION_KEY = "cybersafe_pending_verification";

// Session Storage Functions
export const saveStudentToSession = (student: Student): void => {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(student));
};

export const getStudentFromSession = (): Student | null => {
  const stored = sessionStorage.getItem(SESSION_KEY);
  if (!stored) return null;
  
  try {
    return JSON.parse(stored);
  } catch (error) {
    console.error('❌ Error parsing session storage:', error);
    return null;
  }
};

export const clearStudentSession = (): void => {
  sessionStorage.removeItem(SESSION_KEY);
};

export const isUserInSession = (): boolean => {
  return getStudentFromSession() !== null;
};

// Pending Verification Functions
export const savePendingVerification = (data: { email: string; fullName: string }): void => {
  sessionStorage.setItem(PENDING_VERIFICATION_KEY, JSON.stringify(data));
};

export const getPendingVerification = (): { email: string; fullName: string } | null => {
  const stored = sessionStorage.getItem(PENDING_VERIFICATION_KEY);
  return stored ? JSON.parse(stored) : null;
};

export const clearPendingVerification = (): void => {
  sessionStorage.removeItem(PENDING_VERIFICATION_KEY);
};

// Email verification functions
export const resendVerificationEmail = async (email: string): Promise<void> => {
  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
    });

    if (error) throw error;
  } catch (error) {
    console.error('Resend verification error:', error);
    throw error;
  }
};

export const checkEmailVerification = async (): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.email_confirmed || false;
  } catch (error) {
    console.error('Email verification check error:', error);
    return false;
  }
};

// Supabase Auth Functions
export const createUserWithEmail = async (studentData: { 
  fullName: string; 
  email: string; 
  age: number; 
  grade: number; 
}): Promise<{ userId: string; emailConfirmed: boolean; needsEmailVerification: boolean }> => {
  try {
    console.log('📧 Creating Supabase auth user...');

    // Generate temporary password
    const tempPassword = `CyberSafe${btoa(studentData.email).substring(0, 8)}!2024`;

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: studentData.email,
      password: tempPassword,
      options: {
        data: {
          full_name: studentData.fullName,
          age: studentData.age,
          grade: studentData.grade,
          school: 'St Catherine High School'
        }
      }
    });

    if (authError) {
      console.error('❌ Auth creation failed:', authError);
      
      // If user exists, try signing in instead
      if (authError.message.includes('already registered') || authError.message.includes('user_exists')) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: studentData.email,
          password: tempPassword
        });
        
        if (signInError) {
          throw new Error('Account exists but cannot sign in. Please contact support.');
        }
        
        return {
          userId: signInData.user.id,
          emailConfirmed: signInData.user.email_confirmed || true,
          needsEmailVerification: false
        };
      }
      throw new Error(`Failed to create account: ${authError.message}`);
    }

    if (!authData.user) {
      throw new Error('No user data returned from authentication');
    }

    console.log('✅ Auth user created:', authData.user.id);

    // Save profile data
    const { error: profileError } = await supabase
      .from('profiles')
      .insert([
        {
          id: authData.user.id,
          email: studentData.email,
          full_name: studentData.fullName,
          age: studentData.age,
          grade: studentData.grade,
          school: 'St Catherine High School',
          last_login: new Date().toISOString(),
          login_count: 1,
          email_confirmed: authData.user.email_confirmed || false
        }
      ]);

    if (profileError) {
      console.error('❌ Profile save failed:', profileError);
      // Don't throw - we still have the auth user
    }

    // Track user activity
    await trackUserActivity(authData.user.id, studentData);

    return {
      userId: authData.user.id,
      emailConfirmed: authData.user.email_confirmed || false,
      needsEmailVerification: !authData.user.email_confirmed
    };

  } catch (error) {
    console.error('❌ User creation error:', error);
    throw error;
  }
};

// Track user activity
const trackUserActivity = async (userId: string, studentData: any) => {
  try {
    // Track login session
    await supabase
      .from('user_sessions')
      .insert([
        {
          user_id: userId,
          session_type: 'login',
          user_agent: navigator.userAgent,
          screen_resolution: `${window.screen.width}x${window.screen.height}`,
          grade: studentData.grade,
          age: studentData.age,
          created_at: new Date().toISOString()
        }
      ]);

    // Track page visit
    await supabase
      .from('page_visits')
      .insert([
        {
          user_id: userId,
          page_path: '/login',
          page_title: 'Login - User Registration',
          action_type: 'user_registered',
          selected_grade: studentData.grade,
          user_agent: navigator.userAgent,
          screen_resolution: `${window.screen.width}x${window.screen.height}`,
          visited_at: new Date().toISOString()
        }
      ]);
  } catch (error) {
    console.error('❌ Activity tracking error:', error);
  }
};

// Get current authenticated user
export const getCurrentAuthUser = async (): Promise<Student | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return null;
    }

    // Get profile data
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    const student: Student = {
      id: user.id,
      fullName: profile.full_name || user.user_metadata?.full_name || '',
      email: profile.email || user.email || '',
      age: profile.age || user.user_metadata?.age || 0,
      grade: profile.grade || user.user_metadata?.grade || 0,
      emailConfirmed: user.email_confirmed || profile.email_confirmed || false
    };

    return student;
  } catch (error) {
    console.error('Error getting auth user:', error);
    return null;
  }
};

// Check if user is authenticated
export const isAuthenticated = async (): Promise<boolean> => {
  try {
    // First check session storage for quick access
    const sessionUser = getStudentFromSession();
    if (sessionUser) return true;

    // Then check Supabase auth
    const { data: { session } } = await supabase.auth.getSession();
    return !!session;
  } catch (error) {
    console.error('Auth check error:', error);
    return false;
  }
};

// Login with email and password
export const loginWithEmail = async (email: string, password: string): Promise<Student | null> => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (data.user) {
      const student = await getCurrentAuthUser();
      if (student) {
        saveStudentToSession(student);
        return student;
      }
    }

    return null;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// Sync version of isAuthenticated for App.tsx
export const isAuthenticatedSync = (): boolean => {
  const user = getStudentFromSession();
  if (import.meta.env.DEV) {
    console.log('🔐 isAuthenticatedSync check:', user ? '✅ User found' : '❌ No user');
  }
  return user !== null;
};

// Logout function
export const logout = async (): Promise<void> => {
  try {
    const student = getStudentFromSession();
    
    if (student) {
      // Track logout event in Supabase
      await supabase
        .from('user_sessions')
        .insert([
          {
            user_id: student.id,
            session_type: 'logout',
            user_agent: navigator.userAgent,
            created_at: new Date().toISOString()
          }
        ]);
    }
    
    // Sign out from Supabase auth
    await supabase.auth.signOut();
    
    // Clear session storage
    clearStudentSession();
    clearPendingVerification();
    
    console.log('✅ User logged out successfully');
  } catch (error) {
    console.error('Error during logout:', error);
    // Still clear session even if tracking fails
    clearStudentSession();
    clearPendingVerification();
  }
};

// For backward compatibility
export const saveStudent = saveStudentToSession;
export const getStudent = getStudentFromSession;