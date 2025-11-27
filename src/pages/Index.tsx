import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Sparkles, GraduationCap } from "lucide-react";
import { supabase } from '@/lib/supabase'; // Add Supabase import

const grades = [8, 9, 10, 11];

const Index = () => {
  const navigate = useNavigate();
  const [selectedGrade, setSelectedGrade] = useState<number | null>(null);

  // Function to track page visits and grade selections
  const trackGradeSelection = async (grade: number | null, action: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('page_visits')
        .insert([
          {
            user_id: user?.id || null,
            page_path: '/',
            page_title: 'Home - Grade Selection',
            action_type: action,
            selected_grade: grade,
            user_agent: navigator.userAgent,
            screen_resolution: `${window.screen.width}x${window.screen.height}`,
            visited_at: new Date().toISOString()
          }
        ]);

      if (error) {
        console.error('Error tracking page visit:', error);
      } else {
        console.log('Page visit tracked:', action, grade);
      }
    } catch (error) {
      console.error('Error tracking visit:', error);
    }
  };

  // Track initial page load
  useEffect(() => {
    trackGradeSelection(null, 'page_load');
  }, []);

  const handleGradeSelect = (grade: number) => {
    setSelectedGrade(grade);
    trackGradeSelection(grade, 'grade_selected');
  };

  const handleStart = async () => {
    if (selectedGrade) {
      // Track the start action
      await trackGradeSelection(selectedGrade, 'start_learning');
      navigate(`/dashboard?grade=${selectedGrade}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12 animate-fade-in">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Shield className="w-16 h-16 text-primary animate-pulse" />
            <Sparkles className="w-8 h-8 text-secondary animate-bounce" />
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
            CyberSafe Girls
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-2">
            St Catherine High School
          </p>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Your journey to becoming a cybersecurity champion starts here! 🌟
          </p>
        </div>

        <Card className="p-8 md:p-12 shadow-xl animate-scale-in border-2 border-primary/20">
          <div className="text-center mb-8">
            <GraduationCap className="w-12 h-12 text-primary mx-auto mb-4" />
            <h2 className="text-2xl md:text-3xl font-bold mb-2">Select Your Grade</h2>
            <p className="text-muted-foreground">Choose your grade level to get started</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {grades.map((grade) => (
              <button
                key={grade}
                onClick={() => handleGradeSelect(grade)}
                className={`p-6 rounded-2xl border-2 transition-all duration-300 transform hover:scale-105 ${
                  selectedGrade === grade
                    ? "bg-gradient-to-br from-primary to-primary/80 border-primary text-primary-foreground shadow-lg scale-105"
                    : "bg-card border-border hover:border-primary/50 hover:shadow-md"
                }`}
              >
                <div className="text-4xl font-bold mb-2">
                  {selectedGrade === grade && "✨ "}
                  {grade}
                </div>
                <div className="text-sm font-medium">
                  Grade {grade}
                </div>
              </button>
            ))}
          </div>

          <Button
            onClick={handleStart}
            disabled={!selectedGrade}
            size="lg"
            className="w-full text-lg py-6 gap-2 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 transition-all duration-300"
          >
            <Sparkles className="w-5 h-5" />
            Start Learning
            <Sparkles className="w-5 h-5" />
          </Button>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              ✨ What you'll learn:
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {["Password Safety", "Social Media", "Online Scams", "Cyberbullying", "Privacy", "ICT Skills"].map((topic) => (
                <span
                  key={topic}
                  className="px-3 py-1 bg-muted rounded-full text-xs font-medium hover:bg-primary/10 transition-colors cursor-default"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </Card>

        <div className="mt-12 text-center animate-slide-up">
          <Card className="inline-block p-6 bg-gradient-to-br from-secondary/10 to-accent/10 border-secondary/20">
            <p className="text-sm text-muted-foreground mb-2">💡 Did you know?</p>
            <p className="font-medium">
              90% of cyber attacks could be prevented with proper awareness!
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;