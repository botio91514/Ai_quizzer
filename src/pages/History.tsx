import { useState, useEffect } from "react"
import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  Search, 
  Filter, 
  Calendar, 
  Clock, 
  Target, 
  BookOpen,
  TrendingUp,
  ChevronLeft,
  MoreVertical,
  Download,
  Share2,
  Eye,
  Loader2
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { getUserQuizAttempts } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { getToken } from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"
import { Header } from "@/components/ui/header"

interface QuizHistory {
  id: string
  quiz: {
    id: string
  title: string
    difficulty: string
  }
  category: {
    name: string
  }
  score: number
  maxScore: number
  percentage: number
  timeSpent: number
  isCompleted: boolean
  completedAt: string
  startedAt: string
}

const History = () => {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState("")
  const [subjectFilter, setSubjectFilter] = useState("all")
  const [difficultyFilter, setDifficultyFilter] = useState("all")
  const [sortBy, setSortBy] = useState("recent")
  const [isLoading, setIsLoading] = useState(true)
  const [quizHistory, setQuizHistory] = useState<QuizHistory[]>([])
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  // Load quiz history
  useEffect(() => {
    const loadQuizHistory = async () => {
      try {
        setIsLoading(true)
        setError(null)

        // Get current user ID - this would typically come from auth context
        // For now, we'll use a placeholder - in a real app, you'd get this from auth
        const token = getToken()
        if (!token) {
          throw new Error("Not authenticated")
        }

        // Get user ID from auth context
        const userId = user?.id
        if (!userId) {
          // For testing, use a seeded user ID if auth context doesn't have user
          const token = getToken()
          if (token) {
            // Try to decode token manually to get user ID
            try {
              const base64Url = token.split('.')[1]
              const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
              const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
              }).join(''))
              
              const decoded = JSON.parse(jsonPayload)
              if (decoded && decoded.userId) {
                // Use the decoded user ID
                const response = await getUserQuizAttempts(decoded.userId, {
                  isCompleted: true,
                  page: 1,
                  limit: 20,
                })

                if (response.success) {
                  setQuizHistory(response.attempts || [])
                  setHasMore((response.attempts || []).length === 20)
                } else {
                  throw new Error(response.message || "Failed to load history")
                }
                return
              }
            } catch (decodeError) {
              console.error('Token decode error:', decodeError)
            }
          }
          throw new Error("User not authenticated")
        }

        const response = await getUserQuizAttempts(userId, {
          isCompleted: true,
          page: 1,
          limit: 20,
        })

        if (response.success) {
          setQuizHistory(response.attempts || [])
          setHasMore((response.attempts || []).length === 20)
        } else {
          throw new Error(response.message || "Failed to load history")
        }

      } catch (err) {
        console.error("Load quiz history error:", err)
        setError(err instanceof Error ? err.message : "Failed to load history")
        toast({
          title: "Error",
          description: "Failed to load quiz history. Please try again.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadQuizHistory()
  }, [toast])

  // Auto refresh every 15s and when tab regains focus
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isLoading) {
        // Light refetch of first page to keep list fresh
        (async () => {
          try {
            if (!user?.id) return
            const response = await getUserQuizAttempts(user.id, { isCompleted: true, page: 1, limit: 20 })
            if (response.success) {
              setQuizHistory(response.attempts || [])
              setHasMore((response.attempts || []).length === 20)
              setPage(1)
            }
          } catch {}
        })()
      }
    }, 15000)

    const onFocus = () => {
      if (!isLoading && user?.id) {
        getUserQuizAttempts(user.id, { isCompleted: true, page: 1, limit: 20 })
          .then(r => {
            if (r.success) {
              setQuizHistory(r.attempts || [])
              setHasMore((r.attempts || []).length === 20)
              setPage(1)
            }
          })
          .catch(() => {})
      }
    }
    window.addEventListener('visibilitychange', onFocus)
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener('visibilitychange', onFocus)
      window.removeEventListener('focus', onFocus)
    }
  }, [isLoading, user?.id])

  // Load more history
  const loadMore = async () => {
    try {
      const token = getToken()
      if (!token) return

      const userId = user?.id
      if (!userId) return
      const nextPage = page + 1

      const response = await getUserQuizAttempts(userId, {
        isCompleted: true,
        page: nextPage,
        limit: 20,
      })

      if (response.success) {
        setQuizHistory(prev => [...prev, ...(response.attempts || [])])
        setPage(nextPage)
        setHasMore((response.attempts || []).length === 20)
      }
    } catch (err) {
      console.error("Load more error:", err)
      toast({
        title: "Error",
        description: "Failed to load more history.",
        variant: "destructive",
      })
    }
  }

  // Filter and sort logic
  const filteredHistory = quizHistory
    .filter(quiz => {
      const matchesSearch = quiz.quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           quiz.category?.name.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesSubject = subjectFilter === "all" || quiz.category?.name === subjectFilter
      const matchesDifficulty = difficultyFilter === "all" || quiz.quiz.difficulty === difficultyFilter
      return matchesSearch && matchesSubject && matchesDifficulty
    })
    .sort((a, b) => {
      if (sortBy === "recent") return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      if (sortBy === "score") return b.percentage - a.percentage
      if (sortBy === "title") return a.quiz.title.localeCompare(b.quiz.title)
      return 0
    })

  const getScoreBadge = (percentage: number, isCompleted: boolean) => {
    if (!isCompleted) return <Badge variant="outline">In Progress</Badge>
    if (percentage >= 90) return <Badge className="bg-success text-success-foreground">Excellent</Badge>
    if (percentage >= 80) return <Badge className="bg-primary text-primary-foreground">Good</Badge>
    if (percentage >= 70) return <Badge className="bg-warning text-warning-foreground">Fair</Badge>
    return <Badge variant="destructive">Needs Work</Badge>
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    })
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const totalQuizzes = quizHistory.length
  const completedQuizzes = quizHistory.filter(q => q.isCompleted).length
  const averageScore = Math.round(
    quizHistory
      .filter(q => q.isCompleted)
      .reduce((sum, q) => sum + q.percentage, 0) / completedQuizzes
  ) || 0

  // Get unique categories and difficulties for filters
  const categories = Array.from(new Set(quizHistory.map(q => q.category?.name).filter(Boolean)))
  const difficulties = Array.from(new Set(quizHistory.map(q => q.quiz.difficulty).filter(Boolean)))

  if (isLoading && quizHistory.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading quiz history...</p>
        </div>
      </div>
    )
  }

  if (error && quizHistory.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </Button>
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
              variant="outline" 
              onClick={() => navigate("/dashboard")}
              className="glass-card mb-4"
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold">Quiz History</h1>
            <p className="text-muted-foreground">Track your learning progress over time</p>
          </div>
          <Button variant="outline" className="glass-card">
            <Download className="h-4 w-4 mr-2" />
            Export History
          </Button>
        </div>

        {/* Stats Summary */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="quiz-card">
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-primary mb-2">{totalQuizzes}</div>
              <p className="text-sm text-muted-foreground">Total Quizzes</p>
            </CardContent>
          </Card>
          <Card className="quiz-card">
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-success mb-2">{completedQuizzes}</div>
              <p className="text-sm text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
          <Card className="quiz-card">
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-warning mb-2">{averageScore}%</div>
              <p className="text-sm text-muted-foreground">Average Score</p>
            </CardContent>
          </Card>
          <Card className="quiz-card">
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-accent mb-2">7</div>
              <p className="text-sm text-muted-foreground">Day Streak</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="glass-card mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters & Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-5 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search quizzes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 glass-card"
                />
              </div>
              
              <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                <SelectTrigger className="glass-card">
                  <SelectValue placeholder="Subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
                <SelectTrigger className="glass-card">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Difficulties</SelectItem>
                  {difficulties.map(difficulty => (
                    <SelectItem key={difficulty} value={difficulty}>{difficulty}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="glass-card">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Most Recent</SelectItem>
                  <SelectItem value="score">Highest Score</SelectItem>
                  <SelectItem value="title">Title A-Z</SelectItem>
                </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm("")
                  setSubjectFilter("all")
                  setDifficultyFilter("all")
                  setSortBy("recent")
                }}
                className="glass-card"
              >
                Clear All
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quiz History List */}
        <div className="space-y-4">
          {filteredHistory.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="p-12 text-center">
                <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No quizzes found</h3>
                <p className="text-muted-foreground mb-4">
                  {quizHistory.length === 0 
                    ? "Start taking quizzes to see your history here"
                    : "Try adjusting your search or filter criteria"
                  }
                </p>
                <Button variant="hero" onClick={() => navigate("/dashboard")}>
                  {quizHistory.length === 0 ? "Take Your First Quiz" : "Take Another Quiz"}
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredHistory.map((quiz: any, index) => (
              <Card 
                key={quiz?.id || quiz?.attempt?.id || `${quiz?.quiz?.id || 'q'}-${index}`}
                className="quiz-card cursor-pointer stagger-fade"
                onClick={() => navigate(`/quiz/results`, { state: { attemptId: (quiz as any)?.id || (quiz as any)?.attempt?.id } })}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-lg mb-1">{quiz.quiz.title}</h3>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <BookOpen className="h-4 w-4" />
                              {quiz.category?.name || "Unknown"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {formatDate(quiz.completedAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {formatDuration(quiz.timeSpent)}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {quiz.quiz.difficulty}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getScoreBadge(quiz.percentage, quiz.isCompleted)}
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-6">
                          {quiz.isCompleted && (
                            <>
                              <div className="flex items-center gap-2">
                                <Target className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium">{quiz.percentage}%</span>
                                <span className="text-sm text-muted-foreground">
                                  ({quiz.score}/{quiz.maxScore} correct)
                                </span>
                              </div>
                              <div className="progress-bar w-32 h-2">
                                <div 
                                  className="progress-fill"
                                  style={{ width: `${quiz.percentage}%` }}
                                />
                              </div>
                            </>
                          )}
                          {!quiz.isCompleted && (
                            <span className="text-sm text-muted-foreground">
                              Continue where you left off
                            </span>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/quiz/results`, { state: { attemptId: (quiz as any)?.id || (quiz as any)?.attempt?.id } }) }}>
                            <Eye className="h-4 w-4 mr-1" />
                            Review
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Share2 className="h-4 w-4 mr-1" />
                            Share
                          </Button>
                          {!quiz.isCompleted && (
                            <Button variant="default" size="sm">
                              Continue
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Load More */}
        {hasMore && filteredHistory.length > 0 && (
          <div className="text-center mt-8">
            <Button 
              variant="outline" 
              className="glass-card"
              onClick={loadMore}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Loading...
                </>
              ) : (
                "Load More Results"
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default History