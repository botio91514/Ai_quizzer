import { useState, useEffect } from "react"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  User, 
  Trophy, 
  BookOpen, 
  Target,
  ArrowLeft,
  TrendingUp,
  Clock,
  Award,
  Edit,
  Save,
  X,
  Star,
  Zap,
  Brain,
  CheckCircle,
  Lock
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useToast } from "@/hooks/use-toast"
import { Header } from "@/components/ui/header"
import { 
  getUserProfile, 
  updateUserProfile, 
  getDashboardStats, 
  getRecentQuizzes, 
  getUserAchievements, 
  getLearningInsights 
} from "@/lib/api"

// Types
interface UserStats {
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
    status: "strong" | "improving" | "needs-work"
    score: number
  }>
  recommendations: string[]
  weeklyGoal: {
    current: number
    target: number
    percentage: number
    status: "on-track" | "behind" | "ahead"
  }
}

interface RecentQuiz {
  id: string
  quizTitle: string
  score: number
  completedAt: string
  maxScore: number
  category: string
  timeSpent: number
}

const Profile = () => {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  // State
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<UserStats | null>(null)
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [insights, setInsights] = useState<LearningInsight | null>(null)
  const [recentQuizzes, setRecentQuizzes] = useState<RecentQuiz[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: ""
  })

  // Load data
  useEffect(() => {
    if (isAuthenticated) {
      loadProfileData()
    }
  }, [isAuthenticated])

  const loadProfileData = async () => {
    try {
      setLoading(true)
      
      // Load all data in parallel
      const [profileRes, statsRes, achievementsRes, insightsRes, recentRes] = await Promise.all([
        getUserProfile(),
        getDashboardStats(),
        getUserAchievements(),
        getLearningInsights(),
        getRecentQuizzes()
      ])

      // Update state
      if (profileRes.success && profileRes.user) {
        setEditForm({
          firstName: profileRes.user.firstName || "",
          lastName: profileRes.user.lastName || "",
          username: profileRes.user.username || "",
          email: profileRes.user.email || ""
        })
      }

      if (statsRes.success) {
        setStats(statsRes.stats)
      }

      if (achievementsRes.success) {
        setAchievements(achievementsRes.achievements)
      }

      if (insightsRes.success) {
        setInsights(insightsRes.insights)
      }

      if (recentRes.success) {
        setRecentQuizzes(recentRes.quizzes)
      }

    } catch (error) {
      console.error("Failed to load profile data:", error)
      toast({
        title: "Error",
        description: "Failed to load profile data. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveProfile = async () => {
    try {
      const response = await updateUserProfile(editForm)
      
      if (response.success) {
        toast({
          title: "Success",
          description: "Profile updated successfully!",
        })
        setIsEditing(false)
        // Reload profile data to get updated info
        loadProfileData()
      }
    } catch (error) {
      console.error("Failed to update profile:", error)
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive"
      })
    }
  }

  const getInitials = (firstName?: string, lastName?: string) => {
    const first = firstName?.charAt(0) || ""
    const last = lastName?.charAt(0) || ""
    return (first + last).toUpperCase() || user?.username?.charAt(0)?.toUpperCase() || "U"
  }

  const getAchievementIcon = (icon: string) => {
    switch (icon) {
      case "fire": return <Zap className="h-6 w-6" />
      case "target": return <Target className="h-6 w-6" />
      case "trending-up": return <TrendingUp className="h-6 w-6" />
      case "trophy": return <Trophy className="h-6 w-6" />
      case "brain": return <Brain className="h-6 w-6" />
      default: return <Star className="h-6 w-6" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "strong": return "text-green-600"
      case "improving": return "text-blue-600"
      case "needs-work": return "text-red-600"
      default: return "text-gray-600"
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-12">
          <div className="text-center">
            <p className="text-muted-foreground">Please log in to view your profile.</p>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading your profile...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <Button 
              variant="ghost" 
              onClick={() => navigate("/dashboard")}
              className="mb-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold">Profile</h1>
            <p className="text-muted-foreground">Manage your account and track your progress</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <Avatar className="h-24 w-24 mx-auto mb-4">
                    <AvatarImage src="" alt={user?.username} />
                    <AvatarFallback className="text-2xl font-bold">
                      {getInitials(editForm.firstName, editForm.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-xl font-semibold">
                    {editForm.firstName && editForm.lastName 
                      ? `${editForm.firstName} ${editForm.lastName}`
                      : editForm.username || "User"
                    }
                  </h2>
                  <p className="text-muted-foreground">{editForm.email}</p>
                  <Badge variant="outline" className="mt-2">
                    {user?.role || "Learner"}
                  </Badge>
                </div>

                {/* Edit Profile Button */}
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Edit Profile</DialogTitle>
                      <DialogDescription>
                        Update your personal information
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="firstName">First Name</Label>
                          <Input
                            id="firstName"
                            value={editForm.firstName}
                            onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="lastName">Last Name</Label>
                          <Input
                            id="lastName"
                            value={editForm.lastName}
                            onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="username">Username</Label>
                        <Input
                          id="username"
                          value={editForm.username}
                          onChange={(e) => setEditForm(prev => ({ ...prev, username: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={handleSaveProfile} className="flex-1">
                          <Save className="h-4 w-4 mr-2" />
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stats Overview */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <BookOpen className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Quizzes</p>
                        <p className="text-2xl font-bold">{stats.totalQuizzes}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-success/10 rounded-lg">
                        <TrendingUp className="h-5 w-5 text-success" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Average Score</p>
                        <p className="text-2xl font-bold">{stats.averageScore}%</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-warning/10 rounded-lg">
                        <Clock className="h-5 w-5 text-warning" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Learning Streak</p>
                        <p className="text-2xl font-bold">{stats.learningStreak} days</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent/10 rounded-lg">
                        <Trophy className="h-5 w-5 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Global Rank</p>
                        <p className="text-2xl font-bold">#{stats.globalRank}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Tabs for different sections */}
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="achievements">Achievements</TabsTrigger>
                <TabsTrigger value="insights">Learning Insights</TabsTrigger>
                <TabsTrigger value="recent">Recent Activity</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                {/* Performance Metrics */}
                {stats && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="h-5 w-5" />
                        Performance Metrics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Weekly Goal Progress</span>
                          <span className="text-sm text-muted-foreground">
                            {stats.weeklyGoalProgress}/7 quizzes
                          </span>
                        </div>
                        <Progress 
                          value={(stats.weeklyGoalProgress / 7) * 100} 
                          className="h-2" 
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-primary">{stats.totalQuestions}</p>
                          <p className="text-sm text-muted-foreground">Questions Answered</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-success">{stats.categoriesMastered}</p>
                          <p className="text-sm text-muted-foreground">Categories Mastered</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Award className="h-5 w-5" />
                      Quick Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Button 
                        variant="outline" 
                        className="h-auto p-4 flex-col gap-2"
                        onClick={() => navigate("/quizzes")}
                      >
                        <BookOpen className="h-6 w-6" />
                        <span>Take a Quiz</span>
                      </Button>
                      <Button 
                        variant="outline" 
                        className="h-auto p-4 flex-col gap-2"
                        onClick={() => navigate("/history")}
                      >
                        <Target className="h-6 w-6" />
                        <span>View History</span>
                      </Button>
                      <Button 
                        variant="outline" 
                        className="h-auto p-4 flex-col gap-2"
                        onClick={() => navigate("/leaderboard")}
                      >
                        <Trophy className="h-6 w-6" />
                        <span>Leaderboard</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Achievements Tab */}
              <TabsContent value="achievements" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="h-5 w-5" />
                      Your Achievements
                    </CardTitle>
                    <CardDescription>
                      Track your progress and unlock new achievements
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {achievements.map((achievement) => (
                        <div
                          key={achievement.id}
                          className={`p-4 rounded-lg border ${
                            achievement.unlocked 
                              ? "bg-gradient-to-r from-green-50 to-emerald-50 border-green-200" 
                              : "bg-gray-50 border-gray-200"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${
                              achievement.unlocked 
                                ? "bg-green-100 text-green-600" 
                                : "bg-gray-100 text-gray-400"
                            }`}>
                              {achievement.unlocked ? (
                                getAchievementIcon(achievement.icon)
                              ) : (
                                <Lock className="h-6 w-6" />
                              )}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold">{achievement.name}</h3>
                              <p className="text-sm text-muted-foreground mt-1">
                                {achievement.description}
                              </p>
                              {achievement.unlocked && achievement.unlockedAt && (
                                <p className="text-xs text-green-600 mt-2">
                                  Unlocked {new Date(achievement.unlockedAt).toLocaleDateString()}
                                </p>
                              )}
                              {!achievement.unlocked && achievement.progress && achievement.target && (
                                <div className="mt-2">
                                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                    <span>Progress</span>
                                    <span>{achievement.progress}/{achievement.target}</span>
                                  </div>
                                  <Progress 
                                    value={(achievement.progress / achievement.target) * 100} 
                                    className="h-1" 
                                  />
                                </div>
                              )}
                            </div>
                            {achievement.unlocked && (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Learning Insights Tab */}
              <TabsContent value="insights" className="space-y-6">
                {insights && (
                  <>
                    {/* Focus Areas */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Brain className="h-5 w-5" />
                          Focus Areas
                        </CardTitle>
                        <CardDescription>
                          Your performance across different topics
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {insights.focusAreas.map((area, index) => (
                            <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                              <div>
                                <h4 className="font-medium">{area.topic}</h4>
                                <p className={`text-sm ${getStatusColor(area.status)}`}>
                                  {area.status === "strong" && "Strong performance"}
                                  {area.status === "improving" && "Improving"}
                                  {area.status === "needs-work" && "Needs more practice"}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold">{area.score}%</p>
                                <Progress value={area.score} className="w-20 h-2" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Recommendations */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Target className="h-5 w-5" />
                          Personalized Recommendations
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {insights.recommendations.map((rec, index) => (
                            <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                              <div className="p-1 bg-blue-100 rounded-full mt-0.5">
                                <Target className="h-4 w-4 text-blue-600" />
                              </div>
                              <p className="text-sm">{rec}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Weekly Goal */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Clock className="h-5 w-5" />
                          Weekly Goal Progress
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-center">
                          <p className="text-3xl font-bold text-primary">
                            {insights.weeklyGoal.current}/{insights.weeklyGoal.target}
                          </p>
                          <p className="text-muted-foreground mb-4">quizzes completed this week</p>
                          <Progress 
                            value={insights.weeklyGoal.percentage} 
                            className="h-3" 
                          />
                          <p className="text-sm text-muted-foreground mt-2">
                            {insights.weeklyGoal.status === "on-track" && "On track to meet your goal!"}
                            {insights.weeklyGoal.status === "behind" && "Keep going! You're catching up."}
                            {insights.weeklyGoal.status === "ahead" && "Great job! You're ahead of schedule."}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}
              </TabsContent>

              {/* Recent Activity Tab */}
              <TabsContent value="recent" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-5 w-5" />
                      Recent Quiz Activity
                    </CardTitle>
                    <CardDescription>
                      Your latest quiz attempts and performance
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {recentQuizzes.length > 0 ? (
                      <div className="space-y-4">
                        {recentQuizzes.map((quiz) => (
                          <div key={quiz.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex-1">
                              <h4 className="font-medium">{quiz.quizTitle}</h4>
                              <p className="text-sm text-muted-foreground">
                                {quiz.category} • {new Date(quiz.completedAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold">
                                {Math.round((quiz.score / quiz.maxScore) * 100)}%
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {quiz.timeSpent}s
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">No recent quiz activity</p>
                        <Button 
                          onClick={() => navigate("/quizzes")}
                          className="mt-4"
                        >
                          Take Your First Quiz
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile
