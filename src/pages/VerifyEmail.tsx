// src/pages/VerifyEmail.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mail, CheckCircle, ArrowRight, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

import {
  resendVerificationEmail,
  getPendingVerification,
  clearPendingVerification,
} from "@/utils/authStorage";

const VerifyEmail = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [pendingUser, setPendingUser] = useState<{
    email: string;
    fullName: string;
  } | null>(null);

  const [isResending, setIsResending] = useState(false);
  const [resendCount, setResendCount] = useState(0);
  const [canResend, setCanResend] = useState(true);
  const [emailVerified, setEmailVerified] = useState(false);
  const [creatingProfile, setCreatingProfile] = useState(false);

  // Load pending verification info
  useEffect(() => {
    const pending = getPendingVerification();
    if (pending) {
      setPendingUser(pending);
    } else {
      navigate("/login");
    }
  }, [navigate]);

  // Cooldown timer
  useEffect(() => {
    if (resendCount > 0) {
      setCanResend(false);

      const timer = setTimeout(() => {
        setCanResend(true);
      }, 30000); // 30 seconds cooldown

      return () => clearTimeout(timer);
    }
  }, [resendCount]);

  // POLL for email verification every 3 seconds
  useEffect(() => {
    if (!pendingUser?.email) return;

    const interval = setInterval(async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) return;

      if (data.user?.email_confirmed_at) {
        clearInterval(interval);
        setEmailVerified(true);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [pendingUser]);

  // When verified → create profile → redirect to login
  useEffect(() => {
    const finishSetup = async () => {
      if (!emailVerified || !pendingUser) return;

      setCreatingProfile(true);

      const { data } = await supabase.auth.getUser();
      const user = data.user;

      if (!user) {
        toast({
          title: "Error",
          description: "Could not load user after verification.",
          variant: "destructive",
        });
        return;
      }

      // Insert profile into your table
      const { error: insertErr } = await supabase.from("profiles").insert({
        user_id: user.id,
        full_name: pendingUser.fullName,
        email: pendingUser.email,
        age: 0,
        grade: 0,
      });

      if (insertErr) {
        console.error(insertErr);
        toast({
          title: "Profile Error",
          description: "Failed to create profile.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Email Verified 🎉",
        description: "Your account is now verified.",
      });

      clearPendingVerification();
      navigate("/login");
    };

    finishSetup();
  }, [emailVerified, pendingUser, navigate, toast]);

  // Resend verification email
  const handleResendEmail = async () => {
    if (!pendingUser?.email || !canResend) return;

    setIsResending(true);

    try {
      await resendVerificationEmail(pendingUser.email);
      setResendCount((prev) => prev + 1);

      toast({
        title: "Email Resent! 📧",
        description: `A new verification link has been sent to ${pendingUser.email}`,
      });
    } catch (error: any) {
      console.error("❌ Resend error:", error);

      toast({
        title: "Resend Failed",
        description: error.message || "Unable to resend verification email.",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleContinue = () => {
    clearPendingVerification();
    navigate("/login");
  };

  if (!pendingUser) return null;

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
            We sent a verification email to{" "}
            <strong>{pendingUser.email}</strong>.
          </p>

          {!emailVerified ? (
            <p className="text-blue-600 font-medium text-sm">
              Waiting for verification...
            </p>
          ) : (
            <p className="text-green-600 font-medium text-sm">
              Email verified! Creating your account...
            </p>
          )}

          <div className="bg-blue-50 p-4 rounded-lg text-left">
            <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              What's next?
            </h4>

            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Check your inbox (and spam folder)</li>
              <li>• Click the verification link</li>
              <li>• Then return here and continue</li>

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
              disabled={isResending || !canResend || emailVerified}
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
          </div>

          <Button
            onClick={handleContinue}
            className="w-full gap-2 mt-4"
            disabled={creatingProfile}
          >
            Return to Login
            <ArrowRight className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default VerifyEmail;
