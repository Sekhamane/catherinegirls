import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const AuthTest = () => {
  const [authState, setAuthState] = useState<any>({});
  const [testData, setTestData] = useState<any>({});

  const testAuth = async () => {
    console.log('=== STARTING AUTH TEST ===');
    
    // Test 1: Check current session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    console.log('🔐 Session:', session);
    console.log('❌ Session Error:', sessionError);
    
    // Test 2: Try to sign in anonymously
    const { data: authData, error: authError } = await supabase.auth.signInAnonymously();
    console.log('👤 Auth Data:', authData);
    console.log('❌ Auth Error:', authError);
    
    // Test 3: Get new session
    const { data: { session: newSession } } = await supabase.auth.getSession();
    console.log('🆕 New Session:', newSession);
    
    setAuthState({
      session,
      sessionError,
      authData,
      authError,
      newSession
    });

    // Test 4: Try to insert data
    if (newSession?.user) {
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .insert([{
            user_id: newSession.user.id,
            full_name: 'Auth Test User',
            age: 16,
            grade: 10,
            school: 'St Catherine High School'
          }])
          .select();

        console.log('✅ Profile Insert:', profileData);
        console.log('❌ Profile Error:', profileError);

        setTestData({
          profileData,
          profileError
        });
      } catch (error) {
        console.error('❌ Insert failed:', error);
      }
    }
  };

  useEffect(() => {
    testAuth();
  }, []);

  return (
    <div className="p-8">
      <Card>
        <CardHeader>
          <CardTitle>Authentication Test</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={testAuth} className="mb-4">
            Run Auth Test
          </Button>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Auth State</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs bg-muted p-2 rounded max-h-60 overflow-auto">
                  {JSON.stringify(authState, null, 2)}
                </pre>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Test Data</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs bg-muted p-2 rounded max-h-60 overflow-auto">
                  {JSON.stringify(testData, null, 2)}
                </pre>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthTest;