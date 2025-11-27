// src/pages/VerifyEmail.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mail, CheckCircle, ArrowRight, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { 
  resendVerificationEmail, 
  getPendingVerification, 
  clearPendingVerification,
  checkEmailVerification 
} from "@/utils/authStorage";

const VerifyEmail = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [pendingUser, setPendingUser] = useState<{ email: string; fullName: string } | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendCount, setResendCount] = useState(0);
  const [canResend, setCanResend] = useState(true);

  useEffect(() => {
    // Get pending verification data from authStorage
    const pending = getPendingVerification();
    if (pending) {
      setPendingUser(pending);
    } else {
      navigate('/login');
    }
  }, [navigate]);

  // Cooldown timer for resend button
  useEffect(() => {
    if (resendCount > 0) {
      setCanResend(false);
      const timer = setTimeout(() => {
        setCanResend(true);
      }, 30000); // 30 second cooldown
      return () => clearTimeout(timer);
    }
  }, [resendCount]);

  const handleResendEmail = async () => {
    if (!pendingUser?.email || !canResend) return;

    setIsResending(true);
    try {
      await resendVerificationEmail(pendingUser.email);
      setResendCount(prev => prev + 1);
      
      toast({
        title: "Email Resent! 📧",
        description: `Verification link sent to ${pendingUser.email}`,
        duration: 5000,
      });

    } catch (error: any) {
      console.error('❌ Resend error:', error);
      toast({
        title: "Resend Failed",
        description: error.message || "Unable to resend verification email.",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleCheckVerification = async () => {
    try {
      const isVerified = await checkEmailVerification();
      if (isVerified) {
        toast({
          title: "Email Verified! 🎉",
          description: "Your email has been verified successfully!",
        });
        clearPendingVerification();
        navigate('/login');
      } else {
        toast({
          title: "Not Verified Yet",
          description: "Please click the verification link in your email.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Verification Check Failed",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };

  const handleContinue = () => {
    clearPendingVerification();
    navigate('/login');
  };

  if (!pendingUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-green-100 rounded-full">
              <Mail className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <CardTitle className="text-2xl">Check Your Email</CardTitle>
          <CardDescription>
            We've sent a confirmation link to your email address
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            We sent an email to <strong>{pendingUser.email}</strong>. 
            Click the link in the email to verify your account.
          </p>
          
          <div className="bg-blue-50 p-4 rounded-lg text-left">
            <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              What's next?
            </h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Check your inbox (and spam folder)</li>
              <li>• Click the verification link in the email</li>
              <li>• Return here to continue</li>
              {resendCount > 0 && (
                <li className="text-green-600 font-medium">
                  • ✓ Email sent ({resendCount}x)
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-2">
            <Button 
              onClick={handleResendEmail} 
              variant="outline" 
              className="w-full gap-2"
              disabled={isResending || !canResend}
            >
              {isResending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Resend Verification Email
                  {!canResend && " (30s)"}
                </>
              )}
            </Button>

            <Button 
              onClick={handleCheckVerification}
              variant="ghost" 
              size="sm"
              className="w-full"
            >
              I've verified my email
            </Button>
          </div>

          <Button onClick={handleContinue} className="w-full gap-2 mt-4">
            Return to Login
            <ArrowRight className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default VerifyEmail;