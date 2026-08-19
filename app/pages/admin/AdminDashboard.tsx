import { sql } from 'drizzle-orm'
import { BookMarked, CheckCircle2, GraduationCap, Users } from 'lucide-react'
import {
	Area,
	AreaChart,
	Bar,
	BarChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts'
import { useState } from 'react'
import { redirect, useLoaderData } from 'react-router'
import { z } from 'zod'
import { db } from '~/.server/database/connection'
import { userContext } from '~/context'
import { NoUserContextError } from '~/error'
import { can } from '~/auth/permissions'
import type { Route } from './+types/AdminDashboard'

export const handle = {
	section: {
		title: 'Admin Panel',
		subtitle: 'Platform overview and management.',
	},
}

const adminMetricsSchema = z.object({
	totalUsers: z.coerce.number(),
	totalCourses: z.coerce.number(),
	totalEnrollments: z.coerce.number(),
})

const dailyJoinsSchema = z.array(
	z.object({ day: z.string(), count: z.coerce.number() }),
)

const topCoursesSchema = z.array(
	z.object({
		title: z.string(),
		averageRating: z.coerce.number(),
		reviewCount: z.coerce.number(),
	}),
)

const billingSchema = z.array(
	z.object({
		day: z.string(),
		revenue: z.coerce.number(),
		orders: z.coerce.number(),
	}),
)

function compactNumber(value: number) {
	return new Intl.NumberFormat('en', {
		notation: 'compact',
		maximumFractionDigits: 1,
	}).format(value)
}

const RANGES = [
	{ label: '7d', days: 7 },
	{ label: '30d', days: 30 },
	{ label: '90d', days: 90 },
	{ label: 'All', days: Infinity },
] as const

function UsersJoinChart({
	data,
	range,
	onRangeChange,
}: {
	data: { day: string; count: number }[]
	range: number
	onRangeChange: (days: number) => void
}) {
	const filtered = range === Infinity ? data : data.slice(-range)

	return (
		<div className="rounded-lg border border-hairline bg-surface p-4">
			<div className="mb-3 flex items-center justify-between">
				<p className="text-xs font-medium text-body-muted">
					Users joined per day
				</p>
				<div className="flex gap-1">
					{RANGES.map((r) => (
						<button
							key={r.label}
							type="button"
							onClick={() => onRangeChange(r.days)}
							className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
								range === r.days
									? 'bg-deep-green/10 text-deep-green'
									: 'text-muted hover:text-ink'
							}`}
						>
							{r.label}
						</button>
					))}
				</div>
			</div>
			<ResponsiveContainer width="100%" height={180}>
				<AreaChart
					data={filtered}
					margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
				>
					<CartesianGrid
						strokeDasharray="3 3"
						className="stroke-hairline"
						vertical={false}
					/>
					<XAxis
						dataKey="day"
						tick={{ fontSize: 10, className: 'fill-muted' }}
						tickLine={false}
						axisLine={false}
						tickFormatter={(d: string) =>
							new Date(d).toLocaleDateString('en', {
								month: 'short',
								day: 'numeric',
							})
						}
						interval="preserveStartEnd"
					/>
					<YAxis
						allowDecimals={false}
						tick={{ fontSize: 10, className: 'fill-muted' }}
						tickLine={false}
						axisLine={false}
					/>
					<Tooltip
						contentStyle={{
							borderRadius: 6,
							fontSize: 12,
							border: '1px solid var(--hairline)',
							background: 'var(--surface)',
							boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
						}}
						labelFormatter={(label) =>
							typeof label === 'string'
								? new Date(label).toLocaleDateString('en', {
										weekday: 'short',
										month: 'short',
										day: 'numeric',
										year: 'numeric',
									})
								: label
						}
					/>
					<Area
						type="monotone"
						dataKey="count"
						stroke="var(--deep-green)"
						fill="var(--deep-green)"
						fillOpacity={0.1}
						strokeWidth={2}
						dot={false}
						activeDot={{
							r: 4,
							className:
								'fill-deep-green stroke-surface stroke-2',
						}}
					/>
				</AreaChart>
			</ResponsiveContainer>
		</div>
	)
}

function TopCoursesChart({
	data,
}: {
	data: { title: string; averageRating: number; reviewCount: number }[]
}) {
	if (data.length === 0) {
		return (
			<div className="rounded-lg border border-hairline bg-surface p-4">
				<p className="text-xs text-muted">No reviews yet</p>
			</div>
		)
	}

	return (
		<div className="rounded-lg border border-hairline bg-surface p-4">
			<p className="mb-3 text-xs font-medium text-body-muted">
				Highest rated courses
			</p>
			<ResponsiveContainer
				width="100%"
				height={Math.max(120, data.length * 32)}
			>
				<BarChart
					data={data}
					layout="vertical"
					margin={{ top: 0, right: 32, left: 0, bottom: 0 }}
				>
					<CartesianGrid
						strokeDasharray="3 3"
						className="stroke-hairline"
						horizontal={false}
					/>
					<XAxis
						type="number"
						domain={[0, 5]}
						tick={{ fontSize: 10, className: 'fill-muted' }}
						tickLine={false}
						axisLine={false}
					/>
					<YAxis
						type="category"
						dataKey="title"
						tick={{ fontSize: 10, className: 'fill-muted' }}
						tickLine={false}
						axisLine={false}
						width={140}
						tickFormatter={(t: string) =>
							t.length > 22 ? t.slice(0, 20) + '…' : t
						}
					/>
					<Tooltip
						contentStyle={{
							borderRadius: 6,
							fontSize: 12,
							border: '1px solid var(--hairline)',
							background: 'var(--surface)',
							boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
						}}
						formatter={(value, _name, entry) => {
							const p = entry?.payload as { reviewCount?: number }
							const n = p?.reviewCount ?? 0
							return [
								`${value} / 5 (${n} review${n === 1 ? '' : 's'})`,
								'Rating',
							]
						}}
					/>
					<Bar
						dataKey="averageRating"
						fill="var(--deep-green)"
						radius={[0, 3, 3, 0]}
						barSize={16}
					/>
				</BarChart>
			</ResponsiveContainer>
		</div>
	)
}

function formatVND(amount: number) {
	if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`
	if (amount >= 1_000) return `${(amount / 1_000).toFixed(0)}K`
	return String(amount)
}

function BillingChart({
	data,
	range,
	onRangeChange,
}: {
	data: { day: string; revenue: number; orders: number }[]
	range: number
	onRangeChange: (days: number) => void
}) {
	const filtered = range === Infinity ? data : data.slice(-range)
	const totalRevenue = filtered.reduce((s, d) => s + d.revenue, 0)
	const totalOrders = filtered.reduce((s, d) => s + d.orders, 0)

	return (
		<div className="rounded-lg border border-hairline bg-surface p-4">
			<div className="mb-3 flex items-center justify-between">
				<div>
					<p className="text-xs font-medium text-body-muted">
						Revenue
					</p>
					<p className="text-lg font-bold text-ink">
						{formatVND(totalRevenue)} VND
					</p>
					<p className="text-[11px] text-muted">
						{totalOrders} order{totalOrders === 1 ? '' : 's'}
					</p>
				</div>
				<div className="flex gap-1">
					{RANGES.map((r) => (
						<button
							key={r.label}
							type="button"
							onClick={() => onRangeChange(r.days)}
							className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
								range === r.days
									? 'bg-purple/10 text-purple'
									: 'text-muted hover:text-ink'
							}`}
						>
							{r.label}
						</button>
					))}
				</div>
			</div>
			<ResponsiveContainer width="100%" height={180}>
				<AreaChart
					data={filtered}
					margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
				>
					<CartesianGrid
						strokeDasharray="3 3"
						className="stroke-hairline"
						vertical={false}
					/>
					<XAxis
						dataKey="day"
						tick={{ fontSize: 10, className: 'fill-muted' }}
						tickLine={false}
						axisLine={false}
						tickFormatter={(d: string) =>
							new Date(d).toLocaleDateString('en', {
								month: 'short',
								day: 'numeric',
							})
						}
						interval="preserveStartEnd"
					/>
					<YAxis
						tick={{ fontSize: 10, className: 'fill-muted' }}
						tickLine={false}
						axisLine={false}
						tickFormatter={(v: number) => formatVND(v)}
					/>
					<Tooltip
						contentStyle={{
							borderRadius: 6,
							fontSize: 12,
							border: '1px solid var(--hairline)',
							background: 'var(--surface)',
							boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
						}}
						labelFormatter={(label) =>
							typeof label === 'string'
								? new Date(label).toLocaleDateString('en', {
										weekday: 'short',
										month: 'short',
										day: 'numeric',
										year: 'numeric',
									})
								: label
						}
					/>
					<Area
						type="monotone"
						dataKey="revenue"
						stroke="var(--purple)"
						fill="var(--purple)"
						fillOpacity={0.1}
						strokeWidth={2}
						dot={false}
						activeDot={{
							r: 4,
							className: 'fill-purple stroke-surface stroke-2',
						}}
					/>
				</AreaChart>
			</ResponsiveContainer>
		</div>
	)
}

function MetricRow({
	label,
	value,
	icon: Icon,
	tone,
	meta,
}: {
	label: string
	value: string
	icon: typeof Users
	tone: string
	meta: string
}) {
	return (
		<div className="flex items-center gap-3 py-2">
			<div
				className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone}`}
			>
				<Icon className="h-3.5 w-3.5" />
			</div>
			<div className="min-w-0 flex-1">
				<p className="text-xs text-body-muted">{label}</p>
				<p className="text-sm font-semibold text-ink">{value}</p>
			</div>
			<p className="shrink-0 text-[11px] text-muted">{meta}</p>
		</div>
	)
}

export async function loader({ request, context }: Route.LoaderArgs) {
	const user = context.get(userContext)
	if (user === null) {
		throw new NoUserContextError('User context resolved to null.')
	}

	if (!can(user, 'admin')) {
		throw redirect('/')
	}

	const url = new URL(request.url)
	const created = url.searchParams.get('created')

	const [metricsResult, joinsResult, topCoursesResult, billingResult] =
		await Promise.all([
			db.execute(sql`
			SELECT
				(SELECT COUNT(*) FROM users)::int AS "totalUsers",
				(SELECT COUNT(*) FROM courses)::int AS "totalCourses",
				(SELECT COUNT(*) FROM users_to_courses)::int AS "totalEnrollments"
		`),
			db.execute(sql`
			SELECT created_at::date AS day, COUNT(*)::int AS count
			FROM users
			GROUP BY day
			ORDER BY day
		`),
			db.execute(sql`
			SELECT
				c.title,
				COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS "averageRating",
				COUNT(r.id)::int AS "reviewCount"
			FROM courses c
			LEFT JOIN reviews r ON r.course_id = c.id
			GROUP BY c.id, c.title
			ORDER BY "averageRating" DESC, "reviewCount" DESC
			LIMIT 10
		`),
			db.execute(sql`
			SELECT created_at::date AS day,
				COALESCE(SUM(amount)::int, 0) AS revenue,
				COUNT(*)::int AS orders
			FROM orders
			WHERE status = 'PAID'
			GROUP BY day
			ORDER BY day
		`),
		])

	const raw = dailyJoinsSchema.parse(joinsResult.rows)
	const joinMap = new Map(raw.map((r) => [r.day, r.count]))
	const firstJoin = raw.length > 0 ? new Date(raw[0].day) : new Date()
	const today = new Date()
	const dailyJoins: { day: string; count: number }[] = []
	for (
		const d = new Date(firstJoin);
		d <= today;
		d.setDate(d.getDate() + 1)
	) {
		const key = d.toISOString().slice(0, 10)
		dailyJoins.push({ day: key, count: joinMap.get(key) ?? 0 })
	}

	const billingRaw = billingSchema.parse(billingResult.rows)
	const billingMap = new Map(billingRaw.map((r) => [r.day, r]))
	const firstBill =
		billingRaw.length > 0 ? new Date(billingRaw[0].day) : new Date()
	const dailyBilling: { day: string; revenue: number; orders: number }[] = []
	for (
		const d = new Date(firstBill);
		d <= today;
		d.setDate(d.getDate() + 1)
	) {
		const key = d.toISOString().slice(0, 10)
		const row = billingMap.get(key)
		dailyBilling.push({
			day: key,
			revenue: row?.revenue ?? 0,
			orders: row?.orders ?? 0,
		})
	}

	return {
		metrics: adminMetricsSchema.parse(metricsResult.rows[0]),
		dailyJoins,
		topCourses: topCoursesSchema.parse(topCoursesResult.rows),
		dailyBilling,
		created: created === 'user',
	}
}

export default function AdminDashboard() {
	const { metrics, dailyJoins, dailyBilling, topCourses, created } =
		useLoaderData<typeof loader>()
	const [range, setRange] = useState(30)
	const [billingRange, setBillingRange] = useState(30)

	return (
		<div className="space-y-4">
			{created ? (
				<div className="flex items-center gap-2 rounded-lg border border-deep-green/30 bg-deep-green/10 px-3 py-2 text-xs text-deep-green">
					<CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
					<span>User created successfully.</span>
				</div>
			) : null}

			<section className="divide-y divide-hairline rounded-lg border border-hairline bg-surface px-4">
				<MetricRow
					label="Learners"
					value={compactNumber(metrics.totalUsers)}
					icon={Users}
					tone="bg-purple/10 text-purple"
					meta={`${metrics.totalEnrollments} enrollments`}
				/>
				<MetricRow
					label="Courses"
					value={String(metrics.totalCourses)}
					icon={BookMarked}
					tone="bg-deep-green/10 text-deep-green"
					meta="Total courses in platform"
				/>
				<MetricRow
					label="Tracked Lessons"
					value={compactNumber(metrics.totalEnrollments)}
					icon={GraduationCap}
					tone="bg-coral/10 text-coral"
					meta="Across all enrollments"
				/>
			</section>

			<UsersJoinChart
				data={dailyJoins}
				range={range}
				onRangeChange={setRange}
			/>
			<BillingChart
				data={dailyBilling}
				range={billingRange}
				onRangeChange={setBillingRange}
			/>
			<TopCoursesChart data={topCourses} />
		</div>
	)
}
