import { useEffect, useState } from "react"
import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  Trophy, 
  Target, 
  Clock, 
  RefreshCw, 
  Home, 
  Share2, 
  BookOpen,
  CheckCircle,
  XCircle,
  Lightbulb,
  TrendingUp,
  Loader2
} from "lucide-react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { getQuizAttempt, getResultSuggestions, getUserQuizAttempts } from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"
import { useToast } from "@/hooks/use-toast"

interface QuizAttempt {
  id: string
  score: number
  maxScore: number
  percentage: number
  timeSpent: number
  isCompleted: boolean
  completedAt: string
  startedAt: string
  answers: any[]
  questionResults?: Array<{
    questionId: string
    questionText: string
    selectedAnswer: number | string | null
    answers: Array<{ id: string; answerText: string; isCorrect: boolean; order: number }>
  }>
  metadata: {
    totalQuestions: number
    correctAnswers: number
    incorrectAnswers: number
  }
  quiz: {
    id: string
    title: string
    description?: string
    difficulty: string
  }
  category?: {
    name: string
  }
}

const QuizResults = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { id: attemptId } = useParams()
  const { toast } = useToast()
  const { user } = useAuth()
  const [showConfetti, setShowConfetti] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])

  // Get attempt ID from params or location state
  const finalAttemptId = attemptId || location.state?.attemptId

  // Load quiz attempt data
  useEffect(() => {
    const loadQuizAttempt = async () => {
      if (!finalAttemptId) {
        setError("No quiz attempt found")
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)

        const response = await getQuizAttempt(finalAttemptId)
        if (!response.success) {
          throw new Error(response.message || "Failed to load quiz results")
        }

        // Normalize API response shape to what this page expects
        const raw: any = response.attempt
        const att: any = raw?.attempt ?? raw ?? {}

        const metaRaw = typeof att?.metadata === "string" ? (() => { try { return JSON.parse(att.metadata) } catch { return {} } })() : (att?.metadata || {})

        const normalizedAttempt: QuizAttempt = {
          id: att.id,
          score: Number(att.score ?? 0),
          maxScore: Number(att.maxScore ?? att.max_score ?? 0),
          percentage: Math.round(Number(att.percentage ?? 0)),
          timeSpent: Number(att.timeSpent ?? att.time_spent ?? 0),
          isCompleted: Boolean(att.isCompleted ?? att.is_completed ?? true),
          completedAt: att.completedAt ?? att.completed_at ?? new Date().toISOString(),
          startedAt: att.startedAt ?? att.started_at ?? att.createdAt ?? new Date().toISOString(),
          answers: Array.isArray(att.answers) ? att.answers : [],
          questionResults: Array.isArray(raw?.questionResults) ? raw.questionResults : undefined,
          metadata: {
            totalQuestions: Number(metaRaw?.totalQuestions ?? att.totalQuestions ?? 0),
            correctAnswers: Number(metaRaw?.correctAnswers ?? att.correctAnswers ?? 0),
            incorrectAnswers: Number(metaRaw?.incorrectAnswers ?? att.incorrectAnswers ?? 0),
          },
          quiz: {
            id: raw?.quiz?.id ?? att.quizId,
            title: raw?.quiz?.title ?? "Quiz",
            difficulty: raw?.quiz?.difficulty ?? "medium",
          },
          category: raw?.category ? { name: raw.category.name } : undefined,
        }

        setAttempt(normalizedAttempt)

        // Fetch AI suggestions
        if (finalAttemptId) {
          try {
            const s = await getResultSuggestions(finalAttemptId)
            if (s?.success && Array.isArray(s.suggestions)) {
              setSuggestions(s.suggestions)
            }
          } catch {}
        }

      } catch (err) {
        // Fallback: load latest attempt for the current user if available
        try {
          if (user?.id) {
            const latest = await getUserQuizAttempts(user.id, { page: 1, limit: 1 })
            const row = latest?.attempts?.[0]
            if (row) {
              const raw: any = row
              const att: any = raw?.attempt ?? raw ?? {}
              const metaRaw = typeof att?.metadata === "string" ? (() => { try { return JSON.parse(att.metadata) } catch { return {} } })() : (att?.metadata || {})
              const normalizedAttempt: QuizAttempt = {
                id: att.id,
                score: Number(att.score ?? 0),
                maxScore: Number(att.maxScore ?? att.max_score ?? 0),
                percentage: Math.round(Number(att.percentage ?? 0)),
                timeSpent: Number(att.timeSpent ?? att.time_spent ?? 0),
                isCompleted: Boolean(att.isCompleted ?? att.is_completed ?? true),
                completedAt: att.completedAt ?? att.completed_at ?? new Date().toISOString(),
                startedAt: att.startedAt ?? att.started_at ?? att.createdAt ?? new Date().toISOString(),
                answers: Array.isArray(att.answers) ? att.answers : [],
                metadata: {
                  totalQuestions: Number(metaRaw?.totalQuestions ?? att.totalQuestions ?? 0),
                  correctAnswers: Number(metaRaw?.correctAnswers ?? att.correctAnswers ?? 0),
                  incorrectAnswers: Number(metaRaw?.incorrectAnswers ?? att.incorrectAnswers ?? 0),
                },
                quiz: {
                  id: raw?.quiz?.id ?? att.quizId,
                  title: raw?.quiz?.title ?? "Quiz",
                  difficulty: raw?.quiz?.difficulty ?? "medium",
                },
                category: raw?.category ? { name: raw.category.name } : undefined,
              }
              setAttempt(normalizedAttempt)
              setIsLoading(false)
              return
            }
          }
        } catch {}

        console.error("Load quiz attempt error:", err)
        setError(err instanceof Error ? err.message : "Failed to load results")
        toast({
          title: "Error",
          description: "Failed to load quiz results. Please try again.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadQuizAttempt()
  }, [finalAttemptId, toast])

  // Show confetti for good scores
  useEffect(() => {
    if (attempt && attempt.percentage >= 70) {
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 3000)
    }
  }, [attempt])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading quiz results...</p>
        </div>
      </div>
    )
  }

  if (error || !attempt) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">{error || "Quiz results not found"}</p>
          <Button onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  const percentage = Number(attempt.percentage ?? 0)
  const totalSeconds = Number(attempt.timeSpent ?? 0)
  const timeSpentFormatted = Math.floor(totalSeconds / 60) + ":" + (totalSeconds % 60).toString().padStart(2, '0')

  const getScoreColor = () => {
    if (percentage >= 90) return "text-success"
    if (percentage >= 70) return "text-warning"
    return "text-destructive"
  }

  const getScoreMessage = () => {
    if (percentage >= 90) return "Outstanding! 🌟"
    if (percentage >= 80) return "Great job! 🎉"
    if (percentage >= 70) return "Good work! 👍"
    if (percentage >= 60) return "Not bad! 📚"
    return "Keep practicing! 💪"
  }

  const getScoreEmoji = () => {
    if (percentage >= 90) return "🏆"
    if (percentage >= 80) return "🥇"
    if (percentage >= 70) return "🥈"
    if (percentage >= 60) return "🥉"
    return "📖"
  }

  const aiTips = [
    "Focus on understanding React hooks - you missed 2 questions in this area",
    "Practice more component lifecycle methods",
    "Review JSX syntax and best practices",
    "Try building a small project to reinforce these concepts"
  ]

  return (
    <div className="min-h-screen bg-background py-8 relative">
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="confetti absolute w-2 h-2 bg-primary rounded"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                backgroundColor: ['hsl(var(--primary))', 'hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--accent))'][Math.floor(Math.random() * 4)]
              }}
            />
          ))}
        </div>
      )}

      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8 fade-in-up">
          <div className="text-6xl mb-4">{getScoreEmoji()}</div>
          <h1 className="text-4xl font-bold mb-2">{getScoreMessage()}</h1>
          <p className="text-xl text-muted-foreground">Quiz Completed: {attempt.quiz.title}</p>
        </div>

        {/* Score Overview */}
        <Card className="glass-card-elevated mb-8 fade-in-up">
          <CardContent className="p-8">
            <div className="grid md:grid-cols-4 gap-6 text-center">
              <div>
                <div className={`text-4xl font-bold mb-2 ${getScoreColor()}`}>
                  {percentage}%
                </div>
                <p className="text-sm text-muted-foreground">Score</p>
              </div>
              <div>
                <div className="text-4xl font-bold mb-2 text-primary">
                  {attempt.score}/{attempt.maxScore}
                </div>
                <p className="text-sm text-muted-foreground">Correct Answers</p>
              </div>
              <div>
                <div className="text-4xl font-bold mb-2 text-warning">
                  {timeSpentFormatted}
                </div>
                <p className="text-sm text-muted-foreground">Time Spent</p>
              </div>
              <div>
                <div className="text-4xl font-bold mb-2 text-success">
                  {attempt.metadata?.totalQuestions || 0}
                </div>
                <p className="text-sm text-muted-foreground">Total Questions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Breakdown */}
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          {/* Score Distribution */}
          <Card className="glass-card fade-in-up">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Score Breakdown
                </CardTitle>
              </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Correct Answers</span>
                            <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-success" />
                    <span className="font-medium">{attempt.metadata?.correctAnswers || 0}</span>
                                </div>
                              </div>
                <div className="flex items-center justify-between">
                  <span>Incorrect Answers</span>
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-destructive" />
                    <span className="font-medium">{attempt.metadata?.incorrectAnswers || 0}</span>
                            </div>
                          </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="font-medium">Accuracy</span>
                  <span className="font-bold text-lg">{percentage}%</span>
                        </div>
                      </div>
              </CardContent>
            </Card>

          {/* Time Analysis */}
          <Card className="glass-card fade-in-up">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Time Analysis
                </CardTitle>
              </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Total Time</span>
                  <span className="font-medium">{timeSpentFormatted}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Average per Question</span>
                  <span className="font-medium">
                    {Math.round(attempt.timeSpent / (attempt.metadata?.totalQuestions || 1))}s
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="font-medium">Efficiency</span>
                  <Badge variant={attempt.timeSpent < 300 ? "default" : "secondary"}>
                    {attempt.timeSpent < 300 ? "Fast" : "Normal"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
                </div>
                
        {/* AI Insights */}
        <Card className="glass-card mb-8 fade-in-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              AI Learning Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(suggestions.length ? suggestions : aiTips.slice(0, 2)).map((tip, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                  <TrendingUp className="h-5 w-5 text-primary mt-0.5" />
                  <p className="text-sm">{tip}</p>
                </div>
              ))}
                </div>
              </CardContent>
            </Card>

        {/* Review Answers */}
        {attempt.questionResults && attempt.questionResults.length > 0 && (
          <Card className="glass-card mb-8 fade-in-up">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Review Answers
                </CardTitle>
              </CardHeader>
            <CardContent className="space-y-6">
              {attempt.questionResults.map((qr, idx) => {
                const correctOption = qr.answers.find(a => a.isCorrect)
                const isCorrect = correctOption && (String(qr.selectedAnswer) === String(correctOption.id) || Number(qr.selectedAnswer) === Number(correctOption.order - 1) || Number(qr.selectedAnswer) === Number(correctOption.order))
                return (
                <div key={qr.questionId || idx} className="p-4 rounded-lg bg-muted/30">
                  <div className="mb-3 font-medium flex items-center gap-3">
                    <span>Q{idx + 1}. {qr.questionText}</span>
                    <Badge variant={isCorrect ? "default" : "destructive"}>{isCorrect ? "Correct" : "Incorrect"}</Badge>
                  </div>
                  <div className="space-y-2">
                    {qr.answers.map((a) => {
                      const isSelected = String(qr.selectedAnswer) === String(a.id) || Number(qr.selectedAnswer) === Number(a.order - 1) || Number(qr.selectedAnswer) === Number(a.order)
                      const base = "w-full text-left p-3 rounded border"
                      const cls = a.isCorrect
                        ? `${base} border-green-500/50 bg-green-500/10`
                        : isSelected
                          ? `${base} border-red-500/50 bg-red-500/10`
                          : `${base} border-border`
                      return (
                        <div key={a.id} className={cls}>
                          <div className="flex items-center gap-2">
                            {a.isCorrect ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : isSelected ? (
                              <XCircle className="h-4 w-4 text-red-600" />
                            ) : (
                              <span className="inline-block w-4" />
                            )}
                            <span className="flex-1">{a.answerText}</span>
                            {a.isCorrect && <Badge variant="outline">Correct answer</Badge>}
                            {!a.isCorrect && isSelected && <Badge variant="secondary">Your choice</Badge>}
                          </div>
                    </div>
                      )
                    })}
                  </div>
                </div>
              )})}
              </CardContent>
            </Card>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 fade-in-up">
          <Button 
            variant="hero" 
            onClick={() => navigate("/dashboard")}
            className="glass-card"
          >
            <Home className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => navigate(`/quiz/${attempt.quiz.id}`)}
            className="glass-card"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retake Quiz
                </Button>
          
          <Button 
            variant="outline" 
            className="glass-card"
          >
            <Share2 className="h-4 w-4 mr-2" />
            Share Results
                </Button>
          
          <Button 
            variant="outline" 
            onClick={() => navigate("/history")}
            className="glass-card"
          >
            <BookOpen className="h-4 w-4 mr-2" />
            View History
                </Button>
        </div>
      </div>
    </div>
  )
}

export default QuizResults