import { useState, useEffect } from "react"
import { Button } from "@/components/ui/enhanced-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Clock, ChevronLeft, ChevronRight, Flag, Loader2 } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"
import { getQuizById, getQuizQuestions, submitQuizAttempt, getHint } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

interface QuizQuestion {
  id: string
  questionText: string
  questionType: string
  points: number
  explanation?: string
  answers?: {
    id: string
    answerText: string
    isCorrect: boolean
    order: number
  }[]
}

interface Quiz {
  id: string
  title: string
  description?: string
  difficulty: string
  timeLimit?: number
  passingScore: number
}

const Quiz = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const { toast } = useToast()
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>([])
  const [timeLeft, setTimeLeft] = useState(600) // 10 minutes default
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [error, setError] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [loadingHint, setLoadingHint] = useState<boolean>(false)

  // Load quiz data
  useEffect(() => {
    const loadQuiz = async () => {
      if (!id) return
      
      try {
        setIsLoading(true)
        setError(null)
        
        // Load quiz details
        const quizResponse = await getQuizById(id)
        if (!quizResponse.success) {
          throw new Error(quizResponse.message || "Failed to load quiz")
        }
        
        const quizData = quizResponse.quiz
        setQuiz(quizData)
        
        // Set time limit from quiz or use default
        if (quizData.timeLimit) {
          setTimeLeft(quizData.timeLimit * 60) // Convert minutes to seconds
        }
        
        // Load quiz questions
        const questionsResponse = await getQuizQuestions(id)
        if (!questionsResponse.success) {
          throw new Error(questionsResponse.message || "Failed to load questions")
        }
        
        setQuestions(questionsResponse.questions || [])
        
      } catch (err) {
        console.error("Load quiz error:", err)
        setError(err instanceof Error ? err.message : "Failed to load quiz")
        toast({
          title: "Error",
          description: "Failed to load quiz. Please try again.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadQuiz()
  }, [id, toast])

  // Initialize selected answers array when questions load
  useEffect(() => {
    if (questions.length > 0) {
      setSelectedAnswers(new Array(questions.length).fill(null))
    }
  }, [questions.length])

  // Timer effect
  useEffect(() => {
    if (timeLeft > 0 && !isSubmitted && !isLoading) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000)
      return () => clearTimeout(timer)
    } else if (timeLeft === 0 && !isSubmitted && !isLoading) {
      handleSubmit()
    }
  }, [timeLeft, isSubmitted, isLoading])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...selectedAnswers]
    newAnswers[currentQuestion] = answerIndex
    setSelectedAnswers(newAnswers)
  }

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setHint(null)
    }
  }

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1)
      setHint(null)
    }
  }

  const handleHint = async () => {
    if (!id || !questions[currentQuestion]) return
    try {
      setLoadingHint(true)
      const resp = await getHint(id, questions[currentQuestion].id)
      if (resp?.success && resp.hint) setHint(resp.hint)
    } catch (e) {
      setHint("Hint is currently unavailable. Try again soon.")
    } finally {
      setLoadingHint(false)
    }
  }

  const handleSubmit = async () => {
    if (!quiz || !id) return
    
    setIsSubmitted(true)
    
    try {
      // Prepare answers for submission
      const answers = selectedAnswers.map((answer, index) => ({
        questionId: questions[index].id,
        selectedAnswer: answer || 0,
        timeSpent: 0, // Could track per question time if needed
      }))

      // Submit quiz attempt
      const response = await submitQuizAttempt({
        quizId: id,
        answers,
        timeSpent: 600 - timeLeft, // Total time spent
      })

      if (!response.success) {
        throw new Error(response.message || "Failed to submit quiz")
      }

      // Navigate to results
      navigate("/quiz/results", { 
        state: { 
          attemptId: response.attempt.id,
          quizTitle: quiz.title,
          timeSpent: 600 - timeLeft
        } 
      })

    } catch (err) {
      console.error("Submit quiz error:", err)
      toast({
        title: "Error",
        description: "Failed to submit quiz. Please try again.",
        variant: "destructive",
      })
      setIsSubmitted(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading quiz...</p>
        </div>
      </div>
    )
  }

  if (error || !quiz || questions.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">{error || "Quiz not found"}</p>
          <Button onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  const totalQuestions = questions.length
  const progress = ((currentQuestion + 1) / totalQuestions) * 100
  const currentQuestionData = questions[currentQuestion]

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <Button 
              variant="outline" 
              onClick={() => navigate("/dashboard")}
              className="glass-card"
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <div className="flex items-center gap-4">
              <Badge variant="outline" className="glass-card">
                <Clock className="h-4 w-4 mr-1" />
                {formatTime(timeLeft)}
              </Badge>
              <Button 
                variant="warning" 
                size="sm" 
                onClick={handleSubmit}
                disabled={isSubmitted}
              >
                <Flag className="h-4 w-4 mr-2" />
                {isSubmitted ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </div>
          
          <h1 className="text-3xl font-bold mb-2">{quiz.title}</h1>
          <div className="flex items-center gap-4 text-muted-foreground">
            <span>Question {currentQuestion + 1} of {totalQuestions}</span>
            <span>•</span>
            <span>{Math.round(progress)}% Complete</span>
            <span>•</span>
            <Badge variant="outline">{quiz.difficulty}</Badge>
          </div>
          
          <Progress value={progress} className="mt-4 h-2" />
        </div>

        {/* Question Card */}
        <Card className="glass-card-elevated mb-8 fade-in-up">
          <CardHeader>
            <CardTitle className="text-xl leading-relaxed">
              {currentQuestionData.questionText}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentQuestionData.answers?.map((answer, index) => (
              <button
                key={answer.id}
                onClick={() => handleAnswerSelect(index)}
                className={`w-full p-4 text-left rounded-lg border-2 transition-all duration-200 ${
                  selectedAnswers[currentQuestion] === index
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:border-primary/50 bg-card hover:bg-accent/50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-sm font-medium ${
                    selectedAnswers[currentQuestion] === index
                      ? "border-primary bg-primary text-white"
                      : "border-muted-foreground text-muted-foreground"
                  }`}>
                    {String.fromCharCode(65 + index)}
                  </div>
                  <span className="flex-1">{answer.answerText}</span>
                </div>
              </button>
            ))}
            <div className="flex items-center justify-between pt-2">
              <Button variant="ghost" size="sm" onClick={handleHint} disabled={loadingHint}>
                {loadingHint ? "Getting hint..." : "Need a hint?"}
              </Button>
              {hint && <span className="text-sm text-muted-foreground max-w-[70%] text-right">{hint}</span>}
            </div>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentQuestion === 0}
            className="glass-card"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          <div className="flex items-center gap-2">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                className={`w-8 h-8 rounded-full text-sm font-medium transition-all ${
                  index === currentQuestion
                    ? "bg-primary text-white"
                    : selectedAnswers[index] !== null
                    ? "bg-success text-white"
                    : "bg-muted text-muted-foreground hover:bg-accent"
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          {currentQuestion === totalQuestions - 1 ? (
            <Button
              variant="hero"
              onClick={handleSubmit}
              disabled={selectedAnswers.some(answer => answer === null) || isSubmitted}
            >
              {isSubmitted ? "Submitting..." : "Submit Quiz"}
            </Button>
          ) : (
            <Button
              variant="default"
              onClick={handleNext}
              disabled={selectedAnswers[currentQuestion] === null}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>

        {/* Question Overview */}
        <Card className="glass-card mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Quiz Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {questions.map((_, index) => (
                <div
                  key={index}
                  className={`aspect-square rounded-lg flex items-center justify-center text-sm font-medium cursor-pointer transition-all ${
                    index === currentQuestion
                      ? "bg-primary text-white"
                      : selectedAnswers[index] !== null
                      ? "bg-success text-white"
                      : "bg-muted text-muted-foreground hover:bg-accent"
                  }`}
                  onClick={() => setCurrentQuestion(index)}
                >
                  {index + 1}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-success rounded"></div>
                <span>Answered ({selectedAnswers.filter(a => a !== null).length})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-muted rounded"></div>
                <span>Unanswered ({selectedAnswers.filter(a => a === null).length})</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Quiz