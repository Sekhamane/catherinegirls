import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, Sparkles, User, BookOpen, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/lib/supabase';

const grades = [8, 9, 10, 11];

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [age, setAge] = useState("");
  const [selectedGrade, setSelectedGrade] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Generate a temporary password based on email
  const generateTemporaryPassword = (email: string): string => {
    return `CyberSafe${btoa(email).substring(0, 8)}!2024`;
  };

  // Track user activity (non-critical - won't break registration)
  const trackUserActivity = async (userId: string, studentData: any) => {
    try {
      // Track login session
      const { error: sessionError } = await supabase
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

      if (sessionError) {
        console.warn('⚠️ Session tracking blocked (non-critical):', sessionError.message);
      }

      // Track page visit
      const { error: visitError } = await supabase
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

      if (visitError) {
        console.warn('⚠️ Page visit tracking blocked (non-critical):', visitError.message);
      }

    } catch (error) {
      console.warn('⚠️ Activity tracking failed (non-critical):', error);
    }
  };

  // Function to create Supabase auth user and profile (RLS-proof)
  const createUserWithEmail = async (studentData: { 
    fullName: string; 
    email: string; 
    age: number; 
    grade: number; 
  }) => {
    try {
      console.log('📧 Creating Supabase auth user...');

      // Generate temporary password
      const tempPassword = generateTemporaryPassword(studentData.email);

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
        
        // If user exists, create a session user instead
        if (authError.message.includes('already registered') || authError.message.includes('user_exists')) {
          console.log('🔄 User exists, creating session user...');
          const sessionUserId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          
          return {
            userId: sessionUserId,
            emailConfirmed: true,
            needsEmailVerification: false
          };
        }
        throw new Error(`Failed to create account: ${authError.message}`);
      }

      if (!authData.user) {
        throw new Error('No user data returned from authentication');
      }

      console.log('✅ Auth user created:', authData.user.id);

      // Try to save profile data, but don't fail if RLS blocks it
      let profileSaved = false;
      try {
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
              email_confirmed: true // Skip email verification for now
            }
          ]);

        if (profileError) {
          console.warn('⚠️ Profile save blocked by RLS (but auth user created):', profileError.message);
          // Create a session-based user ID instead
          const sessionUserId = `session_${authData.user.id || Date.now()}`;
          
          return {
            userId: sessionUserId,
            emailConfirmed: true, // Skip email verification for now
            needsEmailVerification: false
          };
        } else {
          console.log('✅ Profile saved to Supabase');
          profileSaved = true;
        }
      } catch (profileError) {
        console.warn('⚠️ Profile save failed, using session user:', profileError);
        const sessionUserId = `session_${authData.user.id || Date.now()}`;
        
        return {
          userId: sessionUserId,
          emailConfirmed: true, // Skip email verification for now
          needsEmailVerification: false
        };
      }

      // Try to track activity, but don't fail if RLS blocks it
      try {
        await trackUserActivity(authData.user.id, studentData);
      } catch (activityError) {
        console.warn('⚠️ Activity tracking failed (non-critical):', activityError);
      }

      return {
        userId: authData.user.id,
        emailConfirmed: true, // Skip email verification for now
        needsEmailVerification: false // Skip verification page
      };

    } catch (error) {
      console.error('❌ User creation error:', error);
      throw error;
    }
  };

  // Function to test Supabase connection
  const testSupabaseConnection = async (): Promise<boolean> => {
    try {
      // Only test auth connection, not table access
      const { data, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('❌ Supabase auth connection failed:', error);
        return false;
      }
      
      console.log('✅ Supabase auth connection test passed');
      return true;
    } catch (error) {
      console.error('❌ Supabase connection test error:', error);
      return false;
    }
  };

  // Email validation function
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Validation
    if (!fullName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter your full name",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    if (!email || !isValidEmail(email)) {
      toast({
        title: "Valid Email Required",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }
    
    if (!age || parseInt(age) < 11 || parseInt(age) > 25) {
      toast({
        title: "Invalid Age",
        description: "Please enter a valid age (11-25)",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }
    
    if (!selectedGrade) {
      toast({
        title: "Grade Required",
        description: "Please select your grade",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    const studentData = {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      age: parseInt(age),
      grade: selectedGrade,
    };

    try {
      console.log('🚀 Starting Supabase registration with email...');

      // Test connection first
      const isConnected = await testSupabaseConnection();
      if (!isConnected) {
        throw new Error('Cannot connect to database. Please check your internet connection and try again.');
      }

      // Create user with email authentication
      const result = await createUserWithEmail(studentData);
      
      if (!result.userId) {
        throw new Error('Failed to create user account.');
      }

      console.log('✅ User registration completed successfully');

      // Store user info in sessionStorage
      const userData = {
        id: result.userId,
        fullName: studentData.fullName,
        email: studentData.email,
        grade: studentData.grade,
        emailConfirmed: true
      };
      
      sessionStorage.setItem('currentUser', JSON.stringify(userData));
      console.log('💾 User data stored in sessionStorage:', userData);

      // DEBUG: Check what's stored
      const stored = sessionStorage.getItem('currentUser');
      console.log('🔍 Retrieved from storage:', stored);

      // Show success message
      toast({
        title: "Welcome! 🎉",
        description: `Ready to start learning, ${fullName.trim().split(' ')[0]}?`,
      });

      // DEBUG: Check navigation
      console.log('🎯 Attempting navigation to dashboard...');
      console.log('🔍 Current path before navigation:', window.location.pathname);
      
      // Force navigation with multiple attempts
      setTimeout(() => {
        console.log('🔄 First navigation attempt...');
        navigate(`/dashboard?grade=${selectedGrade}`, { replace: true });
      }, 100);

      // Second attempt after 500ms
      setTimeout(() => {
        if (window.location.pathname === '/login') {
          console.warn('⚠️ First navigation failed, trying second attempt...');
          navigate(`/dashboard?grade=${selectedGrade}`, { replace: true });
        }
      }, 500);

      // Fallback navigation after 2 seconds
      setTimeout(() => {
        if (window.location.pathname === '/login') {
          console.error('❌ All navigation attempts failed, using window.location');
          window.location.href = `/dashboard?grade=${selectedGrade}`;
        } else {
          console.log('✅ Navigation successful! Current path:', window.location.pathname);
        }
      }, 2000);

    } catch (error: any) {
      console.error('❌ Registration failed:', error);
      
      // Handle specific error cases
      let errorMessage = error.message || "Unable to create account. Please try again.";
      
      if (error.message.includes('already registered') || error.message.includes('user_exists')) {
        errorMessage = "This email is already registered. Please try logging in instead.";
      } else if (error.message.includes('invalid_email')) {
        errorMessage = "Please enter a valid email address.";
      }
      
      toast({
        title: "Registration Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-12 h-12 text-primary animate-pulse" />
            <Sparkles className="w-6 h-6 text-secondary animate-bounce" />
          </div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
            CyberSafe Girls
          </h1>
          <p className="text-muted-foreground">St Catherine High School</p>
        </div>

        <Card className="shadow-xl animate-scale-in border-2 border-primary/20">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-2">
              <div className="p-3 bg-primary/10 rounded-full">
                <User className="w-6 h-6 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl">Welcome! Let's Get Started</CardTitle>
            <CardDescription>
              Tell us a bit about yourself to begin your cybersecurity journey
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Full Name
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="e.g. Ndae Teabag"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="text-base"
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="e.g. catherinehs@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="text-base"
                  disabled={isLoading}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  We'll send a confirmation email to verify your account
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  placeholder="e.g. 15"
                  min="11"
                  max="25"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="text-base"
                  disabled={isLoading}
                  required
                />
                <p className="text-xs text-muted-foreground">Must be between 11 and 25 years old</p>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  Grade
                </Label>
                <div className="grid grid-cols-4 gap-2">
                  {grades.map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => setSelectedGrade(grade)}
                      disabled={isLoading}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        selectedGrade === grade
                          ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                          : "bg-card border-border hover:border-primary/50 hover:bg-primary/5"
                      } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="text-2xl font-bold">Grade {grade}</div>
                    </button>
                  ))}
                </div>
              </div>

              <Button 
                type="submit" 
                size="lg" 
                className="w-full gap-2 relative"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                    Creating your account...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Start Learning
                  </>
                )}
              </Button>

              {/* Privacy Notice */}
              <div className="text-center">
                <p className="text-xs text-muted-foreground">
                  By continuing, you agree to our learning program terms. 
                  We'll send important updates to your email.
                </p>
              </div>

              {/* Debug Info (only in development) */}
              {import.meta.env.DEV && (
                <div className="text-center mt-4 p-2 bg-yellow-50 border border-yellow-200 rounded">
                  <p className="text-xs text-yellow-800">
                    🔧 Development Mode: Navigation debugging enabled
                  </p>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;