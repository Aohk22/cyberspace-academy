import { sql } from 'drizzle-orm'
import {
	CheckCircle2,
	Loader2,
	Mail,
	Lock,
	Pencil,
	Plus,
	Search,
	ShieldCheck,
	Trash2,
	User,
	X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
	data,
	Form,
	Link,
	redirect,
	useFetcher,
	useLoaderData,
	useSearchParams,
} from 'react-router'
import { z } from 'zod'
import { db } from '~/.server/database/connection'
import { register } from '~/.server/auth/register'
import { userContext } from '~/context'
import { NoUserContextError } from '~/error'
import { can } from '~/auth/permissions'
import { USER_ROLES } from '~/.server/database/types'
import type { Route } from './+types/AdminUsers'

export const handle = {
	section: {
		title: 'Users',
		subtitle: 'Manage learner and staff accounts.',
	},
}

const userRowSchema = z.object({
	id: z.coerce.number(),
	name: z.string(),
	email: z.string(),
	role: z.string(),
	createdAt: z
		.union([z.string(), z.date()])
		.transform((v) =>
			v instanceof Date ? v : new Date(v.replace(' ', 'T') + 'Z'),
		),
})

const createUserSchema = z.object({
	name: z.string().trim().min(1, 'Name is required'),
	email: z.string().trim().email('Invalid email address'),
	password: z.string().min(8, 'Password must be at least 8 characters'),
	role: z.enum(USER_ROLES),
})

const updateUserSchema = z.object({
	id: z.coerce.number(),
	name: z.string().trim().min(1, 'Name is required'),
	email: z.string().trim().email('Invalid email address'),
	password: z.string().optional(),
	role: z.enum(USER_ROLES),
})

export async function loader({ request, context }: Route.LoaderArgs) {
	const user = context.get(userContext)
	if (user === null) {
		throw new NoUserContextError('User context resolved to null.')
	}
	if (!can(user, 'admin')) {
		throw redirect('/')
	}

	const url = new URL(request.url)
	const search = url.searchParams.get('search') || ''
	const roleFilter = url.searchParams.get('role') || ''

	let query = sql`SELECT id, name, email, role, created_at AS "createdAt" FROM users WHERE 1=1`
	if (search) {
		query = sql`${query} AND (name ILIKE ${'%' + search + '%'} OR email ILIKE ${'%' + search + '%'})`
	}
	if (roleFilter === 'learner' || roleFilter === 'staff') {
		query = sql`${query} AND role = ${roleFilter}`
	}

	query = sql`${query} ORDER BY id DESC`

	const result = await db.execute(query)
	const users = z.array(userRowSchema).parse(result.rows)

	const countResult = await db.execute(sql`
		SELECT COUNT(*)::int AS count FROM users
	`)
	const total = (countResult.rows[0] as { count: number }).count

	return { users, total, search, roleFilter }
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

	if (intent === 'delete-user') {
		const userId = Number(form.get('userId'))
		await Promise.all([
			db.execute(
				sql`DELETE FROM users_to_courses WHERE user_id = ${userId}`,
			),
			db.execute(
				sql`DELETE FROM users_to_lessons WHERE user_id = ${userId}`,
			),
			db.execute(
				sql`DELETE FROM challenge_submissions WHERE user_id = ${userId}`,
			),
			db.execute(sql`DELETE FROM user_paths WHERE user_id = ${userId}`),
			db.execute(
				sql`DELETE FROM user_challenges WHERE user_id = ${userId}`,
			),
			db.execute(sql`DELETE FROM orders WHERE user_id = ${userId}`),
			db.execute(sql`DELETE FROM user_badges WHERE user_id = ${userId}`),
			db.execute(
				sql`DELETE FROM chat_messages WHERE user_id = ${userId}`,
			),
			db.execute(sql`DELETE FROM reviews WHERE user_id = ${userId}`),
			db.execute(sql`DELETE FROM users WHERE id = ${userId}`),
		])
		return null
	}

	if (intent === 'create-user') {
		const parsed = createUserSchema.safeParse({
			name: form.get('name'),
			email: form.get('email'),
			password: form.get('password'),
			role: form.get('role'),
		})

		if (!parsed.success) {
			return data(
				{ error: parsed.error.issues[0]?.message ?? 'Invalid input.' },
				{ status: 400 },
			)
		}

		const { name, email, password, role } = parsed.data
		const rowsChanged = await register(name, email, password, role)

		if (rowsChanged === 1) {
			return data({ success: true, error: null })
		}

		return data(
			{ error: 'A user with this email already exists.' },
			{ status: 409 },
		)
	}

	if (intent === 'update-user') {
		const parsed = updateUserSchema.safeParse({
			id: form.get('userId'),
			name: form.get('name'),
			email: form.get('email'),
			password: form.get('password') || undefined,
			role: form.get('role'),
		})

		if (!parsed.success) {
			return data(
				{ error: parsed.error.issues[0]?.message ?? 'Invalid input.' },
				{ status: 400 },
			)
		}

		const { id, name, email, password, role } = parsed.data

		if (password) {
			const bcrypt = await import('bcrypt')
			const hashed = await bcrypt.hash(password, 10)
			await db.execute(
				sql`UPDATE users SET name = ${name}, email = ${email}, role = ${role}, password = ${hashed} WHERE id = ${id}`,
			)
		} else {
			await db.execute(
				sql`UPDATE users SET name = ${name}, email = ${email}, role = ${role} WHERE id = ${id}`,
			)
		}

		return data({ success: true, error: null })
	}

	return data({ error: 'Invalid intent.' }, { status: 400 })
}

export default function AdminUsers() {
	const { users, total, search, roleFilter } = useLoaderData<typeof loader>()
	const deleteFetcher = useFetcher()
	const [searchParams, setSearchParams] = useSearchParams()

	const formFetcher = useFetcher<typeof action>()
	const formData = formFetcher.data as
		| { error: string; success?: undefined }
		| { success: true; error: null }
		| undefined
	const isSaving = formFetcher.state !== 'idle'

	const isDeleting = deleteFetcher.state !== 'idle'

	const [editUser, setEditUser] = useState<{
		id: number
		name: string
		email: string
		role: string
	} | null>(null)
	const isEditMode = editUser !== null

	useEffect(() => {
		if (formData?.success) {
			setEditUser(null)
		}
	}, [formData])

	function startEdit(u: {
		id: number
		name: string
		email: string
		role: string
	}) {
		setEditUser(u)
	}

	function cancelEdit() {
		if (isSaving) return
		setEditUser(null)
	}

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between gap-4">
				<p className="text-xs text-muted">
					{total} total user{total !== 1 ? 's' : ''}
				</p>
			</div>

			<Form method="GET" className="flex items-center gap-2">
				<div className="relative flex-1">
					<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
					<input
						type="text"
						name="search"
						defaultValue={search}
						placeholder="Search by name or email..."
						className="w-full rounded-lg border border-hairline bg-soft-stone py-1.5 pl-9 pr-3 text-xs text-ink placeholder-muted outline-none focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
					/>
				</div>
				<select
					name="role"
					defaultValue={roleFilter}
					className="rounded-lg border border-hairline bg-soft-stone py-1.5 px-3 text-xs text-ink outline-none focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
				>
					<option value="">All roles</option>
					<option value="learner">Learner</option>
					<option value="staff">Staff</option>
				</select>
				<button
					type="submit"
					className="rounded-lg bg-deep-green px-3 py-1.5 text-xs font-bold text-on-dark hover:brightness-110"
				>
					Search
				</button>
				{search || roleFilter ? (
					<Link
						to="/users"
						className="flex items-center gap-1 rounded-lg border border-hairline px-3 py-1.5 text-xs text-ink hover:text-body-muted"
					>
						<X className="h-3 w-3" />
						Clear
					</Link>
				) : null}
			</Form>

			<formFetcher.Form
				method="POST"
				key={editUser?.id ?? 'create'}
				className="rounded-lg border border-hairline bg-surface p-4 space-y-3"
			>
				<input
					type="hidden"
					name="intent"
					value={isEditMode ? 'update-user' : 'create-user'}
				/>
				{isEditMode && (
					<input type="hidden" name="userId" value={editUser.id} />
				)}
				<div className="space-y-1">
					<label
						htmlFor="name"
						className="text-xs font-semibold text-body-muted"
					>
						Full Name
					</label>
					<div className="relative">
						<User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
						<input
							id="name"
							name="name"
							type="text"
							required
							defaultValue={editUser?.name}
							placeholder="Alex Johnson"
							className="w-full rounded-lg border border-hairline bg-soft-stone py-1.5 pl-9 pr-3 text-xs text-ink placeholder-muted outline-none transition-colors focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
						/>
					</div>
				</div>
				<div className="space-y-1">
					<label
						htmlFor="email"
						className="text-xs font-semibold text-body-muted"
					>
						Email Address
					</label>
					<div className="relative">
						<Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
						<input
							id="email"
							name="email"
							type="email"
							required
							defaultValue={editUser?.email}
							placeholder="name@example.com"
							className="w-full rounded-lg border border-hairline bg-soft-stone py-1.5 pl-9 pr-3 text-xs text-ink placeholder-muted outline-none transition-colors focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
						/>
					</div>
				</div>
				<div className="space-y-1">
					<label
						htmlFor="password"
						className="text-xs font-semibold text-body-muted"
					>
						{isEditMode ? 'New Password' : 'Password'}
					</label>
					<div className="relative">
						<Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
						<input
							id="password"
							name="password"
							type="password"
							{...(isEditMode
								? {}
								: { required: true, minLength: 8 })}
							placeholder={
								isEditMode
									? 'Leave blank to keep current'
									: '••••••••'
							}
							className="w-full rounded-lg border border-hairline bg-soft-stone py-1.5 pl-9 pr-3 text-xs text-ink placeholder-muted outline-none transition-colors focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
						/>
					</div>
					{!isEditMode && (
						<p className="text-[10px] text-muted">
							Must be at least 8 characters.
						</p>
					)}
				</div>
				<div className="space-y-1">
					<label
						htmlFor="role"
						className="text-xs font-semibold text-body-muted"
					>
						Role
					</label>
					<div className="relative">
						<ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted pointer-events-none" />
						<select
							id="role"
							name="role"
							required
							defaultValue={editUser?.role ?? 'learner'}
							className="w-full appearance-none rounded-lg border border-hairline bg-soft-stone py-1.5 pl-9 pr-8 text-xs text-ink outline-none transition-colors focus:border-deep-green focus:ring-2 focus:ring-deep-green/20"
						>
							<option value="learner">Learner</option>
							<option value="staff">Staff</option>
							<option value="lite">Lite</option>
							<option value="pro">Pro</option>
						</select>
					</div>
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
								: 'Create User'}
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
			</formFetcher.Form>

			<div className="overflow-hidden rounded-lg border border-hairline">
				<table className="w-full text-left text-xs">
					<thead className="bg-soft-stone/50 text-[10px] uppercase tracking-widest text-muted">
						<tr>
							<th className="px-3 py-2">Name</th>
							<th className="px-3 py-2">Email</th>
							<th className="px-3 py-2">Role</th>
							<th className="px-3 py-2">Joined</th>
							<th className="px-3 py-2 text-right">Actions</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-hairline">
						{users.map((u) => (
							<tr key={u.id}>
								<td className="px-3 py-2 font-medium text-ink">
									<Link
										to={`/users/${u.id}`}
										className="hover:text-deep-green"
									>
										{u.name}
									</Link>
								</td>
								<td className="px-3 py-2 text-ink">
									{u.email}
								</td>
								<td className="px-3 py-2">
									<span
										className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
											u.role === 'staff'
												? 'bg-deep-green/10 text-deep-green'
												: 'bg-hairline text-body-muted'
										}`}
									>
										{u.role}
									</span>
								</td>
								<td className="px-3 py-2 text-muted whitespace-nowrap">
									{u.createdAt.toLocaleDateString('en-US', {
										year: 'numeric',
										month: 'short',
										day: 'numeric',
									})}
								</td>
								<td className="px-3 py-2">
									<div className="flex items-center justify-end gap-1">
										<button
											type="button"
											onClick={() => startEdit(u)}
											className="rounded-lg p-1.5 text-muted hover:bg-soft-stone hover:text-body-muted"
											title="Edit"
										>
											<Pencil className="h-3.5 w-3.5" />
										</button>
										<deleteFetcher.Form
											method="POST"
											className="inline"
											onSubmit={(e) => {
												if (
													!window.confirm(
														`Delete user "${u.name}"? This will also remove their enrollments and progress.`,
													)
												) {
													e.preventDefault()
												}
											}}
										>
											<input
												type="hidden"
												name="intent"
												value="delete-user"
											/>
											<input
												type="hidden"
												name="userId"
												value={u.id}
											/>
											<button
												type="submit"
												disabled={isDeleting}
												className="rounded-lg p-1.5 text-muted hover:bg-error/10 hover:text-error disabled:opacity-50"
											>
												{isDeleting ? (
													<Loader2 className="h-3.5 w-3.5 animate-spin" />
												) : (
													<Trash2 className="h-3.5 w-3.5" />
												)}
											</button>
										</deleteFetcher.Form>
									</div>
								</td>
							</tr>
						))}
						{users.length === 0 ? (
							<tr>
								<td
									colSpan={5}
									className="px-3 py-6 text-center text-muted"
								>
									No users found.
								</td>
							</tr>
						) : null}
					</tbody>
				</table>
			</div>
		</div>
	)
}
