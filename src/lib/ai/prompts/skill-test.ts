import 'server-only';

import { z } from 'zod';
import { runClaude } from '@/lib/ai/client';

export const skillTestQuestionsSchema = z.object({
  questions: z
    .array(
      z.discriminatedUnion('type', [
        z.object({
          type: z.literal('mcq'),
          prompt: z.string(),
          options: z.array(z.string()).length(4),
          correct_index: z.number().int().min(0).max(3),
          explanation: z.string().optional(),
        }),
        z.object({
          type: z.literal('short'),
          prompt: z.string(),
          rubric: z.string(),
        }),
      ]),
    )
    .min(10)
    .max(10),
});

export type SkillTestQuestions = z.infer<typeof skillTestQuestionsSchema>;

export const skillGradeSchema = z.object({
  score: z.number().int().min(0).max(100),
  per_question: z.array(
    z.object({
      index: z.number().int(),
      correct: z.boolean(),
      reasoning: z.string().optional(),
    }),
  ),
  passed: z.boolean(),
});

export type SkillGradeResult = z.infer<typeof skillGradeSchema>;

const FALLBACK_QUESTIONS: SkillTestQuestions = {
  questions: Array.from({ length: 10 }, (_, i) => ({
    type: 'mcq' as const,
    prompt: `Placeholder question ${i + 1}`,
    options: ['A', 'B', 'C', 'D'],
    correct_index: 0,
  })),
};

const FALLBACK_GRADE: SkillGradeResult = {
  score: 0,
  per_question: [],
  passed: false,
};

const SYSTEM_GEN = `You generate technical skill assessments. Mix conceptual and practical questions. Make MCQ distractors plausible — no obvious giveaways. Practical short-answer questions should test real-world judgment, not trivia.`;

export async function generateSkillTest(skill: string): Promise<{
  result: SkillTestQuestions;
  fallback: boolean;
}> {
  const prompt = `Generate a 10-question assessment for the skill: "${skill}".
8 questions must be MCQ (multiple choice with 4 options each).
2 questions must be short-answer practical questions with a clear rubric.

Return JSON:
{
  "questions": [
    {"type":"mcq","prompt":"...","options":["A","B","C","D"],"correct_index":0,"explanation":"..."},
    ...
    {"type":"short","prompt":"...","rubric":"how an expert grades this"}
  ]
}

Hard requirement: exactly 10 questions, with 8 MCQ + 2 short.`;

  const { data, fallback } = await runClaude({
    model: 'quality',
    system: SYSTEM_GEN,
    prompt,
    schema: skillTestQuestionsSchema,
    fallback: FALLBACK_QUESTIONS,
    maxTokens: 3000,
    timeoutMs: 40_000,
  });
  return { result: data, fallback };
}

const SYSTEM_GRADE = `You grade skill assessments against a rubric. Be strict but fair.`;

export async function gradeSkillTest(args: {
  skill: string;
  questions: SkillTestQuestions['questions'];
  answers: Array<{ index: number; mcq_choice?: number; short_text?: string }>;
}): Promise<{ result: SkillGradeResult; fallback: boolean }> {
  // MCQ can be graded deterministically; only short-answer needs Claude.
  const detResults: SkillGradeResult['per_question'] = [];
  const shortQs: Array<{ index: number; prompt: string; rubric: string; answer: string }> = [];

  args.questions.forEach((q, idx) => {
    const a = args.answers.find((x) => x.index === idx);
    if (q.type === 'mcq') {
      const ok = a?.mcq_choice === q.correct_index;
      detResults.push({ index: idx, correct: ok });
    } else {
      shortQs.push({ index: idx, prompt: q.prompt, rubric: q.rubric, answer: a?.short_text ?? '' });
    }
  });

  if (shortQs.length === 0) {
    const correctCount = detResults.filter((r) => r.correct).length;
    const score = Math.round((correctCount / args.questions.length) * 100);
    return {
      result: { score, per_question: detResults, passed: score >= 70 },
      fallback: false,
    };
  }

  const block = shortQs
    .map((s) => `Q${s.index} prompt: ${s.prompt}\nRubric: ${s.rubric}\nAnswer: ${s.answer || '(empty)'}`)
    .join('\n\n');

  const prompt = `Grade these short-answer questions for skill "${args.skill}". For each, decide if the answer satisfies the rubric.

${block}

Return JSON:
{
  "per_question": [{"index": <int>, "correct": <bool>, "reasoning": "<short>"}]
}
Only include the short-answer questions in per_question.`;

  const partialSchema = z.object({
    per_question: z.array(
      z.object({
        index: z.number().int(),
        correct: z.boolean(),
        reasoning: z.string().optional(),
      }),
    ),
  });

  const { data, fallback } = await runClaude({
    model: 'quality',
    system: SYSTEM_GRADE,
    prompt,
    schema: partialSchema,
    fallback: { per_question: shortQs.map((s) => ({ index: s.index, correct: false })) },
    maxTokens: 800,
    timeoutMs: 25_000,
  });

  const combined = [...detResults, ...data.per_question];
  combined.sort((a, b) => a.index - b.index);
  const correctCount = combined.filter((r) => r.correct).length;
  const score = Math.round((correctCount / args.questions.length) * 100);

  return {
    result: { score, per_question: combined, passed: score >= 70 },
    fallback,
  };
}
