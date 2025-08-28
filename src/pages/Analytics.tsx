import { useState, useEffect } from "react"
import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Clock, 
  Brain,
  Award,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  Zap,
  BookOpen,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useToast } from "@/hooks/use-toast"
import { Header } from "@/components/ui/header"
import { useAuth } from "@/hooks/use-auth"
import { 
  getDashboardStats, 
  getRecentQuizzes, 
  getUserAchievements, 
  getLearningInsights 
} from "@/lib/api"

interface PerformanceData {
  totalQuizzes: number
  averageScore: number
  learningStreak: number
  globalRank: number
  weeklyGoalProgress: number
  totalQuestions: number
  categoriesMastered: number
}

interface QuizAttempt {
  id: string
  quizTitle: string
  score: number
  completedAt: string
  maxScore: number
  category: string
  timeSpent: number
}

interface CategoryPerformance {
  category: string
  totalQuizzes: number
  averageScore: number
  bestScore: number
  lastAttempt: string
  improvement: number
}

interface WeeklyProgress {
  week: string
  quizzesTaken: number
  averageScore: number
  timeSpent: number
  improvement: number
}

const Analytics = () => {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()
  
  // State
  const [timeRange, setTimeRange] = useState("30")
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null)
  const [recentQuizzes, setRecentQuizzes] = useState<QuizAttempt[]>([])
  const [categoryPerformance, setCategoryPerformance] = useState<CategoryPerformance[]>([])
  const [weeklyProgress, setWeeklyProgress] = useState<WeeklyProgress[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Load data
  useEffect(() => {
    loadAnalyticsData()
  }, [timeRange])

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!refreshing) {
        loadAnalyticsData(true)
      }
    }, 60000)

    return () => clearInterval(interval)
  }, [refreshing])

  const loadAnalyticsData = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      if (silent) setRefreshing(true)
      
      // Load all data in parallel
      const [statsRes, recentRes, achievementsRes, insightsRes] = await Promise.all([
        getDashboardStats(),
        getRecentQuizzes(),
        getUserAchievements(),
        getLearningInsights()
      ])

      if (statsRes.success) {
        setPerformanceData(statsRes.stats)
      }

      if (recentRes.success) {
        setRecentQuizzes(recentRes.quizzes || [])
      }

      // Generate real category performance data based on recent quizzes
      if (recentRes.success && recentRes.quizzes) {
        const categoryMap = new Map<string, {
          totalQuizzes: number
          totalScore: number
          bestScore: number
          lastAttempt: string
          scores: number[]
        }>()

        recentRes.quizzes.forEach((quiz: any) => {
          const category = quiz.category
          const score = Math.round((quiz.score / quiz.maxScore) * 100)
          
          if (!categoryMap.has(category)) {
            categoryMap.set(category, {
              totalQuizzes: 0,
              totalScore: 0,
              bestScore: 0,
              lastAttempt: quiz.completedAt,
              scores: []
            })
          }
          
          const catData = categoryMap.get(category)!
          catData.totalQuizzes++
          catData.totalScore += score
          catData.scores.push(score)
          if (score > catData.bestScore) {
            catData.bestScore = score
          }
          if (quiz.completedAt > catData.lastAttempt) {
            catData.lastAttempt = quiz.completedAt
          }
        })

        const realCategoryData: CategoryPerformance[] = Array.from(categoryMap.entries()).map(([category, data]) => {
          const avgScore = Math.round(data.totalScore / data.totalQuizzes)
          const recentScores = data.scores.slice(-3) // Last 3 attempts
          const improvement = recentScores.length >= 2 
            ? Math.round(((recentScores[recentScores.length - 1] - recentScores[0]) / recentScores[0]) * 100)
            : 0

          return {
            category,
            totalQuizzes: data.totalQuizzes,
            averageScore: avgScore,
            bestScore: data.bestScore,
            lastAttempt: data.lastAttempt,
            improvement
          }
        })

        setCategoryPerformance(realCategoryData)
      }

      // Generate real weekly progress data based on time range
      if (recentRes.success && recentRes.quizzes) {
        const weeks = generateWeeklyData(recentRes.quizzes, parseInt(timeRange))
        setWeeklyProgress(weeks)
      }

    } catch (error) {
      console.error("Failed to load analytics data:", error)
      if (!silent) {
        toast({
          title: "Error",
          description: "Failed to load analytics data. Please try again.",
          variant: "destructive"
        })
      }
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const generateWeeklyData = (quizzes: QuizAttempt[], days: number): WeeklyProgress[] => {
    const weeks: WeeklyProgress[] = []
    const now = new Date()
    
    for (let i = 0; i < Math.ceil(days / 7); i++) {
      const weekStart = new Date(now)
      weekStart.setDate(weekStart.getDate() - (days - (i * 7)))
      weekStart.setHours(0, 0, 0, 0)
      
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      weekEnd.setHours(23, 59, 59, 999)
      
      const weekQuizzes = quizzes.filter(quiz => {
        const quizDate = new Date(quiz.completedAt)
        return quizDate >= weekStart && quizDate <= weekEnd
      })
      
      const quizzesTaken = weekQuizzes.length
      const averageScore = quizzesTaken > 0 
        ? Math.round(weekQuizzes.reduce((sum, quiz) => sum + Math.round((quiz.score / quiz.maxScore) * 100), 0) / quizzesTaken)
        : 0
      const timeSpent = Math.round(weekQuizzes.reduce((sum, quiz) => sum + quiz.timeSpent, 0) / 60) // Convert to minutes
      
      const improvement = i > 0 && weeks[i - 1].averageScore > 0
        ? Math.round(((averageScore - weeks[i - 1].averageScore) / weeks[i - 1].averageScore) * 100)
        : 0
      
      weeks.push({
        week: `Week ${i + 1}`,
        quizzesTaken,
        averageScore,
        timeSpent,
        improvement
      })
    }
    
    return weeks.reverse() // Most recent first
  }

  const handleRefresh = () => {
    loadAnalyticsData()
  }

  const getPerformanceTrend = (current: number, previous: number) => {
    const change = current - previous
    const percentage = previous > 0 ? (change / previous) * 100 : 0
    
    if (change > 0) {
      return { trend: "up", value: percentage, color: "text-green-600" }
    } else if (change < 0) {
      return { trend: "down", value: Math.abs(percentage), color: "text-red-600" }
    } else {
      return { trend: "stable", value: 0, color: "text-gray-600" }
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600"
    if (score >= 80) return "text-blue-600"
    if (score >= 70) return "text-yellow-600"
    if (score >= 60) return "text-orange-600"
    return "text-red-600"
  }

  const getScoreBadge = (score: number) => {
    if (score >= 90) return <Badge className="bg-green-100 text-green-800">Excellent</Badge>
    if (score >= 80) return <Badge className="bg-blue-100 text-blue-800">Good</Badge>
    if (score >= 70) return <Badge className="bg-yellow-100 text-yellow-800">Average</Badge>
    if (score >= 60) return <Badge className="bg-orange-100 text-orange-800">Below Average</Badge>
    return <Badge className="bg-red-100 text-red-800">Needs Improvement</Badge>
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading analytics...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Performance Analytics</h1>
            <p className="text-muted-foreground">Track your learning progress and insights</p>
          </div>
          <div className="flex items-center gap-4">
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Button onClick={() => navigate("/quizzes")}>
              Take Quiz
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        {performanceData && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Quizzes</p>
                    <p className="text-3xl font-bold">{performanceData.totalQuizzes}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <span className="text-sm text-green-600">Real-time data</span>
                    </div>
                  </div>
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Average Score</p>
                    <p className={`text-3xl font-bold ${getScoreColor(performanceData.averageScore)}`}>
                      {performanceData.averageScore}%
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <span className="text-sm text-green-600">Live calculation</span>
                    </div>
                  </div>
                  <div className="p-3 bg-success/10 rounded-lg">
                    <Target className="h-6 w-6 text-success" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Learning Streak</p>
                    <p className="text-3xl font-bold text-warning">{performanceData.learningStreak} days</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Zap className="h-4 w-4 text-warning" />
                      <span className="text-sm text-warning">Auto-updating</span>
                    </div>
                  </div>
                  <div className="p-3 bg-warning/10 rounded-lg">
                    <Activity className="h-6 w-6 text-warning" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Global Rank</p>
                    <p className="text-3xl font-bold text-accent">#{performanceData.globalRank}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Award className="h-4 w-4 text-accent" />
                      <span className="text-sm text-accent">Live ranking</span>
                    </div>
                  </div>
                  <div className="p-3 bg-accent/10 rounded-lg">
                    <Award className="h-6 w-6 text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="progress">Progress</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Performance */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Recent Performance
                  </CardTitle>
                  <CardDescription>
                    Your last 5 quiz attempts (live data)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentQuizzes.length > 0 ? (
                      recentQuizzes.slice(0, 5).map((quiz) => (
                        <div key={quiz.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <h4 className="font-medium">{quiz.quizTitle}</h4>
                            <p className="text-sm text-muted-foreground">
                              {quiz.category} • {new Date(quiz.completedAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-2">
                              <span className={`font-bold ${getScoreColor(Math.round((quiz.score / quiz.maxScore) * 100))}`}>
                                {Math.round((quiz.score / quiz.maxScore) * 100)}%
                              </span>
                              {getScoreBadge(Math.round((quiz.score / quiz.maxScore) * 100))}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {quiz.timeSpent}s
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">No recent quizzes found</p>
                        <Button onClick={() => navigate("/quizzes")} className="mt-2">
                          Take Your First Quiz
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Weekly Goal Progress */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Weekly Goal Progress
                  </CardTitle>
                  <CardDescription>
                    Track your weekly learning goals (real-time)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Quizzes Completed</span>
                        <span className="text-sm text-muted-foreground">
                          {performanceData?.weeklyGoalProgress || 0}/7
                        </span>
                      </div>
                      <Progress 
                        value={((performanceData?.weeklyGoalProgress || 0) / 7) * 100} 
                        className="h-2" 
                      />
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Study Time</span>
                        <span className="text-sm text-muted-foreground">
                          {Math.round((recentQuizzes.reduce((sum, quiz) => sum + quiz.timeSpent, 0) / 60))}m/7h
                        </span>
                      </div>
                      <Progress 
                        value={Math.min((recentQuizzes.reduce((sum, quiz) => sum + quiz.timeSpent, 0) / 60) / 7 * 100, 100)} 
                        className="h-2" 
                      />
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Score Improvement</span>
                        <span className="text-sm text-muted-foreground">
                          {weeklyProgress.length > 1 ? 
                            `${weeklyProgress[weeklyProgress.length - 1].improvement > 0 ? '+' : ''}${weeklyProgress[weeklyProgress.length - 1].improvement}%` : 
                            '0%'
                          }
                        </span>
                      </div>
                      <Progress 
                        value={Math.max(0, Math.min(100, weeklyProgress.length > 1 ? weeklyProgress[weeklyProgress.length - 1].improvement + 50 : 50))} 
                        className="h-2" 
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Category Performance
                </CardTitle>
                <CardDescription>
                  Your performance across different topics (calculated from real data)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {categoryPerformance.length > 0 ? (
                  <div className="space-y-4">
                    {categoryPerformance.map((category) => (
                      <div key={category.category} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold">{category.category}</h3>
                          <div className="flex items-center gap-2">
                            {category.improvement > 0 ? (
                              <TrendingUp className="h-4 w-4 text-green-600" />
                            ) : (
                              <TrendingDown className="h-4 w-4 text-red-600" />
                            )}
                            <span className={`text-sm ${category.improvement > 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {category.improvement > 0 ? '+' : ''}{category.improvement}%
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <p className="text-2xl font-bold text-primary">{category.totalQuizzes}</p>
                            <p className="text-sm text-muted-foreground">Quizzes</p>
                          </div>
                          <div>
                            <p className={`text-2xl font-bold ${getScoreColor(category.averageScore)}`}>
                              {category.averageScore}%
                            </p>
                            <p className="text-sm text-muted-foreground">Average</p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-success">{category.bestScore}%</p>
                            <p className="text-sm text-muted-foreground">Best Score</p>
                          </div>
                        </div>
                        
                        <div className="mt-3">
                          <Progress value={category.averageScore} className="h-2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <PieChart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No category data available yet</p>
                    <p className="text-sm text-muted-foreground">Take quizzes to see your performance by category</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Progress Tab */}
          <TabsContent value="progress" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Weekly Progress
                </CardTitle>
                <CardDescription>
                  Your learning progress over time (calculated from real quiz data)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {weeklyProgress.length > 0 ? (
                  <div className="space-y-4">
                    {weeklyProgress.map((week, index) => (
                      <div key={week.week} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold">{week.week}</h3>
                          <div className="flex items-center gap-2">
                            {week.improvement > 0 ? (
                              <TrendingUp className="h-4 w-4 text-green-600" />
                            ) : week.improvement < 0 ? (
                              <TrendingDown className="h-4 w-4 text-red-600" />
                            ) : (
                              <div className="w-4 h-4" />
                            )}
                            <span className={`text-sm ${week.improvement > 0 ? 'text-green-600' : week.improvement < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                              {week.improvement > 0 ? '+' : ''}{week.improvement}%
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <p className="text-lg font-bold text-primary">{week.quizzesTaken}</p>
                            <p className="text-sm text-muted-foreground">Quizzes</p>
                          </div>
                          <div>
                            <p className={`text-lg font-bold ${getScoreColor(week.averageScore)}`}>
                              {week.averageScore}%
                            </p>
                            <p className="text-sm text-muted-foreground">Average</p>
                          </div>
                          <div>
                            <p className="text-lg font-bold text-warning">{week.timeSpent}m</p>
                            <p className="text-sm text-muted-foreground">Time Spent</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No progress data available yet</p>
                    <p className="text-sm text-muted-foreground">Take quizzes to see your weekly progress</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Insights Tab */}
          <TabsContent value="insights" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Strengths */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    Your Strengths
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {categoryPerformance.length > 0 ? (
                    <div className="space-y-3">
                      {categoryPerformance
                        .filter(cat => cat.averageScore >= 80)
                        .slice(0, 3)
                        .map((category) => (
                          <div key={category.category} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <div>
                              <p className="font-medium">{category.category}</p>
                              <p className="text-sm text-muted-foreground">
                                Consistently scoring {category.averageScore}%+
                              </p>
                            </div>
                          </div>
                        ))}
                      {categoryPerformance.filter(cat => cat.averageScore >= 80).length === 0 && (
                        <div className="text-center py-4">
                          <p className="text-muted-foreground">Keep practicing to build your strengths!</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-muted-foreground">Take quizzes to discover your strengths</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Areas for Improvement */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                    Areas for Improvement
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {categoryPerformance.length > 0 ? (
                    <div className="space-y-3">
                      {categoryPerformance
                        .filter(cat => cat.averageScore < 70)
                        .slice(0, 3)
                        .map((category) => (
                          <div key={category.category} className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
                            <XCircle className="h-5 w-5 text-orange-600" />
                            <div>
                              <p className="font-medium">{category.category}</p>
                              <p className="text-sm text-muted-foreground">
                                Average score: {category.averageScore}%
                              </p>
                            </div>
                          </div>
                        ))}
                      {categoryPerformance.filter(cat => cat.averageScore < 70).length === 0 && (
                        <div className="text-center py-4">
                          <p className="text-muted-foreground">Great job! Keep up the good work!</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-muted-foreground">Take quizzes to identify improvement areas</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  Personalized Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                {categoryPerformance.length > 0 ? (
                  <div className="space-y-4">
                    {categoryPerformance
                      .filter(cat => cat.averageScore < 70)
                      .slice(0, 2)
                      .map((category) => (
                        <div key={category.category} className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
                          <Target className="h-5 w-5 text-blue-600 mt-0.5" />
                          <div>
                            <h4 className="font-medium">Focus on {category.category}</h4>
                            <p className="text-sm text-muted-foreground">
                              Your {category.category} scores are below average ({category.averageScore}%). 
                              Try taking more {category.category} quizzes to improve.
                            </p>
                          </div>
                        </div>
                      ))}
                    {performanceData && performanceData.learningStreak < 3 && (
                      <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
                        <Target className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <h4 className="font-medium">Build Your Streak</h4>
                          <p className="text-sm text-muted-foreground">
                            You're on a {performanceData.learningStreak}-day streak! Try to maintain consistency 
                            by taking at least one quiz daily.
                          </p>
                        </div>
                      </div>
                    )}
                    {categoryPerformance.filter(cat => cat.averageScore < 70).length === 0 && (
                      <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
                        <Target className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <h4 className="font-medium">Excellent Performance!</h4>
                          <p className="text-sm text-muted-foreground">
                            You're doing great across all categories. Keep challenging yourself with more difficult quizzes!
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">Take quizzes to get personalized recommendations</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Call to Action */}
        <Card className="mt-8 bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
          <CardContent className="p-6 text-center">
            <h3 className="text-xl font-semibold mb-2">Ready to improve your performance?</h3>
            <p className="text-muted-foreground mb-4">
              Take more quizzes to see your analytics improve and unlock new insights!
            </p>
            <Button onClick={() => navigate("/quizzes")} className="mr-2">
              Take a Quiz
            </Button>
            <Button variant="outline" onClick={() => navigate("/profile")}>
              View Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Analytics
