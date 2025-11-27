export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: 'quiz' | 'game' | 'achievement';
  requirement: string;
  earnedAt?: Date;
}

export const AVAILABLE_BADGES: Badge[] = [
  // Quiz Badges
  {
    id: 'first-quiz',
    name: 'Quiz Rookie',
    description: 'Complete your first quiz',
    icon: '🎓',
    color: 'from-blue-500 to-blue-600',
    category: 'quiz',
    requirement: 'Complete 1 quiz'
  },
  {
    id: 'quiz-master',
    name: 'Quiz Master',
    description: 'Complete all 7 cybersecurity topics',
    icon: '🏆',
    color: 'from-yellow-500 to-yellow-600',
    category: 'quiz',
    requirement: 'Complete all topics'
  },
  {
    id: 'perfect-score',
    name: 'Perfect Score',
    description: 'Get 100% on any quiz',
    icon: '⭐',
    color: 'from-purple-500 to-purple-600',
    category: 'quiz',
    requirement: 'Score 100% on a quiz'
  },
  {
    id: 'cyber-scholar',
    name: 'Cyber Scholar',
    description: 'Score 80% or higher on 5 quizzes',
    icon: '📚',
    color: 'from-green-500 to-green-600',
    category: 'quiz',
    requirement: 'Score 80%+ on 5 quizzes'
  },
  
  // Game Badges
  {
    id: 'phishing-detector',
    name: 'Phishing Detector',
    description: 'Score 50+ points in the phishing game',
    icon: '🎯',
    color: 'from-red-500 to-red-600',
    category: 'game',
    requirement: 'Score 50+ in phishing game'
  },
  {
    id: 'phishing-expert',
    name: 'Phishing Expert',
    description: 'Score 70+ points in the phishing game',
    icon: '🛡️',
    color: 'from-orange-500 to-orange-600',
    category: 'game',
    requirement: 'Score 70+ in phishing game'
  },
  {
    id: 'phishing-legend',
    name: 'Phishing Legend',
    description: 'Complete phishing game with perfect score',
    icon: '👑',
    color: 'from-pink-500 to-pink-600',
    category: 'game',
    requirement: 'Perfect phishing game score'
  },
  
  // Achievement Badges
  {
    id: 'quick-learner',
    name: 'Quick Learner',
    description: 'Complete 3 topics in one day',
    icon: '⚡',
    color: 'from-cyan-500 to-cyan-600',
    category: 'achievement',
    requirement: 'Complete 3 topics in one day'
  },
  {
    id: 'consistent-learner',
    name: 'Consistent Learner',
    description: 'Complete quizzes on 3 different days',
    icon: '📅',
    color: 'from-indigo-500 to-indigo-600',
    category: 'achievement',
    requirement: 'Complete quizzes on 3 days'
  },
  {
    id: 'cyber-champion',
    name: 'Cyber Champion',
    description: 'Earn all other badges',
    icon: '💎',
    color: 'from-violet-500 to-violet-600',
    category: 'achievement',
    requirement: 'Earn all badges'
  }
];
