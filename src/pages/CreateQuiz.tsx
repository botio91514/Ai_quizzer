import { useState } from "react"
import { PageHeader } from "@/components/ui/header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/enhanced-button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Trash, ChevronLeft } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { createQuiz, generateQuizWithAI } from "@/lib/api"
import { useNavigate } from "react-router-dom"

type Answer = { answerText: string; isCorrect: boolean; order?: number }
type Question = { questionText: string; questionType: string; points?: number; explanation?: string; answers: Answer[] }

export default function CreateQuiz() {
  const { toast } = useToast()
  const navigate = useNavigate()

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [difficulty, setDifficulty] = useState("intermediate")
  const [timeLimit, setTimeLimit] = useState<number>(10)
  const [questions, setQuestions] = useState<Question[]>([
    { questionText: "", questionType: "multiple_choice", points: 1, explanation: "", answers: [
      { answerText: "", isCorrect: true, order: 1 },
      { answerText: "", isCorrect: false, order: 2 },
      { answerText: "", isCorrect: false, order: 3 },
      { answerText: "", isCorrect: false, order: 4 }
    ]}
  ])
  const [submitting, setSubmitting] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTopic, setAiTopic] = useState("")
  const [aiGrade, setAiGrade] = useState("")

  const addQuestion = () => {
    setQuestions(qs => [...qs, { questionText: "", questionType: "multiple_choice", points: 1, explanation: "", answers: [
      { answerText: "", isCorrect: true, order: 1 },
      { answerText: "", isCorrect: false, order: 2 },
      { answerText: "", isCorrect: false, order: 3 },
      { answerText: "", isCorrect: false, order: 4 }
    ] }])
  }

  const removeQuestion = (idx: number) => {
    setQuestions(qs => qs.filter((_, i) => i !== idx))
  }

  const updateQuestion = (idx: number, patch: Partial<Question>) => {
    setQuestions(qs => qs.map((q, i) => i === idx ? { ...q, ...patch } : q))
  }

  const updateAnswer = (qIdx: number, aIdx: number, patch: Partial<Answer>) => {
    setQuestions(qs => qs.map((q, i) => {
      if (i !== qIdx) return q
      const answers = q.answers.map((a, j) => j === aIdx ? { ...a, ...patch } : a)
      return { ...q, answers }
    }))
  }

  const markCorrect = (qIdx: number, aIdx: number) => {
    setQuestions(qs => qs.map((q, i) => {
      if (i !== qIdx) return q
      const answers = q.answers.map((a, j) => ({ ...a, isCorrect: j === aIdx }))
      return { ...q, answers }
    }))
  }

  const onSubmit = async () => {
    if (!title.trim()) {
      toast({ title: "Title required", variant: "destructive" })
      return
    }
    if (questions.some(q => !q.questionText.trim())) {
      toast({ title: "All questions need text", variant: "destructive" })
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        title,
        description,
        difficulty,
        timeLimit,
        questions: questions.map((q, i) => ({
          questionText: q.questionText,
          questionType: q.questionType,
          points: q.points || 1,
          explanation: q.explanation,
          answers: q.answers.map((a, j) => ({ answerText: a.answerText, isCorrect: a.isCorrect, order: a.order ?? (j + 1) }))
        }))
      }
      const res = await createQuiz(payload)
      if (res.success) {
        toast({ title: "Quiz created" })
        navigate(`/quiz/${res.quiz?.quiz?.id || res.quiz?.id}`)
      } else {
        toast({ title: "Failed to create quiz", description: res.message || "" , variant: "destructive"})
      }
    } catch (e: any) {
      toast({ title: "Failed to create quiz", description: e?.message || "", variant: "destructive" })
    } finally {
      setSubmitting(false)
    }
  }

  const onQuickAI = async () => {
    if (!aiTopic.trim()) {
      toast({ title: "Topic required", description: "Enter a topic for AI generation.", variant: "destructive" })
      return
    }
    setAiLoading(true)
    try {
      const resp = await generateQuizWithAI({ topic: aiTopic, grade: aiGrade || undefined, difficulty, numQuestions: questions.length || 5 })
      if ((resp as any).success && Array.isArray((resp as any).questions)) {
        setTitle((resp as any).title || aiTopic + " Quiz")
        setDescription((resp as any).description || "")
        const qs = (resp as any).questions.map((q: any) => ({
          questionText: q.questionText || "",
          questionType: q.questionType || "multiple_choice",
          points: q.points || 1,
          explanation: q.explanation || "",
          answers: (q.answers || []).map((a: any, idx: number) => ({
            answerText: a.answerText || "",
            isCorrect: !!a.isCorrect,
            order: a.order || (idx + 1)
          }))
        }))
        setQuestions(qs.length ? qs : questions)
        toast({ title: "AI draft ready", description: "Review and edit before creating." })
      } else {
        toast({ title: "AI failed", description: (resp as any)?.message || "Could not generate quiz.", variant: "destructive" })
      }
    } catch (e: any) {
      toast({ title: "AI error", description: e?.message || "", variant: "destructive" })
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <PageHeader title="Create Quiz" description="Build a new quiz with questions and answers">
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ChevronLeft className="h-4 w-4 mr-2" /> Back
        </Button>
      </PageHeader>
      <div className="container mx-auto px-4 py-8 max-w-5xl space-y-6">
        <Card>
          <CardContent className="space-y-4 p-6">
            <Input placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
            <Textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger><SelectValue placeholder="Difficulty" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
              <Input type="number" min={1} placeholder="Time limit (minutes)" value={timeLimit} onChange={e => setTimeLimit(parseInt(e.target.value || '10', 10))} />
              <div className="flex gap-2">
                <Input placeholder="AI Topic (e.g., JS arrays)" value={aiTopic} onChange={e => setAiTopic(e.target.value)} />
                <Input placeholder="Grade (optional)" value={aiGrade} onChange={e => setAiGrade(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={onQuickAI} disabled={aiLoading}>
                {aiLoading ? 'Generating…' : 'Quick create with AI'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {questions.map((q, qIdx) => (
              <div key={qIdx} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Input placeholder={`Question ${qIdx + 1}`} value={q.questionText} onChange={e => updateQuestion(qIdx, { questionText: e.target.value })} />
                  <Button variant="ghost" onClick={() => removeQuestion(qIdx)}><Trash className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  {q.answers.map((a, aIdx) => (
                    <div key={aIdx} className={`border rounded p-3 space-y-2 ${a.isCorrect ? 'border-green-500/50 bg-green-500/10' : ''}`}>
                      <Input placeholder={`Answer ${aIdx + 1}`} value={a.answerText} onChange={e => updateAnswer(qIdx, aIdx, { answerText: e.target.value })} />
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant={a.isCorrect ? 'default' : 'outline'} onClick={() => markCorrect(qIdx, aIdx)}>{a.isCorrect ? 'Correct' : 'Mark correct'}</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <Button onClick={addQuestion}><Plus className="h-4 w-4 mr-2" /> Add question</Button>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button variant="hero" onClick={onSubmit} disabled={submitting}>{submitting ? 'Creating...' : 'Create Quiz'}</Button>
        </div>
      </div>
    </div>
  )
}


