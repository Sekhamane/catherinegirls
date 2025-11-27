import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Award } from "lucide-react";
import { getStudent } from "@/utils/authStorage";
import { supabase } from '@/lib/supabase'; // Add Supabase import
import { useEffect, useState } from "react";

interface CertificateProps {
  studentName: string;
  topicTitle: string;
  score: number;
  totalQuestions: number;
  date: string;
  onDownload: () => void;
}

const Certificate = ({ studentName, topicTitle, score, totalQuestions, date, onDownload }: CertificateProps) => {
  const percentage = Math.round((score / totalQuestions) * 100);
  const student = getStudent();
  const displayName = student?.fullName || studentName;
  const [certificateSaved, setCertificateSaved] = useState(false);

  // Function to save certificate data to Supabase
  const saveCertificateToSupabase = async () => {
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        console.error('Error getting user:', userError);
        return;
      }

      if (!user) {
        console.error('No user found for certificate saving');
        return;
      }

      // Save to certificates table (you might want to create this table)
      const { data, error } = await supabase
        .from('certificates') // You can create this table or use quiz_results
        .insert([
          {
            user_id: user.id,
            student_name: displayName,
            topic_title: topicTitle,
            score: score,
            total_questions: totalQuestions,
            percentage: percentage,
            certificate_date: new Date().toISOString(),
            downloaded_at: null, // Will update when downloaded
          }
        ])
        .select();

      if (error) {
        console.error('Error saving certificate to Supabase:', error);
        
        // Fallback: Save to quiz_results if certificates table doesn't exist
        await supabase
          .from('quiz_results')
          .update({
            certificate_generated: true,
            certificate_generated_at: new Date().toISOString()
          })
          .eq('user_id', user.id)
          .eq('topic_title', topicTitle)
          .eq('score', score);
          
      } else {
        console.log('Certificate saved to Supabase:', data);
        setCertificateSaved(true);
      }
    } catch (error) {
      console.error('Error saving certificate:', error);
    }
  };

  // Function to update certificate download timestamp
  const updateCertificateDownload = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      // Update certificates table
      await supabase
        .from('certificates')
        .update({
          downloaded_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('topic_title', topicTitle)
        .eq('score', score);

      // Also update quiz_results
      await supabase
        .from('quiz_results')
        .update({
          certificate_downloaded: true,
          certificate_downloaded_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('topic_title', topicTitle)
        .eq('score', score);

    } catch (error) {
      console.error('Error updating certificate download:', error);
    }
  };

  // Save certificate data when component mounts
  useEffect(() => {
    if (!certificateSaved) {
      saveCertificateToSupabase();
    }
  }, [certificateSaved]);

  const handleDownloadWithTracking = async () => {
    // Update download timestamp in Supabase
    await updateCertificateDownload();
    
    // Call the original download function
    onDownload();
  };

  return (
    <div className="space-y-6">
      <Card 
        id="certificate" 
        className="p-8 md:p-12 bg-gradient-to-br from-primary/5 via-background to-accent/5 border-2 border-primary/20"
      >
        <div className="text-center space-y-6">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-primary/10 rounded-full">
              <Award className="w-16 h-16 text-primary" />
            </div>
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-bold text-primary">
              Certificate of Achievement
            </h2>
            <p className="text-muted-foreground">CyberSafe Girls Program</p>
          </div>
          
          <div className="py-6 space-y-4">
            <p className="text-lg">This certifies that</p>
            <h3 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {displayName}
            </h3>
            <p className="text-lg">has successfully completed</p>
            <h4 className="text-2xl md:text-3xl font-semibold text-foreground">
              {topicTitle}
            </h4>
          </div>
          
          <div className="grid grid-cols-2 gap-6 max-w-md mx-auto py-6">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Score</p>
              <p className="text-2xl font-bold">{score}/{totalQuestions}</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Percentage</p>
              <p className="text-2xl font-bold">{percentage}%</p>
            </div>
          </div>
          
          <div className="pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Date: {date}
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              St Catherine High School - Cybersecurity Awareness Program
            </p>
          </div>
        </div>
      </Card>
      
      <div className="flex justify-center">
        <Button onClick={handleDownloadWithTracking} size="lg" className="gap-2">
          <Download className="w-5 h-5" />
          Download Certificate
        </Button>
      </div>

      {/* Optional: Show saving status */}
      {!certificateSaved && (
        <div className="text-center">
          <p className="text-sm text-muted-foreground">Saving certificate data...</p>
        </div>
      )}
    </div>
  );
};

export default Certificate;