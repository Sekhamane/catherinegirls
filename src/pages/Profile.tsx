import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Award, Download, Trophy, Star, Calendar, Target, TrendingUp, Gamepad2 } from "lucide-react";
import { getProgress, getBadge, getAllBadges, type QuizResult } from "@/utils/progressStorage";
import { getStudent } from "@/utils/authStorage";
import Certificate from "@/components/Certificate";
import BadgeCard from "@/components/BadgeCard";
import html2canvas from "html2canvas";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/lib/supabase'; // Add Supabase import

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [progress, setProgress] = useState<any>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<QuizResult | null>(null);
  const [supabaseData, setSupabaseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const certificateRef = useRef<HTMLDivElement>(null);
  const student = getStudent();

  // Fetch data from Supabase
  useEffect(() => {
    const fetchSupabaseData = async () => {
      try {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          console.log('No user logged in');
          setLoading(false);
          return;
        }

        // Fetch quiz results from Supabase
        const { data: quizResults, error: quizError } = await supabase
          .from('quiz_results')
          .select('*')
          .eq('user_id', user.id)
          .order('completed_at', { ascending: false });

        if (quizError) {
          console.error('Error fetching quiz results:', quizError);
        }

        // Fetch badges from Supabase
        const { data: userBadges, error: badgesError } = await supabase
          .from('user_badges')
          .select('*')
          .eq('user_id', user.id)
          .order('earned_at', { ascending: false });

        if (badgesError) {
          console.error('Error fetching badges:', badgesError);
        }

        // Fetch game scores from Supabase
        const { data: gameScores, error: gamesError } = await supabase
          .from('game_scores')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (gamesError) {
          console.error('Error fetching game scores:', gamesError);
        }

        setSupabaseData({
          quizResults: quizResults || [],
          userBadges: userBadges || [],
          gameScores: gameScores || []
        });

      } catch (error) {
        console.error('Error fetching Supabase data:', error);
      } finally {
        setLoading(false);
      }
    };

    // Get local progress and Supabase data
    const userProgress = getProgress();
    setProgress(userProgress);
    fetchSupabaseData();
  }, []);

  // Function to track certificate view in Supabase
  const trackCertificateView = async (certificate: QuizResult) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      // Update quiz_results to mark certificate as viewed
      await supabase
        .from('quiz_results')
        .update({
          certificate_viewed: true,
          certificate_viewed_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('topic_title', certificate.topicTitle)
        .eq('score', certificate.score);

    } catch (error) {
      console.error('Error tracking certificate view:', error);
    }
  };

  const handleDownloadCertificate = async () => {
    if (!certificateRef.current || !selectedCertificate) return;

    try {
      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
      });

      const link = document.createElement("a");
      link.download = `certificate-${selectedCertificate.topicTitle.replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL();
      link.click();

      // Track download in Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('quiz_results')
          .update({
            certificate_downloaded: true,
            certificate_downloaded_at: new Date().toISOString()
          })
          .eq('user_id', user.id)
          .eq('topic_title', selectedCertificate.topicTitle)
          .eq('score', selectedCertificate.score);
      }

      toast({
        title: "Certificate downloaded! 🎉",
        description: "Your certificate has been saved successfully.",
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: "There was an error downloading your certificate.",
        variant: "destructive",
      });
    }
  };

  const handleCertificateClick = (certificate: QuizResult) => {
    setSelectedCertificate(certificate);
    trackCertificateView(certificate);
  };

  // Combine local progress with Supabase data for display
  const displayProgress = progress || {};
  const displayQuizResults = supabaseData?.quizResults || progress?.completedTopics || [];
  const displayBadges = supabaseData?.userBadges || progress?.earnedBadges || [];
  const displayGameScores = supabaseData?.gameScores || progress?.gameScores || [];

  // Calculate overall stats
  const totalScore = displayQuizResults.reduce((sum: number, quiz: any) => sum + (quiz.score || 0), 0);
  const totalQuestions = displayQuizResults.reduce((sum: number, quiz: any) => sum + (quiz.total_questions || quiz.totalQuestions || 0), 0);
  const overallPercentage = totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0;
  const overallBadge = getBadge(overallPercentage);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5">
        <div className="text-center">
          <p className="text-muted-foreground">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please log in to view your profile</p>
          <Button onClick={() => navigate("/login")}>
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="outline" size="icon" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              My Profile
            </h1>
            <p className="text-muted-foreground">View your achievements and progress</p>
          </div>
        </div>

        {/* Student Info Card */}
        <Card className="mb-8 border-2 border-primary/20">
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">{student.fullName}</CardTitle>
                <CardDescription className="text-base mt-1">
                  Grade {student.grade} • {student.age} years old
                </CardDescription>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="text-4xl">{overallBadge.emoji}</div>
                <Badge className={overallBadge.color}>{overallBadge.name}</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-primary/5 rounded-lg">
                <Target className="w-6 h-6 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold text-primary">{displayQuizResults.length}</div>
                <div className="text-xs text-muted-foreground">Topics Completed</div>
              </div>
              <div className="text-center p-4 bg-secondary/5 rounded-lg">
                <Trophy className="w-6 h-6 mx-auto mb-2 text-secondary" />
                <div className="text-2xl font-bold text-secondary">{totalScore}</div>
                <div className="text-xs text-muted-foreground">Total Score</div>
              </div>
              <div className="text-center p-4 bg-accent/5 rounded-lg">
                <TrendingUp className="w-6 h-6 mx-auto mb-2 text-accent" />
                <div className="text-2xl font-bold text-accent">{overallPercentage}%</div>
                <div className="text-xs text-muted-foreground">Overall Average</div>
              </div>
              <div className="text-center p-4 bg-muted rounded-lg">
                <Award className="w-6 h-6 mx-auto mb-2 text-foreground" />
                <div className="text-2xl font-bold">{totalQuestions}</div>
                <div className="text-xs text-muted-foreground">Questions Answered</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Badges, Certificates, and Game Scores */}
        <Tabs defaultValue="badges" className="mb-8">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="badges">
              <Star className="w-4 h-4 mr-2" />
              Achievement Badges
            </TabsTrigger>
            <TabsTrigger value="certificates">
              <Trophy className="w-4 h-4 mr-2" />
              Certificates
            </TabsTrigger>
            <TabsTrigger value="games">
              <Gamepad2 className="w-4 h-4 mr-2" />
              Game Scores
            </TabsTrigger>
          </TabsList>

          {/* Achievement Badges Tab */}
          <TabsContent value="badges">
            <Card>
              <CardHeader>
                <CardTitle>Achievement Badges Collection</CardTitle>
                <CardDescription>
                  Earn badges by completing quizzes, playing games, and reaching milestones
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Progress</span>
                    <span className="text-sm text-muted-foreground">
                      {displayBadges.length} / {getAllBadges().length}
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-primary to-accent h-2 rounded-full transition-all duration-500"
                      style={{ width: `${(displayBadges.length / getAllBadges().length) * 100}%` }}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getAllBadges().map((badge) => {
                    const isEarned = displayBadges.some((userBadge: any) => 
                      userBadge.badge_name === badge.name || 
                      userBadge.badge_id === badge.id ||
                      (progress?.earnedBadges && progress.earnedBadges.includes(badge.id))
                    );
                    
                    const earnedBadge = displayBadges.find((userBadge: any) => 
                      userBadge.badge_name === badge.name || 
                      userBadge.badge_id === badge.id
                    );

                    return (
                      <BadgeCard 
                        key={badge.id} 
                        badge={{
                          ...badge,
                          earnedAt: earnedBadge?.earned_at ? new Date(earnedBadge.earned_at).toLocaleDateString() : undefined
                        }}
                        isEarned={isEarned}
                      />
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Certificates Tab */}
          <TabsContent value="certificates">
            <Card>
              <CardHeader>
                <CardTitle>Your Certificates</CardTitle>
                <CardDescription>Click to view and download your certificates</CardDescription>
              </CardHeader>
              <CardContent>
                {displayQuizResults.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {displayQuizResults.map((quiz: any) => {
                      const percentage = Math.round(((quiz.score || 0) / (quiz.total_questions || quiz.totalQuestions || 1)) * 100);
                      const badge = getBadge(percentage);
                      const certificateData: QuizResult = {
                        topicId: quiz.topic_id || quiz.topicId,
                        topicTitle: quiz.topic_title || quiz.topicTitle,
                        score: quiz.score,
                        totalQuestions: quiz.total_questions || quiz.totalQuestions,
                        percentage: percentage,
                        completedAt: quiz.completed_at || quiz.completedAt,
                        studentName: quiz.student_name || student.fullName
                      };

                      return (
                        <Card
                          key={quiz.topic_id || quiz.topicId}
                          className="cursor-pointer hover:shadow-lg transition-all border-2 hover:border-primary/50"
                          onClick={() => handleCertificateClick(certificateData)}
                        >
                          <CardContent className="p-6">
                            <div className="flex items-start gap-4">
                              <div className="text-4xl">{badge.emoji}</div>
                              <div className="flex-1 min-w-0">
                                <h3 className="font-bold mb-1 truncate">{certificateData.topicTitle}</h3>
                                <p className="text-sm text-muted-foreground mb-2">
                                  {new Date(certificateData.completedAt).toLocaleDateString()}
                                </p>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline">
                                    {certificateData.score}/{certificateData.totalQuestions}
                                  </Badge>
                                  <Badge className={badge.color}>
                                    {certificateData.percentage}%
                                  </Badge>
                                </div>
                              </div>
                              <Download className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Trophy className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">No certificates yet</p>
                    <p className="text-sm mb-4">Complete topics to earn certificates!</p>
                    <Button onClick={() => navigate("/dashboard")}>
                      Start Learning
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Game Scores Tab */}
          <TabsContent value="games">
            <Card>
              <CardHeader>
                <CardTitle>Game High Scores</CardTitle>
                <CardDescription>Your performance in cybersecurity games</CardDescription>
              </CardHeader>
              <CardContent>
                {displayGameScores.length > 0 ? (
                  <div className="space-y-4">
                    {(() => {
                      const phishingScores = displayGameScores.filter((g: any) => 
                        g.game_id === 'phishing' || g.gameId === 'phishing'
                      );
                      const maxScore = Math.max(0, ...phishingScores.map((g: any) => g.score || 0));
                      return (
                        <Card className="border-2">
                          <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                              <div className="p-4 bg-primary/10 rounded-lg">
                                <Gamepad2 className="w-8 h-8 text-primary" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-bold text-lg">Phishing Detector Game</h3>
                                <p className="text-sm text-muted-foreground">
                                  {phishingScores.length} games played
                                </p>
                              </div>
                              <div className="text-right">
                                <div className="text-3xl font-bold text-primary">{maxScore}</div>
                                <div className="text-xs text-muted-foreground">High Score</div>
                              </div>
                            </div>
                            <Separator className="my-4" />
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Recent Scores:</p>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                {phishingScores.slice(-8).reverse().map((game: any, i: number) => (
                                  <div key={i} className="bg-muted/50 rounded-lg p-3 text-center">
                                    <div className="font-bold text-lg">{game.score}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {new Date(game.played_at || game.playedAt).toLocaleDateString()}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Gamepad2 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">No game scores yet</p>
                    <p className="text-sm mb-4">Play games to track your performance!</p>
                    <Button onClick={() => navigate("/game")}>
                      Play Phishing Game
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Progress History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Progress History
            </CardTitle>
            <CardDescription>Your learning journey timeline</CardDescription>
          </CardHeader>
          <CardContent>
            {displayQuizResults.length > 0 ? (
              <div className="space-y-4">
                {displayQuizResults
                  .sort((a: any, b: any) => 
                    new Date(b.completed_at || b.completedAt).getTime() - new Date(a.completed_at || a.completedAt).getTime()
                  )
                  .map((quiz: any, index: number) => {
                    const percentage = Math.round(((quiz.score || 0) / (quiz.total_questions || quiz.totalQuestions || 1)) * 100);
                    return (
                      <div key={quiz.topic_id || quiz.topicId}>
                        <div className="flex items-start gap-4">
                          <div className="flex flex-col items-center">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <Award className="w-5 h-5 text-primary" />
                            </div>
                            {index < displayQuizResults.length - 1 && (
                              <div className="w-0.5 h-12 bg-border my-1" />
                            )}
                          </div>
                          <div className="flex-1 pb-6">
                            <div className="flex items-start justify-between gap-4 flex-wrap">
                              <div>
                                <h4 className="font-semibold">{quiz.topic_title || quiz.topicTitle}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {new Date(quiz.completed_at || quiz.completedAt).toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">
                                  {quiz.score}/{quiz.total_questions || quiz.totalQuestions}
                                </Badge>
                                <Badge className={getBadge(percentage).color}>
                                  {percentage}%
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No progress history yet</p>
                <p className="text-sm mb-4">Start learning to track your journey!</p>
                <Button onClick={() => navigate("/dashboard")}>
                  Go to Dashboard
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Certificate Modal */}
        {selectedCertificate && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-background rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-2xl font-bold">Your Certificate</h2>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedCertificate(null)}>
                    ✕
                  </Button>
                </div>
                <Separator className="mb-6" />
                <div ref={certificateRef}>
                  <Certificate
                    studentName={selectedCertificate.studentName}
                    topicTitle={selectedCertificate.topicTitle}
                    score={selectedCertificate.score}
                    totalQuestions={selectedCertificate.totalQuestions}
                    date={new Date(selectedCertificate.completedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                    onDownload={handleDownloadCertificate}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;