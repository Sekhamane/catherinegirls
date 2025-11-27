import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { supabase } from '@/lib/supabase'; // Add Supabase import

const NotFound = () => {
  const location = useLocation();

  // Function to track 404 errors in Supabase
  const track404Error = async (pathname: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('error_logs')
        .insert([
          {
            user_id: user?.id || null,
            error_type: '404_not_found',
            pathname: pathname,
            user_agent: navigator.userAgent,
            resolved: false,
            occurred_at: new Date().toISOString()
          }
        ]);

      if (error) {
        console.error('Error tracking 404 in Supabase:', error);
      } else {
        console.log('404 error tracked in Supabase:', pathname);
      }
    } catch (error) {
      console.error('Error tracking 404:', error);
    }
  };

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
    
    // Track 404 error in Supabase
    track404Error(location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <div className="text-center p-8 max-w-md mx-auto">
        {/* Animated 404 Graphic */}
        <div className="mb-8 relative">
          <div className="text-8xl font-bold text-primary mb-4 animate-bounce">
            4<span className="text-secondary">0</span>4
          </div>
          <div className="absolute -top-4 -right-4 text-4xl">🔍</div>
        </div>

        {/* Main Message */}
        <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          Page Not Found
        </h1>
        
        <p className="text-lg text-muted-foreground mb-6">
          Oops! The page you're looking for doesn't exist or has been moved.
        </p>

        {/* Additional Help */}
        <div className="bg-muted/50 rounded-lg p-4 mb-6 text-sm text-muted-foreground">
          <p className="mb-2">You tried to access:</p>
          <code className="bg-background px-2 py-1 rounded text-xs font-mono break-all">
            {location.pathname}
          </code>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <a 
            href="/dashboard" 
            className="block w-full bg-primary text-primary-foreground py-3 px-6 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
          >
            🏠 Go to Dashboard
          </a>
          <a 
            href="/" 
            className="block w-full border border-primary text-primary py-3 px-6 rounded-lg font-semibold hover:bg-primary/10 transition-colors"
          >
            🎓 Start Learning
          </a>
          <button 
            onClick={() => window.history.back()} 
            className="block w-full text-muted-foreground py-3 px-6 rounded-lg font-semibold hover:bg-muted/50 transition-colors"
          >
            ↩️ Go Back
          </button>
        </div>

        {/* Support Contact */}
        <div className="mt-8 pt-6 border-t border-border">
          <p className="text-sm text-muted-foreground">
            Need help? Contact support if this problem persists.
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFound;