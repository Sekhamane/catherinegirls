import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, XCircle, Trophy, Sparkles, Award } from "lucide-react";
import Certificate from "./Certificate";
import { saveQuizResult, getBadge } from "@/utils/progressStorage";
import html2canvas from "html2canvas";
import { supabase } from '@/lib/supabase'; // Adjust path to your Supabase client

interface Question {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface QuizProps {
  questions: Question[];
  topicTitle: string;
  topicId: string;
}

const Quiz = ({ questions, topicTitle, topicId }: QuizProps) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [showNameInput, setShowNameInput] = useState(true);
  const [showCertificate, setShowCertificate] = useState(false);

  // Function to save quiz result to Supabase
  const saveQuizResultToSupabase = async (result: any) => {
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        console.error('Error getting user:', userError);
        return;
      }

      const { data, error } = await supabase
        .from('quiz_results')
        .insert([
          {
            user_id: user?.id,
            student_name: result.studentName,
            topic_id: result.topicId,
            topic_title: result.topicTitle,
            score: result.score,
            total_questions: result.totalQuestions,
            percentage: result.percentage,
            completed_at: new Date().toISOString(),
          }
        ])
        .select();

      if (error) {
        console.error('Error saving quiz result to Supabase:', error);
      } else {
        console.log('Quiz result saved to Supabase:', data);
        
        // Check for badges and save them too
        await checkAndAwardBadges(result, user?.id);
      }
    } catch (error) {
      console.error('Error saving to Supabase:', error);
    }
  };

  // Function to check and award badges
  const checkAndAwardBadges = async (result: any, userId: string | undefined) => {
    const badge = getBadge(result.percentage);
    
    if (!userId) {
      console.error('No user ID available for badge awarding');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_badges')
        .insert([
          {
            user_id: userId,
            badge_name: badge.name,
            badge_emoji: badge.emoji,
            badge_color: badge.color,
            topic_id: result.topicId,
            topic_title: result.topicTitle,
            earned_at: new Date().toISOString(),
            percentage_achieved: result.percentage
          }
        ])
        .select();

      if (error) {
        console.error('Error saving badge to Supabase:', error);
      } else {
        console.log('Badge saved to Supabase:', data);
      }
    } catch (error) {
      console.error('Error saving badge:', error);
    }
  };

  // Function to save or update user profile
  const saveUserProfile = async (name: string) => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        console.error('Error getting user:', userError);
        return;
      }

      if (user) {
        const { data, error } = await supabase
          .from('profiles')
          .upsert([
            {
              user_id: user.id,
              full_name: name.trim(),
              updated_at: new Date().toISOString(),
            }
          ])
          .select();

        if (error) {
          console.error('Error saving profile:', error);
        } else {
          console.log('Profile saved/updated in Supabase:', data);
        }
      }
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  };

  const handleAnswerClick = (index: number) => {
    if (selectedAnswer === null) {
      setSelectedAnswer(index);
      setShowResult(true);
      
      if (index === questions[currentQuestion].correct) {
        setScore(score + 1);
      }
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setQuizCompleted(true);
    }
  };

  const handleRestart = () => {
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);
    setQuizCompleted(false);
    setShowCertificate(false);
  };

  const handleStartQuiz = async () => {
    if (studentName.trim()) {
      // Save user profile to Supabase
      await saveUserProfile(studentName);
      setShowNameInput(false);
    }
  };

  const handleViewCertificate = async () => {
    const percentage = Math.round((score / questions.length) * 100);
    const result = {
      topicId,
      topicTitle,
      score,
      totalQuestions: questions.length,
      percentage,
      completedAt: new Date().toLocaleDateString(),
      studentName,
    };
    
    // Save to localStorage (keep this if you need it)
    saveQuizResult(result);
    
    // NEW: Save to Supabase database
    await saveQuizResultToSupabase(result);
    
    setShowCertificate(true);
  };

  const handleDownloadCertificate = async () => {
    const certificateElement = document.getElementById("certificate");
    if (certificateElement) {
      const canvas = await html2canvas(certificateElement, {
        scale: 2,
        backgroundColor: "#ffffff",
      });
      const link = document.createElement("a");
      link.download = `${studentName.replace(/\s+/g, "_")}_${topicTitle.replace(/\s+/g, "_")}_Certificate.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
  };

  const progress = ((currentQuestion + 1) / questions.length) * 100;
  const percentage = Math.round((score / questions.length) * 100);

  if (showNameInput) {
    return (
      <Card className="p-8 max-w-md mx-auto animate-fade-in">
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <div className="text-6xl mb-4">📝</div>
            <h2 className="text-2xl font-bold">Before You Start</h2>
            <p className="text-muted-foreground">
              Enter your full name to personalize your certificate!
            </p>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="studentName">Full Name</Label>
              <Input
                id="studentName"
                placeholder="e.g. Sekhamane Sekhamane"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleStartQuiz()}
              />
            </div>
            
            <Button 
              onClick={handleStartQuiz} 
              disabled={!studentName.trim()}
              className="w-full gap-2"
              size="lg"
            >
              <Sparkles className="w-5 h-5" />
              Start Quiz
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (showCertificate) {
    return (
      <div className="animate-fade-in">
        <Certificate
          studentName={studentName}
          topicTitle={topicTitle}
          score={score}
          totalQuestions={questions.length}
          date={new Date().toLocaleDateString()}
          onDownload={handleDownloadCertificate}
        />
        <div className="text-center mt-6">
          <Button onClick={handleRestart} variant="outline" size="lg" className="gap-2">
            <Sparkles className="w-5 h-5" />
            Take Another Quiz
          </Button>
        </div>
      </div>
    );
  }

  if (quizCompleted) {
    const isPerfect = score === questions.length;
    const isGood = percentage >= 70;
    const badge = getBadge(percentage);
    
    return (
      <Card className="p-8 text-center animate-bounce-in">
        <div className="mb-6">
          <div className={`text-8xl mb-4 ${isPerfect || isGood ? "animate-celebrate" : ""}`}>
            {badge.emoji}
          </div>
        </div>
        
        <div className="mb-6 p-6 bg-gradient-to-br from-primary/10 to-accent/10 rounded-lg border-2 border-primary/20">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Award className={`w-8 h-8 ${badge.color}`} />
            <h3 className={`text-2xl font-bold ${badge.color}`}>
              {badge.name}
            </h3>
          </div>
          <p className="text-sm text-muted-foreground">Achievement Unlocked!</p>
        </div>
        
        <h2 className="text-3xl font-bold mb-4">
          {isPerfect ? "Perfect Score! 🏆" : isGood ? "Great Job! ⭐" : "Keep Learning! 💪"}
        </h2>
        
        <div className="text-6xl font-bold mb-4 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          {score}/{questions.length}
        </div>
        
        <p className="text-xl text-muted-foreground mb-6">
          {isPerfect 
            ? "You're a cybersecurity superstar! You got every question right! ✨" 
            : isGood 
            ? "Awesome work! You really understand this topic! Keep it up! 🌟"
            : "Good effort! Review the material and try again. You've got this! 💪"}
        </p>
        
        <div className="bg-muted rounded-lg p-6 mb-6">
          <div className="text-sm text-muted-foreground mb-2">Your Score</div>
          <Progress value={percentage} className="h-4 mb-2" />
          <div className="text-2xl font-bold">{percentage}%</div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={handleViewCertificate} size="lg" className="gap-2">
            <Award className="w-5 h-5" />
            View Certificate
          </Button>
          <Button onClick={handleRestart} variant="outline" size="lg" className="gap-2">
            <Sparkles className="w-5 h-5" />
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  const question = questions[currentQuestion];
  const isCorrect = selectedAnswer === question.correct;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Question {currentQuestion + 1} of {questions.length}</span>
          <span>Score: {score}</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <Card className="p-6 md:p-8">
        <h3 className="text-xl md:text-2xl font-semibold mb-6">
          {question.question}
        </h3>

        <div className="space-y-3">
          {question.options.map((option, index) => {
            let buttonClass = "w-full p-4 text-left transition-all border-2 rounded-lg ";
            
            if (showResult) {
              if (index === question.correct) {
                buttonClass += "bg-success/10 border-success text-success-foreground";
              } else if (index === selectedAnswer) {
                buttonClass += "bg-destructive/10 border-destructive text-destructive-foreground";
              } else {
                buttonClass += "opacity-50";
              }
            } else if (selectedAnswer === index) {
              buttonClass += "bg-primary/10 border-primary";
            } else {
              buttonClass += "hover:bg-muted border-border hover:border-primary/50";
            }

            return (
              <button
                key={index}
                onClick={() => handleAnswerClick(index)}
                disabled={showResult}
                className={buttonClass}
              >
                <div className="flex items-center justify-between">
                  <span className="flex-1">{option}</span>
                  {showResult && index === question.correct && (
                    <CheckCircle2 className="w-6 h-6 text-success flex-shrink-0 ml-2" />
                  )}
                  {showResult && index === selectedAnswer && index !== question.correct && (
                    <XCircle className="w-6 h-6 text-destructive flex-shrink-0 ml-2" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {showResult && (
          <div className={`mt-6 p-4 rounded-lg border-l-4 ${
            isCorrect 
              ? "bg-success/10 border-success" 
              : "bg-destructive/10 border-destructive"
          }`}>
            <div className="flex items-start gap-3">
              {isCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-1" />
              ) : (
                <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-1" />
              )}
              <div>
                <p className="font-semibold mb-1">
                  {isCorrect ? "Correct! 🎉" : "Not quite! 💡"}
                </p>
                <p className="text-sm">{question.explanation}</p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {showResult && (
        <div className="flex justify-end">
          <Button onClick={handleNext} size="lg" className="gap-2">
            {currentQuestion < questions.length - 1 ? "Next Question" : "See Results"}
            <Sparkles className="w-5 h-5" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default Quiz;