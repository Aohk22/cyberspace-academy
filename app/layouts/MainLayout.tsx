import { Outlet, Link, useLocation, useLoaderData } from 'react-router'
import {
	LayoutDashboard,
	Settings,
	Zap,
	SquarePen,
	MessageCircle,
	Map,
	Users,
	BookMarked,
	Book,
	BookOpen,
	Receipt,
	SquareTerminal,
	Moon,
	Sun,
	User,
} from 'lucide-react'
import { useState, lazy, Suspense, useEffect } from 'react'
import { userContext } from '~/context'
import { useTheme } from '~/theme-context'
import type { Route } from './+types/MainLayout'
import { NoUserContextError } from '~/error'
import { can } from '~/auth/permissions'

const PricingModal = lazy(() => import('~/components/PricingModal'))
const AiTutor = lazy(() => import('~/components/AiTutor'))

type NavItem = {
	label: string
	href: string
	icon: React.ComponentType<{ className?: string }>
}

const userNavItems: NavItem[] = [
	{ label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
	{ label: 'Challenges', href: '/challenges', icon: SquareTerminal },
	{ label: 'Courses', href: '/courses', icon: Book },
	{ label: 'Learning Paths', href: '/learning-path', icon: Map },
	{ label: 'Settings', href: '/settings', icon: Settings },
]

const staffNavItems: NavItem[] = [
	{ label: 'Admin Panel', href: '/admin', icon: LayoutDashboard },
	{ label: 'Courses', href: '/admin/courses', icon: BookOpen },
	{ label: 'Users', href: '/users', icon: Users },
	{ label: 'Categories', href: '/categories', icon: BookMarked },
	{ label: 'Payments', href: '/admin/payments', icon: Receipt },
	{ label: 'Paths', href: '/paths-admin', icon: Map },
]

export async function loader({ context }: Route.LoaderArgs) {
	const user = context.get(userContext)
	if (user === null)
		throw new NoUserContextError('User context resolved to null.')

	return { user }
}

export default function MainLayout() {
	const { user } = useLoaderData()
	const location = useLocation()
	const [activeLink, setActiveLink] = useState(location.pathname)
	const [isPricingOpen, setIsPricingOpen] = useState(false)
	const [aiOpen, setAiOpen] = useState(false)
	const { theme, toggleTheme } = useTheme()
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

	const canUseAI = user.role !== 'learner'

	useEffect(() => {
		setActiveLink(location.pathname)
	}, [location.pathname])

	useEffect(() => {
		function onOpenPricing() {
			setIsPricingOpen(true)
		}
		window.addEventListener('open-pricing', onOpenPricing)
		return () => window.removeEventListener('open-pricing', onOpenPricing)
	}, [])

	function NavItem({
		nav,
		locked = false,
	}: {
		nav: NavItem
		locked?: boolean
	}) {
		if (locked) {
			return (
				<button
					type="button"
					key={nav.href}
					onClick={() =>
						window.dispatchEvent(new Event('open-pricing'))
					}
					className={`
						flex items-center w-full text-left
					${sidebarCollapsed ? 'justify-center px-0 py-3' : 'pl-5 pr-4 pt-3 pb-3 gap-3'}
					text-base text-muted
						hover:bg-soft-stone hover:text-ink
						relative
						`}
					title={sidebarCollapsed ? nav.label : undefined}
				>
					<nav.icon className="" />
					{!sidebarCollapsed && nav.label}
					{!sidebarCollapsed && (
						<span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-1.5 py-0.5 rounded">
							Pro
						</span>
					)}
				</button>
			)
		}

		return (
			<Link
				key={nav.href}
				to={nav.href}
				onClick={() => setActiveLink(nav.href)}
				className={`
					flex items-center
					${sidebarCollapsed ? 'justify-center px-0 py-3' : 'pl-5 pr-4 pt-3 pb-3 gap-3'}
					text-base
					hover:text-deep-green
					hover:bg-soft-stone

					${
						activeLink === nav.href
							? `
						border-r-2 border-deep-green
						text-deep-green
					`
							: ''
					}
					`}
				title={sidebarCollapsed ? nav.label : undefined}
			>
				<nav.icon className="" />
				{!sidebarCollapsed && nav.label}
			</Link>
		)
	}

	return (
		<div
			data-theme={theme}
			className="
			flex min-h-screen
			w-full
			h-screen
			max-w-full
			overflow-hidden
		"
		>
			<aside
				className={`
				relative flex-col border-r border-hairline
				h-full
				bg-surface
				text-ink
				transition-all duration-150
				${sidebarCollapsed ? 'min-w-16 max-w-16' : 'min-w-52 max-w-52'}
			`}
			>
				<div className="p-4 bg-deep-green">
					<div className="flex items-center justify-center">
						<Link
							to="/"
							className="flex items-center justify-center"
						>
							{sidebarCollapsed ? (
								<h1 className="font-extrabold text-base tracking-wide text-on-dark">
									CS
								</h1>
							) : (
								<h1 className="font-extrabold text-xl leading-tight tracking-wide text-on-dark">
									CyberSpace
									<br />
									Academy
								</h1>
							)}
						</Link>
					</div>
				</div>

				<nav className="flex-1 flex flex-col mt-3">
					<div>
						{userNavItems.map((item) => (
							<NavItem
								nav={item}
								locked={
									item.href === '/learning-path' &&
									!can(user, 'accessLearningPaths')
								}
							/>
						))}

						{user && can(user, 'admin') && (
							<>
								<hr className="my-3 border-t border-black" />

								{staffNavItems.map((item) => (
									<NavItem nav={item} />
								))}
							</>
						)}
					</div>

					{user && can(user, 'admin') && (
						<div className="mt-auto">
							<hr className="my-3 border-t border-black" />
							<NavItem
								nav={{
									label: 'Course Builder',
									href: '/course-builder',
									icon: SquarePen,
								}}
							/>
						</div>
					)}
				</nav>

				<button
					type="button"
					onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
					className="
						absolute right-0 top-0
						w-3 cursor-col-resize
						h-full
						hover:bg-soft-stone
						flex items-center justify-center
					"
					title={
						sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
					}
				/>
			</aside>

			<main
				className="
				flex-1 flex flex-col min-w-0
				bg-canvas text-[18px]
			"
			>
				<header
					className="
					h-16 min-h-16
					border-b sticky px-6 flex items-center justify-end gap-2
					bg-surface
				"
				>
					{user.role === 'learner' && (
						<button
							type="button"
							onClick={() => setIsPricingOpen(true)}
							className="flex items-center gap-1.5 px-3 py-1.5 bg-deep-green text-on-dark rounded-lg text-xs font-bold hover:brightness-110 transition-all"
						>
							<Zap className="w-3.5 h-3.5" />
							Go Pro
						</button>
					)}

					<button
						type="button"
						onClick={toggleTheme}
						className="p-2 hover: rounded-full"
						aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
					>
						{theme === 'dark' ? (
							<Sun className="w-6 h-6 text-ink" />
						) : (
							<Moon className="w-6 h-6 text-ink" />
						)}
					</button>

					<div className="flex items-center gap-2 pl-2 border-l border-black/10">
						<User className="w-6 h-6 text-ink" />
						<div className="text-right leading-tight">
							<p className="text-sm font-semibold text-ink">
								{user.name}
							</p>
							<p className="text-[10px] uppercase tracking-wider text-muted">
								{user.role}
							</p>
						</div>
					</div>
				</header>

				<div
					className="
					p-6 md:p-10 mx-auto
					h-full w-full
					bg-canvas
					text-ink
					overflow-scroll
				"
				>
					<Outlet />
				</div>
			</main>

			{canUseAI && (
				<button
					onClick={() => setAiOpen(true)}
					className="
					flex fixed gap-2
					left-6 bottom-6
					p-2
					bg-deep-green
					text-on-dark
					border
					border-deep-green
					rounded-2xl
					z-999
				"
				>
					<MessageCircle />
					AI Tutor
				</button>
			)}

			<Suspense fallback={null}>
				<AiTutor isOpen={aiOpen} onClose={() => setAiOpen(false)} />
			</Suspense>

			<Suspense fallback={null}>
				<PricingModal
					isOpen={isPricingOpen}
					onClose={() => setIsPricingOpen(false)}
				/>
			</Suspense>
		</div>
	)
}
