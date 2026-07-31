import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '~/.server/database/connection'
import { challenges } from '~/.server/database/schema'
import {
	challengeQuizQuestionViewSchema,
	challengeViewSchema,
} from '~/.server/database/types'
import { awardBadgesForUser } from './achievements'
import type { ChallengeView } from '~/.server/database/types'
import type { ChallengeQuizQuestionView } from '~/.server/database/types'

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

	return z.array(challengeViewSchema).parse(res.rows)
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

	await awardBadgesForUser(userId)

	return { correct: true, points: challenge.points }
}

export async function getChallengeQuizQuestions(): Promise<
	Record<number, ChallengeQuizQuestionView[]>
> {
	const result = await db.execute(sql`
		SELECT
			q.challenge_id AS "challengeId",
			q.id,
			q.question_text AS "questionText",
			COALESCE(
				json_agg(
					json_build_object('id', o.id, 'optionText', o.option_text)
					ORDER BY o.order_index
				) FILTER (WHERE o.id IS NOT NULL),
				'[]'::json
			) AS options
		FROM challenge_quiz_questions q
		LEFT JOIN challenge_quiz_options o ON o.question_id = q.id
		GROUP BY q.id
		ORDER BY q.challenge_id, q.order_index
	`)

	const grouped: Record<number, ChallengeQuizQuestionView[]> = {}
	for (const row of result.rows) {
		const parsed = z
			.object({
				challengeId: z.coerce.number(),
				id: z.coerce.number(),
				questionText: z.string(),
				options: z.array(
					z.object({
						id: z.coerce.number(),
						optionText: z.string(),
					}),
				),
			})
			.parse(row)
		const question = challengeQuizQuestionViewSchema.parse(parsed)
		;(grouped[parsed.challengeId] ??= []).push(question)
	}
	return grouped
}

export async function submitChallengeQuiz({
	challengeId,
	userId,
	answers,
}: {
	challengeId: number
	userId: number
	answers: Record<number, number>
}): Promise<
	| { correct: false; score: number; total: number }
	| {
			correct: true
			score: number
			total: number
			points: number
			flag: string
	  }
> {
	const result = await db.execute(sql`
		SELECT q.id AS "questionId", o.id AS "correctOptionId"
		FROM challenge_quiz_questions q
		JOIN challenge_quiz_options o ON o.question_id = q.id AND o.is_correct = true
		WHERE q.challenge_id = ${challengeId}
		ORDER BY q.order_index
	`)
	const correctAnswers = z
		.array(
			z.object({
				questionId: z.coerce.number(),
				correctOptionId: z.coerce.number(),
			}),
		)
		.parse(result.rows)

	if (correctAnswers.length !== 10) {
		return { correct: false, score: 0, total: correctAnswers.length }
	}

	const score = correctAnswers.filter(
		({ questionId, correctOptionId }) =>
			answers[questionId] === correctOptionId,
	).length
	if (score !== correctAnswers.length) {
		return { correct: false, score, total: correctAnswers.length }
	}

	const challenge = await db
		.select()
		.from(challenges)
		.where(eq(challenges.id, challengeId))
		.limit(1)
		.then((rows) => rows.at(0))
	if (!challenge) {
		return { correct: false, score: 0, total: correctAnswers.length }
	}

	const inserted = await db.execute(sql`
		INSERT INTO user_challenges (user_id, challenge_id)
		VALUES (${userId}, ${challengeId})
		ON CONFLICT DO NOTHING
		RETURNING challenge_id
	`)
	const points = inserted.rows.length > 0 ? challenge.points : 0
	if (points > 0) {
		await db.execute(sql`
			UPDATE users
			SET achievement_points = achievement_points + ${points}
			WHERE id = ${userId}
		`)
		await awardBadgesForUser(userId)
	}

	return {
		correct: true,
		score,
		total: correctAnswers.length,
		points,
		flag: challenge.flag,
	}
}
