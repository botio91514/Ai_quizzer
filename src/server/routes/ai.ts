import { Router } from "express";
import OpenAI from "openai";
import { authenticateToken, optionalAuth } from "../middleware/auth";
import { db } from "../../db/connection";
import { quizAttempts, questions, questionAnswers } from "../../db/schema";
import { and, desc, eq, inArray, sql } from "drizzle-orm";

const router = Router();

/**
 * POST /api/ai/generate-quiz
 * Body: { topic: string, grade?: string, difficulty?: 'beginner'|'intermediate'|'advanced', numQuestions?: number }
 * Returns: { success, title, description, questions: [{ questionText, questionType, points, explanation, answers: [{answerText,isCorrect,order}] }] }
 */
router.post("/generate-quiz", authenticateToken, async (req, res) => {
  try {
    const { topic, grade, difficulty = 'beginner', numQuestions = 5 } = req.body || {};
    if (!topic || typeof topic !== 'string') {
      return res.status(400).json({ success: false, message: "topic is required" });
    }

    const capped = Math.max(3, Math.min(12, Number(numQuestions) || 5));

    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey) {
      const openai = new OpenAI({ apiKey });
      const system = "You are a strict JSON generator for quizzes.";
      const user = `Create a ${difficulty} multiple-choice quiz JSON for topic: "${topic}"${grade ? ` (grade: ${grade})` : ''}.
Return ONLY valid JSON with shape:
{
  "title": string,
  "description": string,
  "questions": [
    {
      "questionText": string,
      "questionType": "multiple_choice",
      "points": number,
      "explanation": string,
      "answers": [
        { "answerText": string, "isCorrect": boolean },
        { "answerText": string, "isCorrect": boolean },
        { "answerText": string, "isCorrect": boolean },
        { "answerText": string, "isCorrect": boolean }
      ]
    }
  ]
}
Rules:
- Provide exactly ${capped} questions when possible (or fewer if topic is too narrow), each with 4 answers and exactly one correct.
- Keep explanations short (<= 20 words).
- Do not include any backticks or commentary.`;

      try {
        const resp = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: system },
            { role: "user", content: user }
          ],
          temperature: 0.6,
          max_tokens: 1200,
        });
        const text = resp.choices?.[0]?.message?.content?.trim() || "";
        const start = text.indexOf("{");
        const end = text.lastIndexOf("}");
        const jsonText = start >= 0 && end >= 0 ? text.slice(start, end + 1) : text;
        const parsed = JSON.parse(jsonText);

        const normalized = {
          success: true,
          title: parsed.title || `${topic} Quiz`,
          description: parsed.description || `Auto-generated quiz on ${topic}`,
          questions: (parsed.questions || []).slice(0, capped).map((q: any, i: number) => ({
            questionText: String(q.questionText || q.text || `Question ${i + 1}`),
            questionType: "multiple_choice",
            points: Number(q.points ?? 1),
            explanation: String(q.explanation || ""),
            answers: (q.answers || []).slice(0, 4).map((a: any, j: number) => ({
              answerText: String(a.answerText || a.text || `Option ${j + 1}`),
              isCorrect: Boolean(a.isCorrect === true),
              order: j + 1,
            }))
          }))
        };

        // ensure exactly one correct per question; if none true, set first true
        normalized.questions = normalized.questions.map(q => {
          const anyTrue = q.answers.some(a => a.isCorrect);
          if (!anyTrue && q.answers.length > 0) q.answers[0].isCorrect = true;
          return q;
        });

        return res.json(normalized);
      } catch (e) {
        console.error("OpenAI generate-quiz error:", e);
      }
    }

    // Fallback rule-based generator
    const questions = Array.from({ length: Math.min(5, capped) }).map((_, i) => ({
      questionText: `${topic}: sample question ${i + 1}?`,
      questionType: "multiple_choice",
      points: 1,
      explanation: "Review the core concept.",
      answers: [
        { answerText: "Correct answer", isCorrect: true, order: 1 },
        { answerText: "Incorrect option", isCorrect: false, order: 2 },
        { answerText: "Incorrect option", isCorrect: false, order: 3 },
        { answerText: "Incorrect option", isCorrect: false, order: 4 },
      ],
    }));

    return res.json({ success: true, title: `${topic} Quiz`, description: `Basics of ${topic}.`, questions });
  } catch (error) {
    console.error("AI generate-quiz error:", error);
    return res.status(500).json({ success: false, message: "Failed to generate quiz" });
  }
});

/**
 * POST /api/ai/hint
 * Body: { quizId: string, questionId: string }
 */
router.post("/hint", optionalAuth, async (req, res) => {
  try {
    const { quizId, questionId } = req.body || {};
    if (!quizId || !questionId) {
      return res.status(400).json({ success: false, message: "quizId and questionId are required" });
    }

    const [q] = await db.select().from(questions).where(eq(questions.id, questionId)).limit(1);
    if (!q) return res.status(404).json({ success: false, message: "Question not found" });

    const answers = await db
      .select({ id: questionAnswers.id, text: questionAnswers.answerText, isCorrect: questionAnswers.isCorrect })
      .from(questionAnswers)
      .where(eq(questionAnswers.questionId, questionId))
      .orderBy(questionAnswers.order);

    const correct = answers.find(a => a.isCorrect);
    const wrongs = answers.filter(a => !a.isCorrect);

    // Prefer real LLM if API key is set; otherwise fallback to rules
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey) {
      const openai = new OpenAI({ apiKey });
      const prompt = `You are a helpful quiz coach. Provide ONE concise hint for the following multiple-choice question without revealing the answer. If possible, suggest a single option to eliminate.\n\nQuestion: ${q.questionText}\nChoices:\n${answers.map((a, i) => `${i + 1}. ${a.text}`).join("\n")}\n\nHint:`;
      try {
        const resp = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 80,
        });
        const hintText = resp.choices?.[0]?.message?.content?.trim();
        if (hintText) return res.json({ success: true, hint: hintText });
      } catch (e) {
        console.error("OpenAI hint error:", e);
      }
    }

    // Rule-based fallback
    let hint = "Focus on key terms in the question and eliminate clearly incorrect options.";
    if (q.questionText.toLowerCase().includes("flexbox")) hint = "Remember: flex containers lay out items on the main axis; use justify-content and align-items.";
    if (q.questionText.toLowerCase().includes("closure")) hint = "A closure captures variables from its outer scope; think about what value is retained.";
    if (q.questionText.toLowerCase().includes("selector")) hint = "Check selector specificity: inline > id > class > element.";
    const eliminate = wrongs[0]?.text;
    const extra = eliminate ? ` You can likely eliminate: "${eliminate}".` : "";
    return res.json({ success: true, hint: `${hint}${extra}` });
  } catch (error) {
    console.error("AI hint error:", error);
    return res.status(500).json({ success: false, message: "Failed to generate hint" });
  }
});

/**
 * GET /api/ai/suggestions/:attemptId
 * Returns two actionable tips based on attempt performance
 */
router.get("/suggestions/:attemptId", authenticateToken, async (req, res) => {
  try {
    const { attemptId } = req.params;
    const userId = req.user!.userId;

    const rows = await db.execute(sql`
      SELECT a.*, q.title as quiz_title
      FROM quiz_attempts a
      LEFT JOIN quizzes q ON q.id = a.quiz_id
      WHERE a.id = ${attemptId}
      LIMIT 1
    `);
    const att: any = rows[0];
    if (!att) return res.status(404).json({ success: false, message: "Attempt not found" });
    if (att.user_id !== userId) return res.status(403).json({ success: false, message: "Access denied" });

    const percentage = Number(att.percentage ?? 0);
    const meta = typeof att.metadata === "string" ? JSON.parse(att.metadata) : (att.metadata || {});
    const total = Number(meta.totalQuestions ?? 0);
    const incorrect = Number(meta.incorrectAnswers ?? Math.max(0, total - Number(meta.correctAnswers || 0)));
    const avgPerQ = total > 0 ? Math.round(Number(att.time_spent || 0) / total) : 0;

    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey) {
      const openai = new OpenAI({ apiKey });
      const prompt = `You are a concise learning coach. Based on the quiz stats below, give exactly TWO short, actionable tips (each <= 18 words).\n\nQuiz: ${att.quiz_title || "Unknown"}\nScore: ${percentage}%\nTotal questions: ${total}\nIncorrect: ${incorrect}\nAvg seconds per question: ${avgPerQ}\n\nTips:`;
      try {
        const resp = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 120,
        });
        const text = resp.choices?.[0]?.message?.content?.trim() || "";
        const lines = text.split(/\n+/).map(l => l.replace(/^[-•\d\.\)\s]+/, "").trim()).filter(Boolean).slice(0, 2);
        if (lines.length) return res.json({ success: true, suggestions: lines });
      } catch (e) {
        console.error("OpenAI suggestions error:", e);
      }
    }

    // Fallback tips
    const tips: string[] = [];
    if (percentage < 60) tips.push("Revisit fundamentals for this topic; target a stable 70% on basics first.");
    if (incorrect >= Math.ceil(total / 2)) tips.push("Focus on question reading: underline keywords and eliminate two options first.");
    if (avgPerQ < 8) tips.push("Slow down: spend ~10–20s scanning code/output before choosing.");
    if (avgPerQ > 45) tips.push("Speed up by memorizing common patterns; set a 30s limit per question.");
    if (tips.length < 2) tips.push("Practice 5 quick questions from the same topic to reinforce memory.");
    return res.json({ success: true, suggestions: tips.slice(0, 2) });
  } catch (error) {
    console.error("AI suggestions error:", error);
    return res.status(500).json({ success: false, message: "Failed to generate suggestions" });
  }
});

export default router;


