import { Badge } from "@/types/badges";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Lock, Eye, Award } from "lucide-react";
import { supabase } from '@/lib/supabase'; // Add Supabase import
import { useEffect, useState } from "react";

interface BadgeCardProps {
  badge: Badge;
  isEarned: boolean;
}

const BadgeCard = ({ badge, isEarned }: BadgeCardProps) => {
  const [badgeViewed, setBadgeViewed] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  // Function to track badge views in Supabase
  const trackBadgeView = async () => {
    if (!isEarned || badgeViewed) return;

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
        console.error('Error getting user:', userError);
        return;
      }

      // Track badge view in user_badges table
      const { data, error } = await supabase
        .from('user_badges')
        .update({
          viewed: true,
          viewed_at: new Date().toISOString(),
          view_count: 1 // You might want to increment this if tracking multiple views
        })
        .eq('user_id', user.id)
        .eq('badge_name', badge.name)
        .select();

      if (error) {
        console.error('Error tracking badge view:', error);
      } else {
        console.log('Badge view tracked:', data);
        setBadgeViewed(true);
      }
    } catch (error) {
      console.error('Error tracking badge view:', error);
    }
  };

  // Function to track badge clicks/interactions
  const trackBadgeInteraction = async (interactionType: string) => {
    if (!isEarned) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      // You could create a badge_interactions table or update user_badges
      const { error } = await supabase
        .from('user_badges')
        .update({
          last_interacted_at: new Date().toISOString(),
          interaction_count: 1 // Increment this for multiple interactions
        })
        .eq('user_id', user.id)
        .eq('badge_name', badge.name);

      if (error) {
        console.error('Error tracking badge interaction:', error);
      } else {
        console.log(`Badge ${interactionType} tracked`);
      }
    } catch (error) {
      console.error('Error tracking badge interaction:', error);
    }
  };

  // Track initial view when badge is earned and component mounts
  useEffect(() => {
    if (isEarned && !badgeViewed) {
      // Small delay to ensure component is fully rendered
      const timer = setTimeout(() => {
        trackBadgeView();
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [isEarned, badgeViewed]);

  const handleCardClick = () => {
    if (isEarned) {
      trackBadgeInteraction('click');
      // You could add additional functionality here like showing badge details
      console.log('Badge clicked:', badge.name);
    }
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
    if (isEarned) {
      trackBadgeInteraction('hover');
    }
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
  };

  return (
    <Card 
      className={cn(
        "relative overflow-hidden transition-all duration-300 group",
        isEarned 
          ? "border-2 hover:shadow-lg hover:scale-105 cursor-pointer animate-scale-in" 
          : "opacity-60 border-dashed cursor-not-allowed"
      )}
      onClick={handleCardClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Lock icon for unearned badges */}
      {!isEarned && (
        <div className="absolute top-2 right-2 z-10">
          <div className="bg-background/80 backdrop-blur-sm rounded-full p-1">
            <Lock className="w-3 h-3 text-muted-foreground" />
          </div>
        </div>
      )}

      {/* View indicator for earned badges */}
      {isEarned && badgeViewed && (
        <div className="absolute top-2 right-2 z-10">
          <div className="bg-primary/20 backdrop-blur-sm rounded-full p-1">
            <Eye className="w-3 h-3 text-primary" />
          </div>
        </div>
      )}

      {/* Hover effect for earned badges */}
      {isEarned && isHovering && (
        <div className="absolute inset-0 bg-primary/5 z-0 transition-all duration-200" />
      )}
      
      {/* Gradient background */}
      <div className={cn(
        "absolute inset-0 bg-gradient-to-br opacity-10 transition-opacity duration-300",
        badge.color,
        isEarned && "group-hover:opacity-20"
      )} />
      
      <CardContent className="relative p-6 text-center z-10">
        {/* Badge icon with celebration effect for earned badges */}
        <div className={cn(
          "text-5xl mb-3 transition-transform duration-300",
          isEarned && "group-hover:scale-110"
        )}>
          {badge.icon}
        </div>
        
        <h3 className="font-bold text-lg mb-1">{badge.name}</h3>
        <p className="text-sm text-muted-foreground mb-3">{badge.description}</p>
        
        {/* Requirement badge */}
        <div className={cn(
          "text-xs rounded-full px-3 py-1 inline-block transition-colors duration-300",
          isEarned 
            ? "text-primary bg-primary/10" 
            : "text-muted-foreground bg-muted/50"
        )}>
          {badge.requirement}
        </div>
        
        {/* Earned status with timestamp */}
        {isEarned && badge.earnedAt && (
          <div className="mt-3 text-xs font-medium flex items-center justify-center gap-1">
            <Award className="w-3 h-3 text-primary" />
            <span className="text-primary">Earned {badge.earnedAt}</span>
          </div>
        )}

        {/* View status */}
        {isEarned && badgeViewed && (
          <div className="mt-1 text-xs text-muted-foreground">
            Viewed
          </div>
        )}
      </CardContent>

      {/* Ripple effect on click */}
      {isEarned && (
        <div className="absolute inset-0 overflow-hidden rounded-lg">
          <div className="absolute inset-0 bg-primary/0 group-active:bg-primary/10 transition-colors duration-150" />
        </div>
      )}
    </Card>
  );
};

export default BadgeCard;