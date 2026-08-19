import { sql } from 'drizzle-orm'
import {
	ArrowLeft,
	BookOpen,
	CheckCircle2,
	GraduationCap,
	Mail,
	Shield,
	User,
} from 'lucide-react'
import { Link, redirect, useLoaderData } from 'react-router'
import { z } from 'zod'
import { db } from '~/.server/database/connection'
import { userContext } from '~/context'
import { NoUserContextError } from '~/error'
import { can } from '~/auth/permissions'
import type { Route } from './+types/AdminUserDetail'

export const handle = {
	section: {
		title: 'User Details',
		subtitle: 'View user information and course progress.',
	},
}

const userSchema = z.object({
	id: z.coerce.number(),
	name: z.string(),
	email: z.string(),
	role: z.string(),
})

const enrollmentSchema = z.object({
	courseId: z.coerce.number(),
	title: z.string(),
	completedLessons: z.coerce.number(),
	totalLessons: z.coerce.number(),
	completionRate: z.coerce.number(),
})

export async function loader({ params, context }: Route.LoaderArgs) {
	const user = context.get(userContext)
	if (user === null) {
		throw new NoUserContextError('User context resolved to null.')
	}
	if (!can(user, 'admin')) {
		throw redirect('/')
	}

	const userId = params.userId

	const [userResult, enrollmentsResult] = await Promise.all([
		db.execute(sql`
			SELECT id, name, email, role FROM users WHERE id = ${userId}
		`),
		db.execute(sql`
			SELECT
				c.id AS "courseId",
				c.title,
				COUNT(l.id)::int AS "totalLessons",
				COUNT(CASE WHEN utl.completed = true THEN 1 END)::int AS "completedLessons",
				CASE
					WHEN COUNT(l.id) = 0 THEN 0
					ELSE ROUND(
						COUNT(CASE WHEN utl.completed = true THEN 1 END)::numeric
						/ COUNT(l.id)::numeric
						* 100
					)
				END AS "completionRate"
			FROM courses c
			JOIN users_to_courses utc ON utc.course_id = c.id AND utc.user_id = ${userId}
			JOIN modules m ON m.course_id = c.id
			JOIN lessons l ON l.module_id = m.id
			LEFT JOIN users_to_lessons utl ON utl.lesson_id = l.id AND utl.user_id = utc.user_id
			GROUP BY c.id
			ORDER BY c.title
		`),
	])

	if (userResult.rows.length === 0) {
		throw redirect('/users')
	}

	const targetUser = userSchema.parse(userResult.rows[0])
	const enrollments = z.array(enrollmentSchema).parse(enrollmentsResult.rows)

	const enrollmentsCountResult = await db.execute(sql`
		SELECT COUNT(*)::int AS count FROM users_to_courses WHERE user_id = ${userId}
	`)
	const enrollmentsCount = (
		enrollmentsCountResult.rows[0] as { count: number }
	).count

	return { targetUser, enrollments, enrollmentsCount }
}

function formatPercent(value: number) {
	return `${Math.round(value)}%`
}

export default function AdminUserDetail() {
	const { targetUser, enrollments, enrollmentsCount } =
		useLoaderData<typeof loader>()

	return (
		<div className="space-y-6">
			<Link
				to="/users"
				className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
			>
				<ArrowLeft className="h-3.5 w-3.5" />
				Back to users
			</Link>

			<div className="rounded-lg border border-hairline bg-surface p-5">
				<div className="flex items-center gap-4">
					<div className="flex h-14 w-14 items-center justify-center rounded-full bg-deep-green/10 text-deep-green">
						<User className="h-6 w-6" />
					</div>
					<div>
						<h2 className="text-lg font-bold text-ink">
							{targetUser.name}
						</h2>
						<div className="mt-1 flex items-center gap-4 text-xs text-body-muted">
							<span className="flex items-center gap-1">
								<Mail className="h-3.5 w-3.5" />
								{targetUser.email}
							</span>
							<span className="flex items-center gap-1">
								<Shield className="h-3.5 w-3.5" />
								<span
									className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
										targetUser.role === 'staff'
											? 'bg-deep-green/10 text-deep-green'
											: 'bg-hairline text-body-muted'
									}`}
								>
									{targetUser.role}
								</span>
							</span>
						</div>
					</div>
				</div>
			</div>

			<div className="rounded-lg border border-hairline bg-surface p-5">
				<div className="mb-4 flex items-center justify-between gap-4">
					<h3 className="text-sm font-semibold text-ink">
						Course Progress
					</h3>
					<span className="flex items-center gap-1.5 text-xs text-muted">
						<BookOpen className="h-3.5 w-3.5" />
						{enrollmentsCount} course
						{enrollmentsCount !== 1 ? 's' : ''} enrolled
					</span>
				</div>

				{enrollments.length > 0 ? (
					<div className="space-y-4">
						{enrollments.map((course) => (
							<div key={course.courseId}>
								<div className="mb-1 flex items-center justify-between gap-4 text-xs">
									<p className="min-w-0 truncate font-medium text-ink">
										{course.title}
									</p>
									<span className="flex items-center gap-1.5 shrink-0">
										<CheckCircle2 className="h-3 w-3 text-deep-green" />
										<span className="font-bold text-ink">
											{formatPercent(
												course.completionRate,
											)}
										</span>
									</span>
								</div>
								<div className="h-2 overflow-hidden rounded-full bg-soft-stone">
									<div
										className="h-full rounded-full bg-deep-green transition-all"
										style={{
											width: `${Math.min(course.completionRate, 100)}%`,
										}}
									/>
								</div>
								<p className="mt-0.5 text-[10px] text-muted">
									{course.completedLessons}/
									{course.totalLessons} lessons complete
								</p>
							</div>
						))}
					</div>
				) : (
					<div className="flex flex-col items-center gap-2 py-8 text-muted">
						<GraduationCap className="h-8 w-8" />
						<p className="text-xs">
							This user is not enrolled in any courses.
						</p>
					</div>
				)}
			</div>
		</div>
	)
}
