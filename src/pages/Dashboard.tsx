import { useState, useEffect } from "react"
import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Header, PageHeader } from "@/components/ui/header"
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  Trophy, 
  User, 
  BookOpen, 
  Target,
  Zap,
  TrendingUp,
  Calendar,
  Clock,
  BarChart3,
  Award,
  Target as TargetIcon,
  ChevronRight,
  Loader2,
  RefreshCw,
  AlertCircle
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useToast } from "@/hooks/use-toast"
import { apiRequest, getToken, clearToken } from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"

interface QuizAttempt {
  id: string
  quizTitle: string
  score: number
  completedAt: string
  maxScore: number
  category: string
  timeSpent: number
}

interface DashboardStats {
  totalQuizzes: number
  averageScore: number
  learningStreak: number
  globalRank: number
  weeklyGoalProgress: number
  totalQuestions: number
  categoriesMastered: number
}

interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  unlocked: boolean
  unlockedAt?: string
  progress?: number
  target?: number
}

interface LearningInsight {
  focusAreas: Array<{
    topic: string
    status: 'strong' | 'improving' | 'needs-work'
    score: number
  }>
  recommendations: string[]
  weeklyGoal: {
    current: number
    target: number
    percentage: number
    status: 'on-track' | 'behind' | 'ahead'
  }
}

const Dashboard = () => {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { isAuthenticated } = useAuth()
  
  // State
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentQuizzes, setRecentQuizzes] = useState<QuizAttempt[]>([])
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [insights, setInsights] = useState<LearningInsight | null>(null)
  const [userProfile, setUserProfile] = useState<any>(null)

  // Fetch dashboard data
  const fetchDashboardData = async (showLoading = true) => {
    if (showLoading) setIsLoading(true)
    
    try {
      const token = getToken()
      if (!token) {
        navigate('/login')
        return
      }

      // Fetch user profile
      const profileRes = await apiRequest('/api/users/profile', {
        method: 'GET',
        token
      })
      setUserProfile(profileRes.user)

      // Fetch dashboard stats
      const statsRes = await apiRequest('/api/users/dashboard-stats', {
        method: 'GET',
        token
      })
      setStats(statsRes.stats)

      // Fetch recent quiz attempts
      const quizzesRes = await apiRequest('/api/users/recent-quizzes', {
        method: 'GET',
        token
      })
      setRecentQuizzes(quizzesRes.quizzes || [])

      // Fetch achievements
      const achievementsRes = await apiRequest('/api/users/achievements', {
        method: 'GET',
        token
      })
      setAchievements(achievementsRes.achievements || [])

      // Fetch learning insights
      const insightsRes = await apiRequest('/api/users/learning-insights', {
        method: 'GET',
        token
      })
      setInsights(insightsRes.insights)

    } catch (error: any) {
      console.error('Dashboard data fetch error:', error)
      
      // If user not found, redirect to login
      if (error?.message?.includes('User not found') || error?.message?.includes('404')) {
        toast({
          title: "Session expired",
          description: "Please log in again",
          variant: "destructive"
        })
        clearToken()
        navigate('/login')
        return
      }
      
      toast({
        title: "Failed to load dashboard",
        description: error?.message || "Please try refreshing the page",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Refresh data
  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchDashboardData(false)
    setIsRefreshing(false)
    toast({
      title: "Dashboard refreshed",
      description: "Your data has been updated"
    })
  }

  // Initial data fetch
  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboardData()
    }
  }, [isAuthenticated])

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
          <h2 className="text-xl font-semibold">Loading your dashboard...</h2>
          <p className="text-muted-foreground">Preparing your learning insights</p>
        </div>
      </div>
    )
  }

  // Error state
  if (!stats) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-12">
          <Card className="max-w-md mx-auto text-center">
            <CardContent className="p-8">
              <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Unable to load dashboard</h2>
              <p className="text-muted-foreground mb-4">
                There was an issue loading your dashboard data
              </p>
              <Button onClick={handleRefresh} disabled={isRefreshing}>
                {isRefreshing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Refreshing...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Try Again
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const quickActions = [
    {
      title: "Take Quiz",
      description: "Start a new learning session",
      icon: PlusCircle,
      action: () => navigate("/quizzes"),
      variant: "corporate" as const,
      color: "from-primary to-primary-light"
    },
    {
      title: "Practice Mode",
      description: "Review weak topics",
      icon: Target,
      action: () => navigate("/practice"),
      variant: "success" as const,
      color: "from-success to-success-light"
    },
    {
      title: "View History",
      description: "Check past performances",
      icon: History,
      action: () => navigate("/history"),
      variant: "outline" as const,
      color: "from-muted to-muted"
    },
    {
      title: "Leaderboard",
      description: "See global rankings",
      icon: Trophy,
      action: () => navigate("/leaderboard"),
      variant: "outline" as const,
      color: "from-muted to-muted"
    },
  ]

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 1) return "Just now"
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`
    if (diffInHours < 48) return "Yesterday"
    return date.toLocaleDateString()
  }

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 90) return "default"
    if (score >= 70) return "secondary"
    return "destructive"
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'strong': return 'text-success'
      case 'improving': return 'text-warning'
      case 'needs-work': return 'text-destructive'
      default: return 'text-muted-foreground'
    }
  }

  const getGoalStatus = (percentage: number) => {
    if (percentage >= 100) return { text: "Goal achieved! 🎉", color: "text-success" }
    if (percentage >= 80) return { text: "On track! 🎯", color: "text-success" }
    if (percentage >= 60) return { text: "Keep going! 💪", color: "text-warning" }
    return { text: "Need to catch up", color: "text-destructive" }
  }

  return (
    <div className="min-h-screen bg-background scrollbar-professional">
      <Header />
      
      {/* Page Header */}
      <PageHeader
        title={`Welcome, ${userProfile?.firstName || 'Learner'}! 👋`}
        description="Ready to continue your learning journey? Here's your progress overview."
        breadcrumb={[
          { name: "Dashboard", href: "/dashboard" }
        ]}
      >
        <div className="flex items-center gap-3">
          <Button variant="outline" size="lg" onClick={handleRefresh} disabled={isRefreshing}>
            {isRefreshing ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Refresh
          </Button>
          <Button variant="outline" size="lg" onClick={() => navigate("/profile")}>
            <User className="h-4 w-4 mr-2" />
            Profile
          </Button>
        </div>
      </PageHeader>

      <div className="container mx-auto container-padding py-12">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className="card-professional-elevated hover-lift">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Total Quizzes</p>
                  <p className="text-3xl font-bold text-foreground">{stats.totalQuizzes}</p>
                  <div className="flex items-center gap-1 text-xs text-success">
                    <TrendingUp className="h-3 w-3" />
                    +{Math.floor(stats.totalQuizzes * 0.1)} this week
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gradient-to-br from-primary to-primary-light bg-opacity-10">
                  <BookOpen className="h-8 w-8 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-professional-elevated hover-lift">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Average Score</p>
                  <p className="text-3xl font-bold text-foreground">{stats.averageScore}%</p>
                  <div className="flex items-center gap-1 text-xs text-success">
                    <TrendingUp className="h-3 w-3" />
                    +{Math.max(0, stats.averageScore - 80)}% improvement
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gradient-to-br from-success to-success-light bg-opacity-10">
                  <Target className="h-8 w-8 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-professional-elevated hover-lift">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Learning Streak</p>
                  <p className="text-3xl font-bold text-foreground">{stats.learningStreak} days</p>
                  <div className="flex items-center gap-1 text-xs text-warning">
                    <Zap className="h-3 w-3" />
                    🔥 Keep it up!
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gradient-to-br from-warning to-warning-light bg-opacity-10">
                  <Zap className="h-8 w-8 text-warning" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-professional-elevated hover-lift">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Global Rank</p>
                  <p className="text-3xl font-bold text-foreground">#{stats.globalRank}</p>
                  <div className="flex items-center gap-1 text-xs text-accent">
                    <Trophy className="h-3 w-3" />
                    Top {Math.ceil(stats.globalRank / 10)}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gradient-to-br from-accent to-accent-light bg-opacity-10">
                  <Trophy className="h-8 w-8 text-accent" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-foreground">Quick Actions</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              View All
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickActions.map((action, index) => (
              <Card 
                key={index} 
                className="card-professional-elevated cursor-pointer hover-lift group"
                onClick={action.action}
              >
                <CardContent className="p-6 text-center space-y-4">
                  <div className={`bg-gradient-to-br ${action.color} rounded-2xl p-4 w-fit mx-auto group-hover:scale-110 transition-transform duration-300`}>
                    <action.icon className="h-8 w-8 text-white" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold text-lg text-foreground">{action.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{action.description}</p>
                  </div>
                  <Button variant={action.variant} size="sm" className="w-full">
                    {action.title}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8 mb-12">
          {/* Recent Activity */}
          <Card className="lg:col-span-2 card-professional-elevated">
            <CardHeader className="pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <BarChart3 className="h-6 w-6 text-primary" />
                    Recent Activity
                  </CardTitle>
                  <CardDescription className="text-base mt-2">
                    Your latest quiz attempts and performance metrics
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate("/history")}>
                  View All
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentQuizzes.length > 0 ? (
                recentQuizzes.map((quiz) => (
                  <div 
                    key={quiz.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-card hover:bg-accent/5 transition-colors cursor-pointer border border-border/50"
                    onClick={() => navigate(`/quiz/${quiz.id}/results`)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-primary rounded-lg p-3">
                        <BookOpen className="h-5 w-5 text-white" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-semibold text-foreground">{quiz.quizTitle}</h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(quiz.completedAt)}
                          </span>
                          <span>•</span>
                          <span>{quiz.maxScore} questions</span>
                          <span>•</span>
                          <Badge variant="outline" className="text-xs">
                            {quiz.category}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        variant={getScoreBadgeVariant(quiz.score)}
                        className="text-sm px-3 py-1"
                      >
                        {quiz.score}%
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No quiz attempts yet</p>
                  <p className="text-sm">Start your learning journey by taking your first quiz!</p>
                  <Button 
                    variant="corporate" 
                    size="sm" 
                    className="mt-4"
                    onClick={() => navigate("/quizzes")}
                  >
                    Take Your First Quiz
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Progress & Achievements */}
          <div className="space-y-8">
            {/* Learning Progress */}
            <Card className="card-professional-elevated">
              <CardHeader className="pb-6">
                <CardTitle className="flex items-center gap-3 text-xl">
                  <TrendingUp className="h-6 w-6 text-success" />
                  Weekly Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">Weekly Goal</span>
                      <span className="text-muted-foreground">
                        {stats.weeklyGoalProgress}/7 quizzes
                      </span>
                    </div>
                    <div className="progress-bar h-3">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${Math.min(100, (stats.weeklyGoalProgress / 7) * 100)}%` }}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">Questions Answered</span>
                      <span className="text-muted-foreground">{stats.totalQuestions}</span>
                    </div>
                    <div className="progress-bar h-3">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${Math.min(100, (stats.totalQuestions / 100) * 100)}%` }}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">Categories Mastered</span>
                      <span className="text-muted-foreground">{stats.categoriesMastered}</span>
                    </div>
                    <div className="progress-bar h-3">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${Math.min(100, (stats.categoriesMastered / 5) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
                
                <Button 
                  variant="success" 
                  size="sm" 
                  className="w-full"
                  onClick={() => navigate("/quizzes")}
                >
                  Continue Learning
                </Button>
              </CardContent>
            </Card>

            {/* Achievements */}
            <Card className="card-professional-elevated">
              <CardHeader className="pb-6">
                <CardTitle className="flex items-center gap-3 text-xl">
                  <Award className="h-6 w-6 text-warning" />
                  Achievements
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {achievements.length > 0 ? (
                    achievements.slice(0, 4).map((achievement) => (
                      <div 
                        key={achievement.id} 
                        className={`flex items-center gap-3 p-3 rounded-lg border ${
                          achievement.unlocked 
                            ? 'bg-success/5 border-success/20' 
                            : 'bg-card border-border/50 opacity-50'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${
                          achievement.unlocked 
                            ? 'bg-success/20 text-success' 
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          <Award className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className={`font-medium text-sm ${
                            achievement.unlocked ? 'text-foreground' : 'text-muted-foreground'
                          }`}>
                            {achievement.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {achievement.description}
                          </div>
                          {achievement.progress && achievement.target && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Progress: {achievement.progress}/{achievement.target}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No achievements yet</p>
                      <p className="text-xs">Keep learning to unlock achievements!</p>
                    </div>
                  )}
                </div>
                {achievements.length > 4 && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-4"
                    onClick={() => navigate("/achievements")}
                  >
                    View All Achievements
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Learning Insights */}
        {insights && (
          <Card className="card-professional-elevated">
            <CardHeader className="pb-6">
              <CardTitle className="flex items-center gap-3 text-xl">
                <TargetIcon className="h-6 w-6 text-accent" />
                Learning Insights
              </CardTitle>
              <CardDescription className="text-base mt-2">
                AI-powered recommendations to optimize your learning path
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground">Focus Areas</h4>
                  <div className="space-y-2">
                    {insights.focusAreas.map((area, index) => (
                      <div key={index} className="flex items-center justify-between text-sm">
                        <span>{area.topic}</span>
                        <span className={getStatusColor(area.status)}>
                          {area.status === 'strong' ? 'Strong' : 
                           area.status === 'improving' ? 'Improving' : 'Needs work'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground">Recommendations</h4>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    {insights.recommendations.map((rec, index) => (
                      <p key={index}>• {rec}</p>
                    ))}
                  </div>
                </div>
                
                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground">Weekly Goal</h4>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">
                      {insights.weeklyGoal.percentage}%
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Goal: {insights.weeklyGoal.target} quizzes
                    </div>
                    <div className={`text-xs mt-1 ${getGoalStatus(insights.weeklyGoal.percentage).color}`}>
                      {getGoalStatus(insights.weeklyGoal.percentage).text}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default Dashboard