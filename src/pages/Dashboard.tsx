import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Lock, Users, Lightbulb, Database, Smartphone, Award, Book, LogOut, Monitor, User, Gamepad2 } from "lucide-react";
import { getProgress } from "@/utils/progressStorage";
import { getStudentFromSession, logout } from "@/utils/authStorage";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/lib/supabase';

const topics = [
  {
    id: "ict-basics",
    title: "ICT Basics & Computer Literacy",
    icon: Monitor,
    description: "Master essential computer and internet skills for modern learning",
    color: "from-primary to-primary/80",
    category: "ICT Skills"
  },
  {
    id: "intro-cybersecurity",
    title: "Introduction to Cybersecurity",
    icon: Lightbulb,
    description: "What is cybersecurity and why it matters for your future",
    color: "from-primary to-primary/80",
    category: "Online Safety"
  },
  {
    id: "online-safety",
    title: "Online Safety & Privacy",
    icon: Shield,
    description: "Protect yourself online - passwords, personal info, and avoiding scams",
    color: "from-primary to-primary/80",
    category: "Online Safety"
  },
  {
    id: "device-security",
    title: "Device Security",
    icon: Smartphone,
    description: "Keep your phone and computer safe with updates, antivirus, and secure settings",
    color: "from-secondary to-secondary/80",
    category: "Device Security"
  },
  {
    id: "social-media",
    title: "Social Media & Digital Footprint",
    icon: Users,
    description: "Smart sharing habits, privacy settings, and protecting your online reputation",
    color: "from-accent to-accent/80",
    category: "Social Media Safety"
  },
  {
    id: "cyber-hygiene",
    title: "Basic Cyber Hygiene",
    icon: Database,
    description: "Recognize malware, safe downloads, and backup your important data",
    color: "from-secondary to-secondary/80",
    category: "Device Security"
  },
  {
    id: "password-security",
    title: "Password Power",
    icon: Lock,
    description: "Create strong passwords and use password managers like a pro",
    color: "from-primary to-primary/80",
    category: "Online Safety"
  }
];

interface DashboardProps {
  grade: number;
}

const Dashboard = ({ grade }: DashboardProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [progress, setProgress] = useState<any>(null);
  const [student, setStudent] = useState<any>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Function to track dashboard interactions
  const trackDashboardInteraction = async (action: string, topicId?: string, topicTitle?: string) => {
    try {
      const student = getStudentFromSession();
      
      const { error } = await supabase
        .from('dashboard_interactions')
        .insert([
          {
            user_id: student?.id || null,
            action_type: action,
            topic_id: topicId,
            topic_title: topicTitle,
            user_agent: navigator.userAgent,
            screen_resolution: `${window.screen.width}x${window.screen.height}`,
            interacted_at: new Date().toISOString()
          }
        ]);

      if (error) {
        console.warn('⚠️ Dashboard interaction tracking failed:', error.message);
      }
    } catch (error) {
      console.warn('⚠️ Dashboard interaction tracking error:', error);
    }
  };

  // Track dashboard load and get student data
  useEffect(() => {
    const userData = sessionStorage.getItem('currentUser');
    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setStudent(parsedUser);
        console.log('👤 Dashboard: Student data loaded:', parsedUser);
      } catch (error) {
        console.error('❌ Dashboard: Error parsing student data:', error);
      }
    } else {
      console.warn('⚠️ Dashboard: No student data found in sessionStorage');
    }
    
    // Load progress
    const userProgress = getProgress();
    setProgress(userProgress);
    
    // Track dashboard load
    trackDashboardInteraction('dashboard_loaded');
    
    console.log('🏠 Dashboard: Component mounted successfully');
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    
    setIsLoggingOut(true);
    try {
      console.log('🚪 Dashboard: Starting logout process...');
      
      // Track logout event
      await trackDashboardInteraction('logout');
      
      await logout();
      
      toast({
        title: "Logged out successfully",
        description: "See you next time! 👋",
      });
      
      console.log('✅ Dashboard: Logout successful, navigating to login...');
      navigate("/login", { replace: true });
      
    } catch (error) {
      console.error('❌ Dashboard: Logout error:', error);
      toast({
        title: "Logout Error",
        description: "There was a problem logging out. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleProfileClick = () => {
    trackDashboardInteraction('profile_clicked');
    navigate("/profile");
  };

  const handleGameClick = () => {
    trackDashboardInteraction('game_clicked');
    navigate("/game");
  };

  const handleGradeChange = () => {
    trackDashboardInteraction('grade_change_clicked');
    // Navigate to login to re-register with different grade
    navigate("/login");
  };

  const handleTopicClick = (topic: any) => {
    trackDashboardInteraction('topic_clicked', topic.id, topic.title);
    navigate(`/topic/${topic.id}`);
  };

  const getTopicProgress = (topicId: string) => {
    if (!progress?.completedTopics) return null;
    return progress.completedTopics[topicId];
  };

  // Calculate overall progress percentage safely
  const getOverallPercentage = () => {
    if (!progress || !progress.totalQuestions || progress.totalQuestions === 0) {
      return 0;
    }
    return Math.round((progress.totalCorrect / progress.totalQuestions) * 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex justify-between items-center mb-8 animate-fade-in">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold">
              Welcome, {student?.fullName ? student.fullName.split(' ')[0] : 'Student'}! 👋
            </h2>
            <p className="text-muted-foreground">
              {student?.grade ? `Grade ${student.grade}` : 'Student'} • St Catherine High School
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleProfileClick} className="gap-2">
              <User className="w-4 h-4" />
              Profile
            </Button>
            <Button 
              variant="outline" 
              onClick={handleLogout} 
              className="gap-2"
              disabled={isLoggingOut}
            >
              {isLoggingOut ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              {isLoggingOut ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </div>

        <div className="text-center mb-12 animate-fade-in">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-12 h-12 text-primary" />
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              CyberSafe Girls 🛡️
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Your journey to becoming a cyber hero starts here! 🚀
          </p>
          <div className="mt-4 flex items-center gap-3 flex-wrap justify-center">
            <div className="inline-flex items-center gap-2 bg-card px-6 py-3 rounded-full shadow-sm border">
              <Award className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium">Your Learning Journey</span>
            </div>
            <Button 
              onClick={handleGameClick} 
              className="gap-2 rounded-full shadow-sm"
              variant="default"
            >
              <Gamepad2 className="w-5 h-5" />
              <span className="text-sm font-medium">Play Phishing Game</span>
            </Button>
          </div>
        </div>

        {/* Progress Summary */}
        {progress && progress.totalQuizzes > 0 && (
          <Card className="mb-8 border-2 border-primary/20 animate-fade-in">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span>🏆 Your Progress</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-primary/5 rounded-lg">
                  <div className="text-3xl font-bold text-primary">{progress.totalQuizzes}</div>
                  <div className="text-sm text-muted-foreground">Quizzes Completed</div>
                </div>
                <div className="text-center p-4 bg-success/5 rounded-lg">
                  <div className="text-3xl font-bold text-success">{progress.totalCorrect}</div>
                  <div className="text-sm text-muted-foreground">Correct Answers</div>
                </div>
                <div className="text-center p-4 bg-accent/5 rounded-lg">
                  <div className="text-3xl font-bold text-accent">
                    {getOverallPercentage()}%
                  </div>
                  <div className="text-sm text-muted-foreground">Overall Score</div>
                </div>
              </div>
            </div>
          </Card>
        )}

        <div className="mb-8 text-center">
          <Button
            onClick={handleGradeChange}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            Change Grade Level
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {topics.map((topic, index) => {
            const Icon = topic.icon;
            const topicProgress = getTopicProgress(topic.id);
            
            return (
              <Card
                key={topic.id}
                className="group relative overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-105 animate-scale-in border-2 hover:border-primary/50"
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => handleTopicClick(topic)}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${topic.color} opacity-10 group-hover:opacity-20 transition-opacity`} />
                
                <div className="relative p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-background to-muted">
                      <Icon className="w-8 h-8 text-primary" />
                    </div>
                    <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full font-medium">
                      {topic.category}
                    </span>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">
                    {topic.title}
                  </h3>
                  
                  <p className="text-muted-foreground text-sm mb-4">
                    {topic.description}
                  </p>
                  
                  {topicProgress ? (
                    <div className="space-y-2 pt-4 border-t">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Your score:</span>
                        <span className="font-bold text-primary">
                          {topicProgress.score}/{topicProgress.total} ({topicProgress.percentage}%)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-success font-medium">
                        <Award className="w-4 h-4" />
                        <span>{topicProgress.badge} Completed!</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 text-xs pt-4 border-t">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Book className="w-4 h-4" />
                        <span>Learn</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Award className="w-4 h-4" />
                        <span>Quiz</span>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        <div className="mt-12 space-y-4">
          <Card className="p-6 bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
            <p className="text-sm text-muted-foreground mb-2 font-medium">💡 Daily Cyber Tip</p>
            <p className="font-medium text-lg">Enable two-factor authentication on all your social media accounts today!</p>
            <p className="text-sm text-muted-foreground mt-2">
              This adds an extra layer of security and protects you even if someone knows your password. 🔐
            </p>
          </Card>
          
          <Card className="p-6 bg-gradient-to-br from-secondary/5 to-success/5 border-secondary/20">
            <p className="text-sm text-muted-foreground mb-2 font-medium">🌟 Inspiration</p>
            <p className="font-medium italic">"Technology is best when it brings people together and keeps them safe."</p>
            <p className="text-sm text-muted-foreground mt-2">
              You're learning skills that will help you become a leader in Lesotho's digital future! 🚀
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;