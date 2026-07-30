import { asc, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '~/.server/database/connection'
import {
	challenges,
	challengeQuizOptions,
	challengeQuizQuestions,
} from '~/.server/database/schema'
import { challengeViewSchema } from '~/.server/database/types'
import type { ChallengeView } from '~/.server/database/types'

const quizRowSchema = z.object({
	challengeId: z.coerce.number(),
	questionId: z.coerce.number(),
	questionText: z.string(),
	questionOrder: z.coerce.number(),
	optionId: z.coerce.number(),
	optionText: z.string(),
	optionOrder: z.coerce.number(),
})

export async function getChallenges({
	userId,
	category,
	difficulty,
	search,
}: {
	userId: number
	category?: string | null
	difficulty?: string | null
	search?: string | null
}): Promise<ChallengeView[]> {
	const res = await db.execute(sql`
		SELECT 
			c.id, c.name, c.description, c.difficulty, c.category, c.points,
			c.created_at AS "createdAt",
			COUNT(uc.user_id)::int AS "solveCount",
			COUNT(uc2.user_id)::int AS completed,
			COALESCE(
				json_agg(t.name ORDER BY t.name) FILTER (WHERE t.name IS NOT NULL),
				'[]'::json
			) AS tags
		FROM challenges c
		LEFT JOIN user_challenges uc ON c.id = uc.challenge_id
		LEFT JOIN user_challenges uc2 ON c.id = uc2.challenge_id AND uc2.user_id = ${userId}
		LEFT JOIN challenge_tags ct ON c.id = ct.challenge_id
		LEFT JOIN tags t ON ct.tag_id = t.id
		WHERE 1=1
		${category ? sql`AND c.category = ${category}` : sql``}
		${difficulty ? sql`AND c.difficulty = ${difficulty}` : sql``}
		${search ? sql`AND c.name ILIKE ${'%' + search + '%'}` : sql``}
		GROUP BY c.id
		ORDER BY c.id
	`)

	const challengeRows = z
		.array(challengeViewSchema.omit({ quizQuestions: true }))
		.parse(res.rows)

	if (challengeRows.length === 0) return []

	const quizRes = await db
		.select({
			challengeId: challengeQuizQuestions.challengeId,
			questionId: challengeQuizQuestions.id,
			questionText: challengeQuizQuestions.questionText,
			questionOrder: challengeQuizQuestions.orderIndex,
			optionId: challengeQuizOptions.id,
			optionText: challengeQuizOptions.optionText,
			optionOrder: challengeQuizOptions.orderIndex,
		})
		.from(challengeQuizQuestions)
		.innerJoin(
			challengeQuizOptions,
			eq(challengeQuizOptions.questionId, challengeQuizQuestions.id),
		)
		.where(
			inArray(
				challengeQuizQuestions.challengeId,
				challengeRows.map((challenge) => challenge.id),
			),
		)
		.orderBy(
			asc(challengeQuizQuestions.challengeId),
			asc(challengeQuizQuestions.orderIndex),
			asc(challengeQuizOptions.orderIndex),
		)

	const quizRows = z.array(quizRowSchema).parse(quizRes)
	const quizzes = new Map<
		number,
		Map<
			number,
			{
				id: number
				questionText: string
				orderIndex: number
				options: Array<{
					id: number
					optionText: string
					orderIndex: number
				}>
			}
		>
	>()

	for (const row of quizRows) {
		const questions = quizzes.get(row.challengeId) ?? new Map()
		const question = questions.get(row.questionId) ?? {
			id: row.questionId,
			questionText: row.questionText,
			orderIndex: row.questionOrder,
			options: [],
		}
		question.options.push({
			id: row.optionId,
			optionText: row.optionText,
			orderIndex: row.optionOrder,
		})
		questions.set(row.questionId, question)
		quizzes.set(row.challengeId, questions)
	}

	return challengeRows.map((challenge) => ({
		...challenge,
		quizQuestions: Array.from(quizzes.get(challenge.id)?.values() ?? []),
	}))
}

export async function submitChallengeQuiz({
	challengeId,
	answers,
}: {
	challengeId: number
	answers: Record<string, number>
}): Promise<{ score: number; total: number; flag?: string }> {
	const result = await db.execute(sql`
		SELECT
			c.flag,
			q.id AS "questionId",
			o.id AS "correctOptionId"
		FROM challenges c
		INNER JOIN challenge_quiz_questions q ON q.challenge_id = c.id
		INNER JOIN challenge_quiz_options o
			ON o.question_id = q.id AND o.is_correct = true
		WHERE c.id = ${challengeId}
		ORDER BY q.order_index
	`)

	const rows = z
		.array(
			z.object({
				flag: z.string(),
				questionId: z.coerce.number(),
				correctOptionId: z.coerce.number(),
			}),
		)
		.parse(result.rows)

	const score = rows.reduce(
		(total, row) =>
			total +
			(answers[String(row.questionId)] === row.correctOptionId ? 1 : 0),
		0,
	)
	const total = rows.length

	return {
		score,
		total,
		...(total === 10 && score === total ? { flag: rows[0].flag } : {}),
	}
}

export async function submitFlag({
	challengeId,
	userId,
	flag,
}: {
	challengeId: number
	userId: number
	flag: string
}): Promise<{ correct: boolean; points?: number }> {
	const challenge = await db
		.select()
		.from(challenges)
		.where(eq(challenges.id, challengeId))
		.limit(1)
		.then((r) => r.at(0) ?? null)

	if (!challenge) {
		return { correct: false }
	}

	if (flag.trim().toLowerCase() !== challenge.flag.trim().toLowerCase()) {
		return { correct: false }
	}

	const existingRes = await db.execute(
		sql`SELECT 1 FROM user_challenges WHERE user_id = ${userId} AND challenge_id = ${challengeId}`,
	)
	if (existingRes.rows.length > 0) {
		return { correct: true, points: 0 }
	}

	await db.execute(
		sql`INSERT INTO user_challenges (user_id, challenge_id) VALUES (${userId}, ${challengeId})`,
	)

	await db.execute(
		sql`UPDATE users SET achievement_points = achievement_points + ${challenge.points} WHERE id = ${userId}`,
	)

	return { correct: true, points: challenge.points }
}
