import { sql } from 'drizzle-orm'
import { CheckCircle2, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
	data,
	Form,
	Link,
	redirect,
	useFetcher,
	useLoaderData,
} from 'react-router'
import { z } from 'zod'
import { db } from '~/.server/database/connection'
import { userContext } from '~/context'
import { NoUserContextError } from '~/error'
import { can } from '~/auth/permissions'
import type { Route } from './+types/AdminPaths'

export const handle = {
	section: {
		title: 'Learning Paths',
		subtitle: 'Curate course collections for learners.',
	},
}

const pathRowSchema = z.object({
	id: z.coerce.number(),
	title: z.string(),
	description: z.string().nullable(),
	thumbnail: z.string().nullable(),
	coursesCount: z.coerce.number(),
	totalDuration: z.coerce.number(),
})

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
			p.id,
			p.title,
			p.description,
			p.thumbnail,
			COUNT(pc.id)::int AS "coursesCount",
			COALESCE(SUM(c.length), 0)::int AS "totalDuration"
		FROM learning_paths p
		LEFT JOIN path_courses pc ON pc.path_id = p.id
		LEFT JOIN courses c ON c.id = pc.course_id
		GROUP BY p.id
		ORDER BY p.title
	`)

	return { paths: z.array(pathRowSchema).parse(result.rows) }
}

export async function action({ request, context }: Route.ActionArgs) {
	const user = context.get(userContext)
	if (user === null) {
		throw new NoUserContextError('User context resolved to null.')
	}
	if (!can(user, 'admin')) {
		throw redirect('/')
	}

	const form = await request.formData()
	const intent = form.get('intent')

	if (intent === 'create') {
		const title = (form.get('title') as string)?.trim()
		if (!title) {
			return data({ error: 'Title is required.' }, { status: 400 })
		}
		const description = (form.get('description') as string)?.trim() || null
		const thumbnail = (form.get('thumbnail') as string)?.trim() || null
		await db.execute(
			sql`INSERT INTO learning_paths (title, description, thumbnail) VALUES (${title}, ${description}, ${thumbnail})`,
		)
		return data({ success: true, error: null })
	}

	if (intent === 'update') {
		const id = Number(form.get('id'))
		const title = (form.get('title') as string)?.trim()
		if (!title) {
			return data({ error: 'Title is required.' }, { status: 400 })
		}
		const description = (form.get('description') as string)?.trim() || null
		const thumbnail = (form.get('thumbnail') as string)?.trim() || null
		await db.execute(
			sql`UPDATE learning_paths SET title = ${title}, description = ${description}, thumbnail = ${thumbnail} WHERE id = ${id}`,
		)
		return data({ success: true, error: null })
	}

	if (intent === 'delete') {
		const id = Number(form.get('id'))
		await db.execute(sql`DELETE FROM learning_paths WHERE id = ${id}`)
		return data({ success: true, error: null })
	}

	return data({ error: 'Invalid intent.' }, { status: 400 })
}

function formatDuration(minutes: number) {
	const hrs = Math.floor(minutes / 60)
	const mins = minutes % 60
	if (hrs === 0) return `${mins}m`
	return `${hrs}h ${mins}m`
}

export default function AdminPaths() {
	const { paths } = useLoaderData<typeof loader>()

	const formFetcher = useFetcher<typeof action>()
	const formData = formFetcher.data as
		| { error: string; success?: undefined }
		| { success: true; error: null }
		| undefined
	const isSaving = formFetcher.state !== 'idle'

	const [editPath, setEditPath] = useState<{
		id: number
		title: string
		description: string | null
		thumbnail: string | null
	} | null>(null)
	const isEditMode = editPath !== null

	useEffect(() => {
		if (formData?.success) {
			setEditPath(null)
		}
	}, [formData])

	function startEdit(p: {
		id: number
		title: string
		description: string | null
		thumbnail: string | null
	}) {
		setEditPath(p)
	}

	function cancelEdit() {
		if (isSaving) return
		setEditPath(null)
	}

	return (
		<div className="space-y-4">
			<formFetcher.Form
				method="POST"
				key={editPath?.id ?? 'create'}
				className="rounded-lg border border-hairline bg-surface p-4 space-y-3"
			>
				<input
					type="hidden"
					name="intent"
					value={isEditMode ? 'update' : 'create'}
				/>
				{isEditMode && (
					<input type="hidden" name="id" value={editPath.id} />
				)}
				<div className="space-y-1">
					<label
						htmlFor="title"
						className="text-xs font-semibold text-body-muted"
					>
						Title
					</label>
					<input
						id="title"
						name="title"
						type="text"
						required
						defaultValue={editPath?.title}
						placeholder="e.g. Security Foundations"
						className="w-full rounded-lg border border-hairline bg-soft-stone py-1.5 px-3 text-xs text-ink placeholder-muted outline-none focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
					/>
				</div>
				<div className="space-y-1">
					<label
						htmlFor="description"
						className="text-xs font-semibold text-body-muted"
					>
						Description
					</label>
					<input
						id="description"
						name="description"
						type="text"
						defaultValue={editPath?.description ?? ''}
						placeholder="Optional description"
						className="w-full rounded-lg border border-hairline bg-soft-stone py-1.5 px-3 text-xs text-ink placeholder-muted outline-none focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
					/>
				</div>
				<div className="space-y-1">
					<label
						htmlFor="thumbnail"
						className="text-xs font-semibold text-body-muted"
					>
						Thumbnail URL
					</label>
					<input
						id="thumbnail"
						name="thumbnail"
						type="text"
						defaultValue={editPath?.thumbnail ?? ''}
						placeholder="Optional image URL"
						className="w-full rounded-lg border border-hairline bg-soft-stone py-1.5 px-3 text-xs text-ink placeholder-muted outline-none focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
					/>
				</div>
				<div className="flex items-center gap-2">
					<button
						type="submit"
						disabled={isSaving}
						className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-deep-green px-3 py-1.5 text-xs font-bold text-on-dark hover:brightness-110 disabled:opacity-60"
					>
						{isSaving ? (
							<Loader2 className="h-3.5 w-3.5 animate-spin" />
						) : isEditMode ? (
							<CheckCircle2 className="h-3.5 w-3.5" />
						) : (
							<Plus className="h-3.5 w-3.5" />
						)}
						{isSaving
							? 'Saving...'
							: isEditMode
								? 'Apply'
								: 'Create Path'}
					</button>
					{isEditMode && (
						<button
							type="button"
							onClick={cancelEdit}
							className="rounded-lg border border-hairline px-3 py-1.5 text-xs font-semibold text-ink hover:bg-soft-stone"
						>
							Cancel
						</button>
					)}
				</div>
				{formData?.error && (
					<p className="text-[10px] text-rose">{formData.error}</p>
				)}
			</formFetcher.Form>

			<div className="overflow-hidden rounded-lg border border-hairline">
				<table className="w-full text-left text-xs">
					<thead className="bg-soft-stone/50 text-[10px] uppercase tracking-widest text-muted">
						<tr>
							<th className="px-3 py-2">Title</th>
							<th className="px-3 py-2">Courses</th>
							<th className="px-3 py-2">Duration</th>
							<th className="px-3 py-2 text-right">Actions</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-hairline">
						{paths.map((path) => (
							<tr key={path.id}>
								<td className="px-3 py-2">
									<Link
										to={`/admin/paths/${path.id}`}
										className="font-medium text-ink hover:text-deep-green"
									>
										{path.title}
									</Link>
									{path.description ? (
										<p className="text-[10px] text-muted mt-0.5 leading-tight">
											{path.description}
										</p>
									) : null}
								</td>
								<td className="px-3 py-2 text-muted">
									{path.coursesCount}
								</td>
								<td className="px-3 py-2 text-muted">
									{formatDuration(path.totalDuration)}
								</td>
								<td className="px-3 py-2">
									<div className="flex items-center justify-end gap-1">
										<button
											type="button"
											onClick={() => startEdit(path)}
											className="rounded-lg p-1.5 text-muted hover:bg-hairline/20 hover:text-body-muted"
											title="Edit"
										>
											<Pencil className="h-3.5 w-3.5" />
										</button>
										<Form
											method="POST"
											onSubmit={(e) => {
												if (
													!window.confirm(
														`Delete path "${path.title}"?`,
													)
												) {
													e.preventDefault()
												}
											}}
										>
											<input
												type="hidden"
												name="intent"
												value="delete"
											/>
											<input
												type="hidden"
												name="id"
												value={path.id}
											/>
											<button
												type="submit"
												className="rounded-lg p-1.5 text-muted hover:bg-error/10 hover:text-error"
											>
												<Trash2 className="h-3.5 w-3.5" />
											</button>
										</Form>
									</div>
								</td>
							</tr>
						))}
						{paths.length === 0 ? (
							<tr>
								<td
									colSpan={4}
									className="px-3 py-6 text-center text-muted"
								>
									No learning paths yet.
								</td>
							</tr>
						) : null}
					</tbody>
				</table>
			</div>
		</div>
	)
}
