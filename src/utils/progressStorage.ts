import { Badge, AVAILABLE_BADGES } from "@/types/badges";

export interface QuizResult {
  topicId: string;
  topicTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  completedAt: string;
  studentName: string;
}

export interface GameScore {
  gameId: string;
  score: number;
  playedAt: string;
}

export interface UserProgress {
  studentName: string;
  grade: string;
  completedTopics: QuizResult[];
  gameScores: GameScore[];
  earnedBadges: string[]; // Badge IDs
  totalScore: number;
  totalQuestions: number;
}

const STORAGE_KEY = "cybersafe_progress";

export const saveQuizResult = (result: QuizResult) => {
  const progress = getProgress();
  
  // Remove any existing result for this topic
  progress.completedTopics = progress.completedTopics.filter(
    (topic) => topic.topicId !== result.topicId
  );
  
  // Add the new result
  progress.completedTopics.push(result);
  progress.studentName = result.studentName;
  
  // Update totals
  progress.totalScore = progress.completedTopics.reduce((sum, topic) => sum + topic.score, 0);
  progress.totalQuestions = progress.completedTopics.reduce((sum, topic) => sum + topic.totalQuestions, 0);
  
  // Check and award badges
  checkAndAwardBadges(progress);
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
};

export const saveGameScore = (gameId: string, score: number) => {
  const progress = getProgress();
  
  const gameScore: GameScore = {
    gameId,
    score,
    playedAt: new Date().toISOString(),
  };
  
  progress.gameScores.push(gameScore);
  
  // Check and award badges
  checkAndAwardBadges(progress);
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  
  return progress.earnedBadges;
};

export const getProgress = (): UserProgress => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const progress = JSON.parse(stored);
    // Ensure new fields exist for backward compatibility
    return {
      ...progress,
      gameScores: progress.gameScores || [],
      earnedBadges: progress.earnedBadges || [],
    };
  }
  return {
    studentName: "",
    grade: "",
    completedTopics: [],
    gameScores: [],
    earnedBadges: [],
    totalScore: 0,
    totalQuestions: 0,
  };
};

export const getTopicResult = (topicId: string): QuizResult | null => {
  const progress = getProgress();
  return progress.completedTopics.find((topic) => topic.topicId === topicId) || null;
};

export const getBadge = (percentage: number): { name: string; emoji: string; color: string } => {
  if (percentage === 100) {
    return { name: "Perfect Score", emoji: "🏆", color: "text-yellow-500" };
  } else if (percentage >= 90) {
    return { name: "Cybersecurity Expert", emoji: "⭐", color: "text-blue-500" };
  } else if (percentage >= 80) {
    return { name: "Security Star", emoji: "🌟", color: "text-purple-500" };
  } else if (percentage >= 70) {
    return { name: "Safety Champion", emoji: "🛡️", color: "text-green-500" };
  } else if (percentage >= 60) {
    return { name: "Good Effort", emoji: "💪", color: "text-orange-500" };
  } else {
    return { name: "Keep Learning", emoji: "📚", color: "text-pink-500" };
  }
};

const checkAndAwardBadges = (progress: UserProgress): string[] => {
  const newBadges: string[] = [];
  
  // Quiz Badges
  if (progress.completedTopics.length >= 1 && !progress.earnedBadges.includes('first-quiz')) {
    progress.earnedBadges.push('first-quiz');
    newBadges.push('first-quiz');
  }
  
  if (progress.completedTopics.length >= 7 && !progress.earnedBadges.includes('quiz-master')) {
    progress.earnedBadges.push('quiz-master');
    newBadges.push('quiz-master');
  }
  
  const hasPerfectScore = progress.completedTopics.some(t => t.percentage === 100);
  if (hasPerfectScore && !progress.earnedBadges.includes('perfect-score')) {
    progress.earnedBadges.push('perfect-score');
    newBadges.push('perfect-score');
  }
  
  const highScores = progress.completedTopics.filter(t => t.percentage >= 80).length;
  if (highScores >= 5 && !progress.earnedBadges.includes('cyber-scholar')) {
    progress.earnedBadges.push('cyber-scholar');
    newBadges.push('cyber-scholar');
  }
  
  // Game Badges
  const phishingScores = progress.gameScores.filter(g => g.gameId === 'phishing');
  const maxPhishingScore = Math.max(0, ...phishingScores.map(g => g.score));
  
  if (maxPhishingScore >= 50 && !progress.earnedBadges.includes('phishing-detector')) {
    progress.earnedBadges.push('phishing-detector');
    newBadges.push('phishing-detector');
  }
  
  if (maxPhishingScore >= 70 && !progress.earnedBadges.includes('phishing-expert')) {
    progress.earnedBadges.push('phishing-expert');
    newBadges.push('phishing-expert');
  }
  
  if (maxPhishingScore >= 80 && !progress.earnedBadges.includes('phishing-legend')) {
    progress.earnedBadges.push('phishing-legend');
    newBadges.push('phishing-legend');
  }
  
  // Achievement Badges
  const uniqueDays = new Set(progress.completedTopics.map(t => 
    new Date(t.completedAt).toDateString()
  )).size;
  
  if (uniqueDays >= 3 && !progress.earnedBadges.includes('consistent-learner')) {
    progress.earnedBadges.push('consistent-learner');
    newBadges.push('consistent-learner');
  }
  
  // Check if completed 3 topics in one day
  const topicsByDay = progress.completedTopics.reduce((acc, topic) => {
    const day = new Date(topic.completedAt).toDateString();
    acc[day] = (acc[day] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const hasQuickLearner = Object.values(topicsByDay).some(count => count >= 3);
  if (hasQuickLearner && !progress.earnedBadges.includes('quick-learner')) {
    progress.earnedBadges.push('quick-learner');
    newBadges.push('quick-learner');
  }
  
  // Cyber Champion - all other badges
  const otherBadges = AVAILABLE_BADGES.filter(b => b.id !== 'cyber-champion').map(b => b.id);
  const hasAllBadges = otherBadges.every(id => progress.earnedBadges.includes(id));
  if (hasAllBadges && !progress.earnedBadges.includes('cyber-champion')) {
    progress.earnedBadges.push('cyber-champion');
    newBadges.push('cyber-champion');
  }
  
  return newBadges;
};

export const getEarnedBadges = (): Badge[] => {
  const progress = getProgress();
  return AVAILABLE_BADGES.filter(badge => 
    progress.earnedBadges.includes(badge.id)
  ).map(badge => ({
    ...badge,
    earnedAt: new Date(), // You could track actual earned dates if needed
  }));
};

export const getAllBadges = (): Badge[] => {
  const progress = getProgress();
  return AVAILABLE_BADGES.map(badge => ({
    ...badge,
    earnedAt: progress.earnedBadges.includes(badge.id) ? new Date() : undefined,
  }));
};

export const clearProgress = () => {
  localStorage.removeItem(STORAGE_KEY);
};
