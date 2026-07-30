import { sql } from 'drizzle-orm'
import { BookOpen, Star, Users } from 'lucide-react'
import { Link, redirect, useLoaderData } from 'react-router'
import { z } from 'zod'
import { db } from '~/.server/database/connection'
import { userContext } from '~/context'
import { NoUserContextError } from '~/error'
import { can } from '~/auth/permissions'
import type { Route } from './+types/AdminCourses'

export const handle = {
	section: {
		title: 'Courses',
		subtitle: 'View all courses and their stats.',
	},
}

const courseRowSchema = z.object({
	id: z.coerce.number(),
	title: z.string(),
	instructor: z.string(),
	category: z.string(),
	averageRating: z.coerce.number().nullable(),
	reviewCount: z.coerce.number(),
	enrollmentCount: z.coerce.number(),
	lessonCount: z.coerce.number(),
	length: z.coerce.number(),
})

function renderStars(rating: number) {
	const full = Math.floor(rating)
	const hasHalf = rating - full >= 0.3
	const empty = 5 - full - (hasHalf ? 1 : 0)
	return (
		<span className="inline-flex items-center gap-0.5">
			{Array.from({ length: full }, (_, i) => (
				<Star
					key={`full-${i}`}
					className="h-3 w-3 fill-star text-star"
				/>
			))}
			{hasHalf && (
				<span className="relative h-3 w-3">
					<Star className="absolute h-3 w-3 text-star" />
					<Star
						className="absolute h-3 w-3 fill-star text-star"
						style={{ clipPath: 'inset(0 50% 0 0)' }}
					/>
				</span>
			)}
			{Array.from({ length: empty }, (_, i) => (
				<Star key={`empty-${i}`} className="h-3 w-3 text-muted" />
			))}
		</span>
	)
}

export async function loader({ context }: Route.LoaderArgs) {
	const user = context.get(userContext)
	if (user === null) {
		throw new NoUserContextError('User context resolved to null.')
	}
	if (!can(user, 'admin')) {
		throw redirect('/')
	}

	const result = await db.execute(sql`
		SELECT
			c.id,
			c.title,
			c.instructor,
			COALESCE(cat.name, 'Uncategorized') AS category,
			ROUND(AVG(r.rating)::numeric, 1) AS "averageRating",
			COUNT(DISTINCT r.id)::int AS "reviewCount",
			COUNT(DISTINCT utc.user_id)::int AS "enrollmentCount",
			COUNT(DISTINCT l.id)::int AS "lessonCount",
			c.length
		FROM courses c
		LEFT JOIN categories cat ON cat.id = c.category_id
		LEFT JOIN reviews r ON r.course_id = c.id
		LEFT JOIN users_to_courses utc ON utc.course_id = c.id
		LEFT JOIN modules m ON m.course_id = c.id
		LEFT JOIN lessons l ON l.module_id = m.id
		GROUP BY c.id, cat.name
		ORDER BY c.title
	`)

	const courses = z.array(courseRowSchema).parse(result.rows)

	return { courses }
}

function formatLength(minutes: number) {
	const hrs = Math.floor(minutes / 60)
	const mins = minutes % 60
	if (hrs === 0) return `${mins}m`
	return `${hrs}h ${mins}m`
}

export default function AdminCourses() {
	const { courses } = useLoaderData<typeof loader>()

	return (
		<div className="space-y-4 overflow-x-auto">
			<p className="text-xs text-muted">
				{courses.length} course{courses.length !== 1 ? 's' : ''} total
			</p>

			<div className="overflow-x-auto rounded-lg border border-hairline">
				<table className="w-full text-left text-xs">
					<thead className="bg-soft-stone/50 text-[10px] uppercase tracking-widest text-muted">
						<tr>
							<th className="px-3 py-2">Course</th>
							<th className="px-3 py-2">Instructor</th>
							<th className="px-3 py-2">Category</th>
							<th className="px-3 py-2">Rating</th>
							<th className="px-3 py-2">Reviews</th>
							<th className="px-3 py-2">Enrollments</th>
							<th className="px-3 py-2">Lessons</th>
							<th className="px-3 py-2">Length</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-hairline">
						{courses.length > 0 ? (
							courses.map((c) => (
								<tr key={c.id}>
									<td className="px-3 py-2 font-medium text-ink max-w-48 truncate">
										<Link
											to={`/course-builder`}
											className="hover:text-deep-green"
										>
											{c.title}
										</Link>
									</td>
									<td className="px-3 py-2 text-ink">
										{c.instructor}
									</td>
									<td className="px-3 py-2 text-muted">
										<span className="inline-block rounded bg-soft-stone px-1.5 py-0.5 text-[10px] font-medium">
											{c.category}
										</span>
									</td>
									<td className="px-3 py-2">
										{c.averageRating ? (
											<div className="flex items-center gap-1.5">
												{renderStars(c.averageRating)}
												<span className="text-ink">
													{c.averageRating.toFixed(1)}
												</span>
											</div>
										) : (
											<span className="text-muted">
												—
											</span>
										)}
									</td>
									<td className="px-3 py-2 text-ink">
										{c.reviewCount}
									</td>
									<td className="px-3 py-2">
										<span className="inline-flex items-center gap-1 text-ink">
											<Users className="h-3 w-3 text-muted" />
											{c.enrollmentCount}
										</span>
									</td>
									<td className="px-3 py-2">
										<span className="inline-flex items-center gap-1 text-ink">
											<BookOpen className="h-3 w-3 text-muted" />
											{c.lessonCount}
										</span>
									</td>
									<td className="px-3 py-2 text-muted">
										{formatLength(c.length)}
									</td>
								</tr>
							))
						) : (
							<tr>
								<td
									colSpan={8}
									className="px-3 py-6 text-center text-muted"
								>
									No courses found.
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>
		</div>
	)
}
