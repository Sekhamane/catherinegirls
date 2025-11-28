import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Heart, Trophy, ArrowLeft, Mail, AlertTriangle, CheckCircle2, Award } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { saveGameScore, getProgress } from "@/utils/progressStorage";
import { AVAILABLE_BADGES } from "@/types/badges";

interface PhishingEmail {
  id: number;
  subject: string;
  sender: string;
  content: string;
  isPhishing: boolean;
  explanation: string;
}

const emails: PhishingEmail[] = [
  {
    id: 1,
    subject: "Urgent: Your account will be closed!",
    sender: "security@paypa1.com",
    content: "Dear user, your account has been compromised. Click here immediately to verify your identity or your account will be permanently deleted within 24 hours!",
    isPhishing: true,
    explanation: "Red flags: Urgent language, suspicious sender domain (paypa1 instead of paypal), threats, and asking you to click a link."
  },
  {
    id: 2,
    subject: "Monthly Newsletter - March 2024",
    sender: "newsletter@school.ac.ls",
    content: "Hello students! Here's this month's school newsletter with updates on upcoming events, exam schedules, and sports activities.",
    isPhishing: false,
    explanation: "This is legitimate: Official school domain, normal subject, no urgency or suspicious requests."
  },
  {
    id: 3,
    subject: "You've won $1,000,000!",
    sender: "winner@lottery-international.biz",
    content: "Congratulations! You've been selected as the winner of our international lottery. Send us your bank details to claim your prize!",
    isPhishing: true,
    explanation: "Red flags: Too good to be true, asking for bank details, suspicious domain (.biz), and you didn't enter any lottery."
  },
  {
    id: 4,
    subject: "Assignment Reminder: Due Tomorrow",
    sender: "teacher@stcatherine.edu.ls",
    content: "Hi class, just a reminder that your cybersecurity project is due tomorrow. Please submit it through the school portal.",
    isPhishing: false,
    explanation: "This is legitimate: School email domain, normal teacher communication, directs to official school portal."
  },
  {
    id: 5,
    subject: "Free iPhone - Click Now!!!",
    sender: "gifts@amazing-offers.xyz",
    content: "You are one of 10 lucky winners! Click this link NOW to claim your FREE iPhone 15 Pro Max! Hurry, offer expires in 1 hour!",
    isPhishing: true,
    explanation: "Red flags: Free expensive item, excessive urgency, suspicious domain (.xyz), too many exclamation marks."
  },
  {
    id: 6,
    subject: "Library Book Return Notice",
    sender: "library@stcatherine.edu.ls",
    content: "Dear student, this is a reminder that you have 2 library books due next week. Please return them to avoid late fees.",
    isPhishing: false,
    explanation: "This is legitimate: Official school library domain, normal administrative message, reasonable request."
  },
  {
    id: 7,
    subject: "Password Reset Request",
    sender: "noreply@facebo0k.com",
    content: "We received a password reset request for your account. If this wasn't you, click here immediately to secure your account!",
    isPhishing: true,
    explanation: "Red flags: Suspicious domain (facebo0k with zero instead of o), creating panic, unsolicited password reset."
  },
  {
    id: 8,
    subject: "Parent-Teacher Conference Schedule",
    sender: "admin@stcatherine.edu.ls",
    content: "Dear parents and students, parent-teacher conferences are scheduled for next Friday. Please check the school website for your time slot.",
    isPhishing: false,
    explanation: "This is legitimate: Official school domain, normal school communication, directs to official website."
  }
];

const PhishingGame = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentEmailIndex, setCurrentEmailIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [shuffledEmails, setShuffledEmails] = useState<PhishingEmail[]>([]);

  useEffect(() => {
    // Shuffle emails when game starts
    const shuffled = [...emails].sort(() => Math.random() - 0.5);
    setShuffledEmails(shuffled);
  }, []);

  const currentEmail = shuffledEmails[currentEmailIndex];

  const handleAnswer = (userSaysPhishing: boolean) => {
    if (!currentEmail) return;

    const isCorrect = userSaysPhishing === currentEmail.isPhishing;

    if (isCorrect) {
      setScore(score + 10);
      toast({
        title: "Correct! 🎉",
        description: `+10 points`,
      });
    } else {
      setLives(lives - 1);
      toast({
        title: "Wrong! ❌",
        description: "You lost a life",
        variant: "destructive",
      });
    }

    setShowExplanation(true);
  };

  const handleNext = () => {
    if (lives <= 0 || currentEmailIndex + 1 >= shuffledEmails.length) {
      // Save game score and check for badges
      const prevProgress = getProgress();
      const previousBadges = prevProgress.earnedBadges;
      
      const earnedBadges = saveGameScore('phishing', score);
      const newBadges = earnedBadges.filter(id => !previousBadges.includes(id));
      
      // Show badge notifications
      if (newBadges.length > 0) {
        newBadges.forEach(badgeId => {
          const badge = AVAILABLE_BADGES.find(b => b.id === badgeId);
          if (badge) {
            setTimeout(() => {
              toast({
                title: "🎉 New Badge Earned!",
                description: `${badge.icon} ${badge.name}: ${badge.description}`,
              });
            }, 500);
          }
        });
      }
      
      setGameOver(true);
    } else {
      setCurrentEmailIndex(currentEmailIndex + 1);
      setShowExplanation(false);
    }
  };

  const handleRestart = () => {
    const shuffled = [...emails].sort(() => Math.random() - 0.5);
    setShuffledEmails(shuffled);
    setCurrentEmailIndex(0);
    setScore(0);
    setLives(3);
    setGameOver(false);
    setShowExplanation(false);
  };

  if (shuffledEmails.length === 0) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Loading...</div>;
  }

  if (gameOver) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center animate-scale-in">
          <Trophy className="w-20 h-20 mx-auto mb-4 text-primary" />
          <h1 className="text-3xl font-bold mb-4">Game Over!</h1>
          <div className="mb-6">
            <p className="text-5xl font-bold text-primary mb-2">{score}</p>
            <p className="text-muted-foreground">Final Score</p>
          </div>
          <div className="space-y-3">
            <Button onClick={handleRestart} className="w-full" size="lg">
              Play Again
            </Button>
            <Button onClick={() => navigate("/dashboard")} variant="outline" className="w-full">
              Back to Dashboard
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
      <div className="container mx-auto max-w-4xl py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" />
              <span className="font-bold text-lg">{score}</span>
            </div>
            <div className="flex items-center gap-2">
              {[...Array(3)].map((_, i) => (
                <Heart
                  key={i}
                  className={`w-5 h-5 ${i < lives ? 'text-destructive fill-destructive' : 'text-muted-foreground'}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-10 h-10 text-primary" />
            <h1 className="text-3xl md:text-4xl font-bold">Phishing Detector</h1>
          </div>
          <p className="text-muted-foreground">Can you spot the phishing emails?</p>
          <div className="mt-4 text-sm text-muted-foreground">
            Email {currentEmailIndex + 1} of {shuffledEmails.length}
          </div>
        </div>

        {/* Email Card */}
        <Card className="p-6 mb-6 animate-fade-in border-2">
          <div className="flex items-start gap-4 mb-4">
            <div className="p-3 bg-primary/10 rounded-lg">
              <Mail className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-1">From: {currentEmail.sender}</div>
              <h2 className="text-xl font-bold mb-4">{currentEmail.subject}</h2>
              <p className="text-muted-foreground leading-relaxed">{currentEmail.content}</p>
            </div>
          </div>

          {showExplanation && (
            <div className={`mt-6 p-4 rounded-lg border-2 animate-fade-in ${
              currentEmail.isPhishing 
                ? 'bg-destructive/5 border-destructive/20' 
                : 'bg-success/5 border-success/20'
            }`}>
              <div className="flex items-start gap-3">
                {currentEmail.isPhishing ? (
                  <AlertTriangle className="w-5 h-5 text-destructive mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-success mt-0.5" />
                )}
                <div>
                  <p className="font-semibold mb-2">
                    {currentEmail.isPhishing ? "🚨 This is PHISHING!" : "✅ This is SAFE"}
                  </p>
                  <p className="text-sm text-muted-foreground">{currentEmail.explanation}</p>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Action Buttons */}
        {!showExplanation ? (
          <div className="grid grid-cols-2 gap-4">
            <Button
              onClick={() => handleAnswer(false)}
              size="lg"
              variant="outline"
              className="gap-2 h-16 text-lg border-2 hover:border-success hover:bg-success/10"
            >
              <CheckCircle2 className="w-5 h-5" />
              Safe Email
            </Button>
            <Button
              onClick={() => handleAnswer(true)}
              size="lg"
              variant="outline"
              className="gap-2 h-16 text-lg border-2 hover:border-destructive hover:bg-destructive/10"
            >
              <AlertTriangle className="w-5 h-5" />
              Phishing!
            </Button>
          </div>
        ) : (
          <Button onClick={handleNext} size="lg" className="w-full">
            {currentEmailIndex + 1 >= shuffledEmails.length ? "See Results" : "Next Email"}
          </Button>
        )}

        {/* Tips */}
        <Card className="mt-8 p-6 bg-primary/5 border-primary/20">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Phishing Detection Tips:
          </h3>
          <ul className="text-sm text-muted-foreground space-y-2">
            <li>• Check the sender's email address carefully</li>
            <li>• Look for urgent or threatening language</li>
            <li>• Be suspicious of offers that are too good to be true</li>
            <li>• Never click links from unknown senders</li>
            <li>• Verify requests through official channels</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default PhishingGame;