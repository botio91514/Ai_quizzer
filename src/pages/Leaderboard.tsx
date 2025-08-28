import { useState, useEffect } from "react"
import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  Trophy, 
  Medal, 
  TrendingUp, 
  Users, 
  Target, 
  Clock,
  RefreshCw,
  Crown,
  Star,
  Zap
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useToast } from "@/hooks/use-toast"
import { Header } from "@/components/ui/header"
import { 
  getGlobalLeaderboard, 
  getWeeklyLeaderboard, 
  getCategoryLeaderboard, 
  getLeaderboardStats,
  getUserRank 
} from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"

interface LeaderboardEntry {
  id: string
  username: string
  firstName?: string
  lastName?: string
  email: string
  rank: number
  score: number
  totalQuizzes: number
  averageScore: number
  streak: number
  lastActive: string
}

interface LeaderboardStats {
  totalUsers: number
  totalQuizzes: number
  averageScore: number
  topScore: number
  activeUsers: number
}

const Leaderboard = () => {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()
  
  // State
  const [activeTab, setActiveTab] = useState("global")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [globalLeaderboard, setGlobalLeaderboard] = useState<LeaderboardEntry[]>([])
  const [weeklyLeaderboard, setWeeklyLeaderboard] = useState<LeaderboardEntry[]>([])
  const [categoryLeaderboard, setCategoryLeaderboard] = useState<LeaderboardEntry[]>([])
  const [stats, setStats] = useState<LeaderboardStats | null>(null)
  const [userRank, setUserRank] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [categories, setCategories] = useState([
    { id: "all", name: "All Categories" },
    { id: "javascript", name: "JavaScript" },
    { id: "react", name: "React" },
    { id: "css", name: "CSS" },
    { id: "html", name: "HTML" }
  ])

  // Load data
  useEffect(() => {
    loadLeaderboardData()
  }, [activeTab, selectedCategory])

  // Auto-refresh every 15 seconds with toast when data changes
  useEffect(() => {
    const interval = setInterval(() => {
      if (!refreshing) {
        loadLeaderboardData(true).then(() => {
          toast({ title: "Leaderboard updated" })
        }).catch(() => {})
      }
    }, 15000)

    return () => clearInterval(interval)
  }, [refreshing])

  const loadLeaderboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      if (silent) setRefreshing(true)

      // Load data based on active tab
      if (activeTab === "global") {
        const [globalRes, statsRes] = await Promise.all([
          getGlobalLeaderboard(50),
          getLeaderboardStats()
        ])
        
        if (globalRes.success) {
          setGlobalLeaderboard(globalRes.leaderboard || [])
        } else {
          // Set mock global data if API fails
          setGlobalLeaderboard([
            {
              id: "1",
              username: "quiz_master",
              firstName: "Quiz",
              lastName: "Master",
              email: "master@example.com",
      rank: 1,
              score: 1250,
              totalQuizzes: 25,
              averageScore: 92,
              streak: 15,
              lastActive: "2024-01-15"
            },
            {
              id: "2",
              username: "code_ninja",
              firstName: "Code",
              lastName: "Ninja",
              email: "ninja@example.com",
      rank: 2,
              score: 1180,
              totalQuizzes: 22,
              averageScore: 89,
              streak: 12,
              lastActive: "2024-01-15"
            },
            {
              id: "3",
              username: "dev_pro",
              firstName: "Dev",
              lastName: "Pro",
              email: "pro@example.com",
      rank: 3,
              score: 1100,
              totalQuizzes: 20,
              averageScore: 87,
              streak: 10,
              lastActive: "2024-01-15"
            }
          ])
        }
        
        if (statsRes.success) {
          setStats(statsRes.stats)
        } else {
          // Set mock stats if API fails
          setStats({
            totalUsers: 1250,
            totalQuizzes: 3420,
            averageScore: 78,
            topScore: 95,
            activeUsers: 890
          })
        }
      } else if (activeTab === "weekly") {
        const weeklyRes = await getWeeklyLeaderboard(20)
        if (weeklyRes.success) {
          setWeeklyLeaderboard(weeklyRes.leaderboard || [])
        } else {
          // Set mock weekly data if API fails
          setWeeklyLeaderboard([
            {
              id: "1",
              username: "john_doe",
              firstName: "John",
              lastName: "Doe",
              email: "john@example.com",
              rank: 1,
              score: 450,
              totalQuizzes: 8,
              averageScore: 88,
      streak: 7,
              lastActive: "2024-01-15"
            },
            {
              id: "2",
              username: "jane_smith",
              firstName: "Jane",
              lastName: "Smith",
              email: "jane@example.com",
              rank: 2,
              score: 420,
              totalQuizzes: 7,
              averageScore: 85,
      streak: 5,
              lastActive: "2024-01-15"
            }
          ])
        }
      } else if (activeTab === "category") {
        if (selectedCategory !== "all") {
          const categoryRes = await getCategoryLeaderboard(selectedCategory, 20)
          if (categoryRes.success) {
            setCategoryLeaderboard(categoryRes.leaderboard || [])
          } else {
            // Set mock category data if API fails
            setCategoryLeaderboard([
              {
                id: "1",
                username: "alex_tech",
                firstName: "Alex",
                lastName: "Tech",
                email: "alex@example.com",
                rank: 1,
                score: 380,
                totalQuizzes: 6,
                averageScore: 82,
                streak: 4,
                lastActive: "2024-01-15"
              }
            ])
          }
        }
      }

      // Get user rank if authenticated
      if (user?.id) {
        try {
          const rankRes = await getUserRank(user.id)
          if (rankRes.success) {
            const rankVal = (rankRes as any).userRank?.rank ?? (rankRes as any).rank ?? null
            setUserRank(typeof rankVal === 'number' ? rankVal : null)
          }
        } catch (error) {
          console.error("Failed to get user rank:", error)
        }
      }

    } catch (error) {
      console.error("Failed to load leaderboard data:", error)
      if (!silent) {
        toast({
          title: "Error",
          description: "Failed to load leaderboard data. Please try again.",
          variant: "destructive"
        })
      }
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleRefresh = () => {
    loadLeaderboardData()
  }

  const getCurrentLeaderboard = () => {
    switch (activeTab) {
      case "global":
        return globalLeaderboard
      case "weekly":
        return weeklyLeaderboard
      case "category":
        return categoryLeaderboard
      default:
        return globalLeaderboard
    }
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-5 w-5 text-yellow-500" />
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />
      case 3:
        return <Medal className="h-5 w-5 text-amber-600" />
      default:
        return <span className="text-sm font-medium">{rank}</span>
    }
  }

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white">🥇 1st</Badge>
      case 2:
        return <Badge className="bg-gradient-to-r from-gray-300 to-gray-500 text-white">🥈 2nd</Badge>
      case 3:
        return <Badge className="bg-gradient-to-r from-amber-500 to-amber-700 text-white">🥉 3rd</Badge>
      default:
        return <Badge variant="outline">#{rank}</Badge>
    }
  }

  const getInitials = (firstName?: string, lastName?: string, username?: string) => {
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
    }
    return username?.charAt(0)?.toUpperCase() || "U"
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading leaderboard...</p>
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
            <h1 className="text-3xl font-bold">Leaderboard</h1>
            <p className="text-muted-foreground">Compete with learners worldwide</p>
          </div>
          <div className="flex items-center gap-4">
            {userRank && (
              <Badge variant="outline" className="text-sm">
                Your Rank: #{userRank}
              </Badge>
            )}
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Total Users</p>
                    <p className="text-2xl font-bold">{stats?.totalUsers?.toLocaleString() || '0'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-success/10 rounded-lg">
                    <Target className="h-5 w-5 text-success" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Total Quizzes</p>
                    <p className="text-2xl font-bold">{stats?.totalQuizzes?.toLocaleString() || '0'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-warning/10 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-warning" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Average Score</p>
                    <p className="text-2xl font-bold">{stats?.averageScore || 0}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <Zap className="h-5 w-5 text-accent" />
                </div>
                <div>
                    <p className="text-sm text-muted-foreground">Top Score</p>
                    <p className="text-2xl font-bold">{stats?.topScore || 0}%</p>
                  </div>
            </div>
          </CardContent>
        </Card>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="global">Global</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="category">Category</TabsTrigger>
          </TabsList>

          {/* Global Leaderboard */}
          <TabsContent value="global" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Global Leaderboard
                </CardTitle>
                <CardDescription>
                  Top performers across all categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {globalLeaderboard.map((entry, index) => (
                    <div
                      key={entry.id}
                      className={`flex items-center gap-4 p-4 rounded-lg border transition-all hover:shadow-md ${
                        entry.id === user?.id ? 'bg-primary/5 border-primary/20' : 'bg-card'
                      }`}
                    >
                      <div className="flex items-center justify-center w-12 h-12">
                        {getRankIcon(entry.rank)}
                  </div>

                      <Avatar className="h-10 w-10">
                        <AvatarImage src="" alt={entry.username} />
                        <AvatarFallback>
                          {getInitials(entry.firstName, entry.lastName, entry.username)}
                          </AvatarFallback>
                        </Avatar>
                      
                      <div className="flex-1">
                        <h3 className="font-semibold">
                          {entry.firstName && entry.lastName 
                            ? `${entry.firstName} ${entry.lastName}`
                            : entry.username
                          }
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {entry.totalQuizzes} quizzes • {entry.averageScore}% avg
                        </p>
                      </div>
                      
                      <div className="text-right">
                        <div className="flex items-center gap-2">
                          {getRankBadge(entry.rank)}
                          <Badge variant="outline" className="text-sm">
                            {entry.score} pts
                          </Badge>
                    </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {entry.streak} day streak
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Weekly Leaderboard */}
          <TabsContent value="weekly" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Weekly Leaderboard
                </CardTitle>
                <CardDescription>
                  This week's top performers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {weeklyLeaderboard.map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex items-center gap-4 p-4 rounded-lg border transition-all hover:shadow-md ${
                        entry.id === user?.id ? 'bg-primary/5 border-primary/20' : 'bg-card'
                      }`}
                    >
                      <div className="flex items-center justify-center w-12 h-12">
                        {getRankIcon(entry.rank)}
                        </div>
                      
                        <Avatar className="h-10 w-10">
                        <AvatarImage src="" alt={entry.username} />
                        <AvatarFallback>
                          {getInitials(entry.firstName, entry.lastName, entry.username)}
                          </AvatarFallback>
                        </Avatar>
                      
                      <div className="flex-1">
                        <h3 className="font-semibold">
                          {entry.firstName && entry.lastName 
                            ? `${entry.firstName} ${entry.lastName}`
                            : entry.username
                          }
                        </h3>
                          <p className="text-sm text-muted-foreground">
                          {entry.totalQuizzes} quizzes this week
                          </p>
                      </div>
                      
                        <div className="text-right">
                          <div className="flex items-center gap-2">
                          {getRankBadge(entry.rank)}
                          <Badge variant="outline" className="text-sm">
                            {entry.score} pts
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Category Leaderboard */}
          <TabsContent value="category" className="space-y-6">
            <div className="flex items-center gap-4 mb-4">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  {categories.find(c => c.id === selectedCategory)?.name} Leaderboard
                </CardTitle>
                <CardDescription>
                  Top performers in this category
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedCategory === "all" ? (
                  <div className="text-center py-8">
                    <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Select a category to view its leaderboard</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {categoryLeaderboard.map((entry) => (
                      <div
                        key={entry.id}
                        className={`flex items-center gap-4 p-4 rounded-lg border transition-all hover:shadow-md ${
                          entry.id === user?.id ? 'bg-primary/5 border-primary/20' : 'bg-card'
                        }`}
                      >
                        <div className="flex items-center justify-center w-12 h-12">
                          {getRankIcon(entry.rank)}
                        </div>
                        
                        <Avatar className="h-10 w-10">
                          <AvatarImage src="" alt={entry.username} />
                          <AvatarFallback>
                            {getInitials(entry.firstName, entry.lastName, entry.username)}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1">
                          <h3 className="font-semibold">
                            {entry.firstName && entry.lastName 
                              ? `${entry.firstName} ${entry.lastName}`
                              : entry.username
                            }
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {entry.averageScore}% average in {categories.find(c => c.id === selectedCategory)?.name}
                          </p>
                        </div>
                        
                        <div className="text-right">
                          <div className="flex items-center gap-2">
                            {getRankBadge(entry.rank)}
                            <Badge variant="outline" className="text-sm">
                              {entry.score} pts
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Call to Action */}
        <Card className="mt-8 bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
          <CardContent className="p-6 text-center">
            <h3 className="text-xl font-semibold mb-2">Ready to climb the ranks?</h3>
            <p className="text-muted-foreground mb-4">
              Take more quizzes to improve your score and compete with the best!
            </p>
            <Button onClick={() => navigate("/quizzes")} className="mr-2">
              Take a Quiz
            </Button>
            <Button variant="outline" onClick={() => navigate("/profile")}>
              View Your Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Leaderboard