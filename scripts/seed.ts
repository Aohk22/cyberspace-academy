import 'dotenv/config'
import { sql } from 'drizzle-orm'
import { db } from '../app/.server/database/connection'
import {
	users,
	categories,
	courses,
	modules,
	lessons,
	reviews,
	usersToCourses,
	learningPaths,
	pathCourses,
	challengeQuestions,
	challengeOptions,
	challenges,
	tags,
	challengeTags,
	userChallenges,
	pathChallenges,
	challengeQuizQuestions,
	challengeQuizOptions,
	orders,
} from '../app/.server/database/schema'

const CATEGORIES = [
	{ id: 1, name: 'Security' },
	{ id: 2, name: 'Cloud' },
]

const SEEDED_PASSWORD =
	'$2b$10$L0JZezH14E1wHCrJykgFJey03QU2P1ysVfpIRWIbv5gm3Iar7/EL.'

function fakeEmail(name: string, index: number) {
	const compactName = name.toLowerCase().replaceAll(' ', '')
	const dottedName = name.toLowerCase().replaceAll(' ', '.')
	const suffixes = ['205', 'new', '247', 'online', '88', 'academy', '360']
	const suffix = suffixes[index % suffixes.length]
	const localPart = index % 2 === 0 ? compactName : dottedName

	return `${localPart}${suffix}@gmail.com`
}

const PAID_USER_NAMES = [
	'Minh Nguyen',
	'Lan Tran',
	'Huy Pham',
	'Thu Le',
	'Nam Hoang',
	'Linh Vo',
	'Quang Dang',
	'Mai Bui',
	'Khoa Do',
	'An Nguyen',
	'Bao Tran',
	'Chi Pham',
	'Duc Le',
	'Giang Hoang',
	'Hai Vo',
	'Hanh Dang',
	'Long Bui',
	'Nga Do',
	'Phuc Nguyen',
	'Quyen Tran',
	'Son Pham',
	'Tram Le',
] as const

const FREE_USER_NAMES = [
	'Tuan Hoang',
	'Vy Vo',
	'Anh Dang',
	'Binh Bui',
	'Cuong Do',
	'Diem Nguyen',
	'Ha Tran',
	'Khanh Pham',
	'Lam Le',
	'My Hoang',
	'Nhan Vo',
	'Phuong Dang',
	'Thao Bui',
	'Thien Do',
	'Trinh Nguyen',
	'Van Tran',
	'Yen Pham',
	'Hoai Le',
	'Kim Hoang',
	'Loc Vo',
	'Manh Dang',
	'Nhi Bui',
	'Phong Do',
	'Tien Nguyen',
	'Uyen Tran',
	'Viet Pham',
	'Xuan Le',
] as const

const PAID_USERS = PAID_USER_NAMES.map((name, index) => {
	const role = index < 9 ? ('pro' as const) : ('lite' as const)
	const paymentDate = new Date()
	paymentDate.setUTCDate(paymentDate.getUTCDate() - ((index * 5) % 28))
	paymentDate.setUTCHours(2 + (index % 10), 15, 0, 0)

	const subscriptionEndsAt = new Date(paymentDate)
	subscriptionEndsAt.setUTCDate(subscriptionEndsAt.getUTCDate() + 30)

	return {
		id: index + 5,
		name,
		email: fakeEmail(name, index),
		password: SEEDED_PASSWORD,
		role,
		subscriptionEndsAt,
		createdAt: new Date(paymentDate.getTime() - 14 * 24 * 60 * 60 * 1000),
		paymentDate,
	}
})

const FREE_USERS = FREE_USER_NAMES.map((name, index) => ({
	id: index + 27,
	name,
	email: fakeEmail(name, index),
	password: SEEDED_PASSWORD,
	role: 'learner' as const,
	createdAt: new Date(Date.UTC(2026, index % 7, 2 + (index % 25), 8, 0)),
}))

const USERS = [
	{
		id: 1,
		name: 'Alice Johnson',
		email: 'alice.johnson84@gmail.com',
		password:
			'$2b$10$L0JZezH14E1wHCrJykgFJey03QU2P1ysVfpIRWIbv5gm3Iar7/EL.',
		role: 'learner' as const,
		createdAt: new Date('2025-11-12T08:30:00Z'),
	},
	{
		id: 2,
		name: 'Bob Smith',
		email: 'bobsmith.dev@gmail.com',
		password: 'hashed_password_2',
		role: 'learner' as const,
		createdAt: new Date('2026-01-25T14:15:00Z'),
	},
	{
		id: 3,
		name: 'Carol White',
		email: 'carol.white92@gmail.com',
		password: 'hashed_password_3',
		role: 'learner' as const,
		createdAt: new Date('2026-03-03T09:45:00Z'),
	},
	{
		id: 4,
		name: 'Staff Admin',
		email: 'cyberspace.admin@gmail.com',
		password:
			'$2b$10$L0JZezH14E1wHCrJykgFJey03QU2P1ysVfpIRWIbv5gm3Iar7/EL.',
		role: 'staff' as const,
		createdAt: new Date('2025-06-20T11:00:00Z'),
	},
	...PAID_USERS.map(({ paymentDate: _, ...user }) => user),
	...FREE_USERS,
]

const SUBSCRIPTION_ORDERS = PAID_USERS.map((user, index) => ({
	orderCode: 700_000_001 + index,
	userId: user.id,
	plan: user.role === 'pro' ? 'Pro' : 'Lite',
	amount: user.role === 'pro' ? 89_000 : 20_000,
	status: 'PAID',
	paymentLinkId: `seed-payment-${String(index + 1).padStart(2, '0')}`,
	expiresAt: user.subscriptionEndsAt,
	createdAt: user.paymentDate,
	updatedAt: user.paymentDate,
}))

const COURSES = [
	{
		id: 1,
		title: 'Ethical Hacking Fundamentals',
		description:
			'Learn the core concepts of ethical hacking and penetration testing.',
		instructor: 'John Doe',
		thumbnail: 'https://picsum.photos/seed/ethical-hacking/600/400',
		categoryId: 1,
		length: 36000,
	},
	{
		id: 2,
		title: 'Network Defense & Hardening',
		description:
			'Master firewall configuration and network hardening techniques.',
		instructor: 'Jane Smith',
		thumbnail: 'https://picsum.photos/seed/network-defense/600/400',
		categoryId: 1,
		length: 30600,
	},
	{
		id: 3,
		title: 'Cloud Security Architecture',
		description:
			'Secure cloud infrastructure across AWS and Azure environments.',
		instructor: 'Carlos Rivera',
		thumbnail: 'https://picsum.photos/seed/cloud-security/600/400',
		categoryId: 2,
		length: 43200,
	},
	{
		id: 4,
		title: 'Web Security Fundamentals',
		description:
			'How the web works, HTTP/HTTPS, common vulnerabilities overview (CIA triad, attack surfaces)',
		instructor: 'CyberSpace Academy',
		thumbnail:
			'https://picsum.photos/seed/web-security-fundamentals/600/400',
		categoryId: 1,
		length: 21600,
	},
	{
		id: 5,
		title: 'Hands-On Web Attacks & Defenses',
		description:
			'SQL Injection, XSS, CSRF: how they work and how to prevent them',
		instructor: 'CyberSpace Academy',
		thumbnail: 'https://picsum.photos/seed/web-attacks-defenses/600/400',
		categoryId: 1,
		length: 28800,
	},
	{
		id: 6,
		title: 'Secure Web Development Practices',
		description:
			'Authentication, session management, input validation, OWASP Top 10 in practice',
		instructor: 'CyberSpace Academy',
		thumbnail: 'https://picsum.photos/seed/secure-web-development/600/400',
		categoryId: 1,
		length: 28800,
	},
	{
		id: 7,
		title: 'Cryptography Basics',
		description:
			'What encryption is, symmetric vs asymmetric, hashing, and why it matters in security',
		instructor: 'CyberSpace Academy',
		thumbnail: 'https://picsum.photos/seed/cryptography-basics/600/400',
		categoryId: 1,
		length: 21600,
	},
	{
		id: 8,
		title: 'Cryptographic Algorithms in Practice',
		description:
			'AES, RSA, SHA, digital signatures, and certificates explained hands-on',
		instructor: 'CyberSpace Academy',
		thumbnail:
			'https://picsum.photos/seed/cryptographic-algorithms/600/400',
		categoryId: 1,
		length: 28800,
	},
	{
		id: 9,
		title: 'Applied Crypto for Web & Apps',
		description:
			'TLS/SSL, JWT, password hashing (bcrypt), and common crypto mistakes to avoid',
		instructor: 'CyberSpace Academy',
		thumbnail: 'https://picsum.photos/seed/applied-crypto/600/400',
		categoryId: 1,
		length: 28800,
	},
	{
		id: 10,
		title: 'Introduction to Digital Forensics',
		description:
			'What forensics is, types of evidence, the investigation process, and chain of custody',
		instructor: 'CyberSpace Academy',
		thumbnail: 'https://picsum.photos/seed/digital-forensics-intro/600/400',
		categoryId: 1,
		length: 21600,
	},
	{
		id: 11,
		title: 'File System & Artifact Analysis',
		description:
			'FAT/NTFS basics, recovering deleted files, metadata, and browser/log artifacts',
		instructor: 'CyberSpace Academy',
		thumbnail: 'https://picsum.photos/seed/file-artifact-analysis/600/400',
		categoryId: 1,
		length: 28800,
	},
	{
		id: 12,
		title: 'Memory & Network Forensics',
		description:
			'RAM dumps, running processes, packet capture analysis with Wireshark',
		instructor: 'CyberSpace Academy',
		thumbnail:
			'https://picsum.photos/seed/memory-network-forensics/600/400',
		categoryId: 1,
		length: 28800,
	},
	{
		id: 13,
		title: 'Python for Security Beginners',
		description:
			'Variables, loops, functions, and file I/O with a security mindset',
		instructor: 'CyberSpace Academy',
		thumbnail:
			'https://picsum.photos/seed/python-security-beginners/600/400',
		categoryId: 1,
		length: 21600,
	},
	{
		id: 14,
		title: 'Automating Security Tasks with Python',
		description:
			'Port scanners, log parsers, hash checkers, and simple exploit scripts',
		instructor: 'CyberSpace Academy',
		thumbnail:
			'https://picsum.photos/seed/python-security-automation/600/400',
		categoryId: 1,
		length: 28800,
	},
	{
		id: 15,
		title: 'Bash Scripting for Hackers',
		description:
			'Shell basics, file manipulation, network recon, and automating repetitive security workflows',
		instructor: 'CyberSpace Academy',
		thumbnail: 'https://picsum.photos/seed/bash-security-scripting/600/400',
		categoryId: 1,
		length: 28800,
	},
]

const MODULES = [
	{ id: 1, title: 'Introduction to Penetration Testing', courseId: 1 },
	{ id: 2, title: 'Network Scanning & Enumeration', courseId: 1 },
	{ id: 3, title: 'Firewall Configuration Basics', courseId: 2 },
	{ id: 4, title: 'Intrusion Detection Systems', courseId: 2 },
	{ id: 5, title: 'AWS Security Fundamentals', courseId: 3 },
	{ id: 6, title: 'Azure Identity & Access Management', courseId: 3 },
	{ id: 7, title: 'How the Web Communicates', courseId: 4 },
	{ id: 8, title: 'Web Security Foundations', courseId: 4 },
	{ id: 9, title: 'Injection and Browser Attacks', courseId: 5 },
	{ id: 10, title: 'Request Forgery and Layered Defenses', courseId: 5 },
	{ id: 11, title: 'Identity and Session Security', courseId: 6 },
	{ id: 12, title: 'Defensive Coding with OWASP', courseId: 6 },
	{ id: 13, title: 'Core Cryptography Concepts', courseId: 7 },
	{ id: 14, title: 'Hashing and Trust', courseId: 7 },
	{ id: 15, title: 'Symmetric and Asymmetric Algorithms', courseId: 8 },
	{ id: 16, title: 'Signatures and Certificates', courseId: 8 },
	{ id: 17, title: 'Cryptography on the Web', courseId: 9 },
	{ id: 18, title: 'Application Secrets and Safe Usage', courseId: 9 },
	{ id: 19, title: 'Digital Evidence Fundamentals', courseId: 10 },
	{ id: 20, title: 'The Forensic Investigation Process', courseId: 10 },
	{ id: 21, title: 'File Systems and Data Recovery', courseId: 11 },
	{
		id: 22,
		title: 'Operating System and Application Artifacts',
		courseId: 11,
	},
	{ id: 23, title: 'Memory Acquisition and Analysis', courseId: 12 },
	{ id: 24, title: 'Packet Capture and Network Evidence', courseId: 12 },
	{ id: 25, title: 'Python Foundations', courseId: 13 },
	{ id: 26, title: 'Working with Security Data', courseId: 13 },
	{ id: 27, title: 'Building Defensive Utilities', courseId: 14 },
	{ id: 28, title: 'Authorized Security Testing Automation', courseId: 14 },
	{ id: 29, title: 'Bash and the Unix Toolset', courseId: 15 },
	{ id: 30, title: 'Repeatable Security Workflows', courseId: 15 },
]

const LESSONS = [
	{
		id: 1,
		title: 'What is Ethical Hacking?',
		length: 750,
		contentMd: `# What is Ethical Hacking?

Ethical hacking is the authorized practice of testing systems, networks, and applications to discover weaknesses before attackers do.

## What you should understand

- Why authorization matters
- The difference between ethical hackers and malicious attackers
- The role of reporting and remediation

## Core idea

A security assessment only creates value when the findings are documented clearly and handed back to the team that owns the system.`,
		moduleId: 1,
	},
	{
		id: 2,
		title: 'Setting Up Your Lab Environment',
		length: 1080,
		contentMd: `# Setting Up Your Lab Environment

A safe lab lets you practice without risking production systems.

## Recommended setup

- A virtualization tool
- An attacker machine
- A target machine
- A note-taking workflow for commands and findings

## Before you begin

Make sure snapshots are enabled so you can reset your environment after each exercise.`,
		moduleId: 1,
	},
	{
		id: 3,
		title: 'Legal & Ethical Considerations',
		length: 615,
		contentMd: `# Legal and Ethical Considerations

Always get explicit permission before testing any environment.

## Rules to keep in mind

- Stay within scope
- Respect data privacy
- Avoid destructive testing unless it is approved
- Report findings responsibly

> A good security practitioner protects trust as much as infrastructure.`,
		moduleId: 1,
	},
	{
		id: 4,
		title: 'Using Nmap for Network Discovery',
		length: 1200,
		contentMd: `# Using Nmap for Network Discovery

Nmap helps identify reachable hosts and exposed services.

## Common workflow

1. Identify live hosts
2. Scan open ports
3. Collect service banners
4. Document the results

## Example focus areas

- TCP ports
- UDP ports
- Host discovery methods
- Timing and rate considerations`,
		moduleId: 2,
	},
	{
		id: 5,
		title: 'Service & Version Detection',
		length: 945,
		contentMd: `# Service and Version Detection

Knowing that a port is open is only the start. Version detection helps map a service to potential risk.

## Why it matters

- It helps verify what is actually running
- It provides context for vulnerability research
- It improves the quality of your report

## Output to capture

- Port number
- Service name
- Version string
- Confidence or uncertainty notes`,
		moduleId: 2,
	},
	{
		id: 6,
		title: 'Understanding Firewall Rules',
		length: 840,
		contentMd: `# Understanding Firewall Rules

Firewall rules define what traffic is allowed, denied, or logged.

## Key concepts

- Source and destination
- Protocol and port
- Direction of traffic
- Default deny vs default allow

A readable rule set is easier to maintain and far safer to audit.`,
		moduleId: 3,
	},
	{
		id: 7,
		title: 'Configuring iptables',
		length: 1350,
		contentMd: `# Configuring iptables

iptables is a rule-based packet filtering framework commonly used on Linux systems.

## Typical tasks

- List current rules
- Add allow rules
- Block unwanted traffic
- Save and verify the final policy

\`\`\`bash
iptables -L -n -v
iptables -A INPUT -p tcp --dport 22 -j ACCEPT
\`\`\``,
		moduleId: 3,
	},
	{
		id: 8,
		title: 'Intro to Snort',
		length: 960,
		contentMd: `# Intro to Snort

Snort is an intrusion detection and prevention platform used to inspect traffic for suspicious patterns.

## What to learn first

- Traffic inspection basics
- Rule matching flow
- Alerting and logging
- Tuning for noise reduction`,
		moduleId: 4,
	},
	{
		id: 9,
		title: 'Writing Custom IDS Rules',
		length: 1160,
		contentMd: `# Writing Custom IDS Rules

Custom rules help detect patterns that matter to your own environment.

## Good rule-writing habits

- Start simple
- Test against known traffic
- Avoid noisy signatures
- Add comments for future maintainers`,
		moduleId: 4,
	},
	{
		id: 10,
		title: 'IAM Roles & Policies',
		length: 1020,
		contentMd: `# IAM Roles and Policies

Identity and access management is the control plane for cloud permissions.

## Design principles

- Least privilege
- Clear role boundaries
- Short-lived credentials where possible
- Review and removal of unused access`,
		moduleId: 5,
	},
	{
		id: 11,
		title: 'S3 Bucket Security',
		length: 825,
		contentMd: `# S3 Bucket Security

Storage security depends on both bucket configuration and identity policy design.

## Review checklist

- Public access settings
- Bucket policy scope
- Encryption at rest
- Logging and monitoring`,
		moduleId: 5,
	},
	{
		id: 12,
		title: 'Azure Active Directory Basics',
		length: 900,
		contentMd: `# Azure Active Directory Basics

Identity is central to access control in modern cloud platforms.

## Focus points

- Users and groups
- Application identities
- Role assignments
- Directory security posture`,
		moduleId: 6,
	},
	{
		id: 13,
		title: 'Conditional Access Policies',
		length: 1270,
		contentMd: `# Conditional Access Policies

Conditional access applies rules to authentication decisions based on user, device, app, or location context.

## Effective policy design

- Start in report-only mode
- Group similar scenarios together
- Minimize user friction
- Measure the impact before enforcing broadly`,
		moduleId: 6,
	},
	{
		id: 14,
		title: 'From URL to Web Page',
		length: 900,
		contentMd: `# From URL to Web Page

When you enter a URL, the browser resolves the domain with DNS, opens a connection, sends an HTTP request, and renders the response.

## The request path

1. Parse the URL and resolve the hostname
2. Establish TCP and, for HTTPS, a TLS session
3. Send an HTTP request
4. Receive a status code, headers, and body
5. Load referenced scripts, styles, and images

Each component creates an attack surface. Defenders must know where data enters and where trust decisions happen.`,
		moduleId: 7,
	},
	{
		id: 15,
		title: 'HTTP Requests and Responses',
		length: 1050,
		contentMd: `# HTTP Requests and Responses

HTTP is a stateless request-response protocol. Requests contain a method, path, headers, and sometimes a body. Responses contain a status code, headers, and a body.

## Security-relevant details

- Methods describe intent but do not enforce authorization
- Cookies and authorization headers carry identity
- Content-Type controls how data is interpreted
- Cache headers can expose sensitive responses
- Status codes may reveal application behavior

Treat every client-supplied value as untrusted, including headers and cookies.`,
		moduleId: 7,
	},
	{
		id: 16,
		title: 'HTTPS and Transport Security',
		length: 960,
		contentMd: `# HTTPS and Transport Security

HTTPS wraps HTTP in TLS. TLS authenticates the server, encrypts traffic, and detects modification while data travels across the network.

## What HTTPS protects

- Credentials and session cookies in transit
- Response content from passive observers
- Integrity against network tampering

HTTPS does not fix unsafe application logic or broken authorization. Use valid certificates, redirect HTTP to HTTPS, enable HSTS carefully, and mark sensitive cookies Secure.`,
		moduleId: 8,
	},
	{
		id: 17,
		title: 'CIA Triad and Attack Surfaces',
		length: 960,
		contentMd: `# CIA Triad and Attack Surfaces

The CIA triad describes confidentiality, integrity, and availability. These goals help teams classify the impact of security failures.

## Map the attack surface

Review forms, APIs, uploads, cookies, third-party scripts, admin tools, and infrastructure boundaries. For each entry point, ask what data enters, who may act, what malformed input does, and which asset could be exposed, changed, or disrupted.

This lightweight threat-modeling habit reveals risk before code reaches production.`,
		moduleId: 8,
	},
	{
		id: 63,
		title: 'DNS and Web Security',
		length: 900,
		contentMd: `# DNS and Web Security

The Domain Name System translates human-readable hostnames into IP addresses. Every web request begins with a DNS lookup, making it a critical part of the attack surface.

## How DNS affects security

- DNS responses can be spoofed if the resolver does not validate them
- An attacker who controls DNS can redirect traffic to a malicious server
- DNS queries are often visible to network observers unless encrypted

## Hardening DNS

Use DNSSEC to validate that responses come from the authoritative server. Encrypted transports such as DNS-over-HTTPS or DNS-over-TLS prevent passive observation and tampering. Always validate that the hostname in a TLS certificate matches the intended domain rather than trusting DNS alone.`,
		moduleId: 7,
	},
	{
		id: 64,
		title: 'Web APIs and the REST Model',
		length: 960,
		contentMd: `# Web APIs and the REST Model

Modern web applications rely on APIs to exchange data between clients and servers. REST is a common architectural style that uses standard HTTP methods to manipulate resources.

## Security considerations for APIs

- Each endpoint must validate its own input and enforce authorization
- Rate limiting prevents abuse and brute-force attempts
- Authentication tokens should be short-lived and scoped to the minimum needed
- Avoid exposing internal IDs or implementation details in responses

## Common API vulnerabilities

APIs often expose more than intended. Review each endpoint to confirm it requires the correct method, validates content type, rejects unexpected fields, and returns only the data the client is authorized to see. Apply the same security controls to internal APIs used by your own frontend.`,
		moduleId: 7,
	},
	{
		id: 65,
		title: 'The Same-Origin Policy',
		length: 1080,
		contentMd: `# The Same-Origin Policy

The same-origin policy is a browser security mechanism that restricts how documents and scripts from one origin can interact with resources from another origin. It is the foundation of web security isolation.

## What defines an origin

An origin is defined by the scheme (protocol), hostname, and port. Changing any of these creates a different origin. By default, a page on one origin cannot read the response of a request sent to another origin.

## Exceptions to the policy

- Cross-Origin Resource Sharing (CORS) allows servers to explicitly opt in to cross-origin requests
- Script tags can load JavaScript from any origin, which is why XSS is so dangerous
- Form submissions can be sent cross-origin, which enables CSRF attacks
- The document.domain property can be set to relax the policy for subdomains, but this is deprecated

## CORS headers

The server controls cross-origin access through headers such as Access-Control-Allow-Origin. A restrictive CORS policy only permits specific trusted origins. Never rely on the Origin header alone for authentication decisions, because it can be spoofed in non-browser clients.`,
		moduleId: 8,
	},
	{
		id: 66,
		title: 'Security Headers',
		length: 960,
		contentMd: `# Security Headers

HTTP response headers tell the browser how to behave when handling a page. Setting the right headers reduces the damage from many common attacks.

## Important security headers

- Content-Security-Policy: controls which sources the browser may load scripts, styles, and other resources from
- Strict-Transport-Security: forces all communication to use HTTPS
- X-Content-Type-Options: prevents MIME type sniffing
- X-Frame-Options: prevents the page from being embedded in frames (clickjacking defense)
- Referrer-Policy: controls how much referrer information is sent with requests
- Permissions-Policy: restricts which browser APIs and features the page may use

## Defense in depth

Security headers do not fix broken application logic, but they add a protective layer that limits what an attacker can do even when a vulnerability exists. Audit your headers with tools that check for missing or misconfigured values and add them early in the development process.`,
		moduleId: 8,
	},
	{
		id: 67,
		title: 'Command Injection',
		length: 1080,
		contentMd: `# Command Injection

Command injection occurs when user input is passed unsafely to a system shell. An attacker can execute arbitrary commands on the server, escalate privileges, or move laterally through the network.

## How it works

Applications sometimes call shell commands to process files, convert formats, or interact with system utilities. If the input is concatenated into a command string without sanitization, an attacker can break out of the intended command using shell metacharacters.

## Primary prevention

Avoid passing user input to the shell entirely. When shell execution is unavoidable, use an API that accepts arguments as separate parameters rather than building a command string. Validate input against a strict allowlist of expected values, escape shell metacharacters only as a last resort, and run the application with the minimum OS privileges needed.

Never assume that input from an API, admin interface, or internal service is safe from command injection.`,
		moduleId: 9,
	},
	{
		id: 68,
		title: 'NoSQL Injection',
		length: 960,
		contentMd: `# NoSQL Injection

NoSQL databases store and query data using formats such as JSON or BSON. Although the query syntax is different from SQL, injection is still possible when untrusted input reaches query operators.

## How NoSQL injection works

Attackers inject operator objects such as $gt, $ne, or $regex into query conditions, changing the query's logic. A login bypass, for example, might use a $ne operator to match any non-null password value.

## Defending against NoSQL injection

Use the query builder or object-mapping layer provided by the database driver rather than constructing raw query objects. Validate that input values have the expected type before they reach a query. Apply the same least-privilege database permissions used for SQL databases. An ORM or ODM does not make injection impossible if it allows raw query construction to bypass its safeguards.`,
		moduleId: 9,
	},
	{
		id: 69,
		title: 'Server-Side Request Forgery (SSRF)',
		length: 1080,
		contentMd: `# Server-Side Request Forgery (SSRF)

SSRF occurs when an attacker controls the URL a server requests. The server makes requests from an internal network, so an SSRF can access cloud metadata services, internal APIs, or databases that are not exposed to the internet.

## Common targets

- Cloud instance metadata endpoints to steal credentials
- Internal load balancers and health endpoints to probe the network
- Local files using the file:// protocol when the fetching library supports it
- Internal databases or caching layers on localhost

## Prevention strategies

Restrict the schemes and hosts the application may request to a known allowlist. Block or disable access to private and link-local IP ranges before making the request. Use a dedicated network segment or proxy for outbound requests and authenticate access to internal services. Never pass user input directly into a URL-fetching function without validating the destination first.`,
		moduleId: 10,
	},
	{
		id: 70,
		title: 'XXE Attacks',
		length: 960,
		contentMd: `# XXE Attacks

XML External Entity (XXE) injection occurs when an XML parser processes external entity references defined in the document. This can expose internal files, trigger denial of service, or enable SSRF through the parser.

## What attackers can do

- Read local files such as /etc/passwd or application configuration
- Perform port scans from the server by making the parser connect to internal hosts
- Trigger denial of service through entity expansion attacks
- Bypass authentication or access controls when the parser runs with elevated privileges

## Defending against XXE

Disable external entity processing and DTD loading in the XML parser configuration. If XML is not required for the feature, prefer JSON or another format that lacks entities. When XML is unavoidable, use a library that is configured safely by default and test that entity injection returns an error rather than processed content.`,
		moduleId: 10,
	},
	{
		id: 18,
		title: 'SQL Injection Explained',
		length: 1200,
		contentMd: `# SQL Injection Explained

SQL injection occurs when untrusted input changes the structure of a database query. Attackers may bypass login checks, read private records, or modify data.

## Primary defense

Use parameterized queries so the database treats input only as data. Add least-privilege database accounts, validate expected formats, and avoid exposing database errors. Escaping alone is fragile and does not replace parameters.

Only practice injection against systems you own or are explicitly authorized to test.`,
		moduleId: 9,
	},
	{
		id: 19,
		title: 'Preventing SQL Injection',
		length: 1080,
		contentMd: `# Preventing SQL Injection

Parameterized queries are the default defense across SQL libraries and ORMs.

## Defensive checklist

- Bind values through query parameters
- Allowlist column names used for sorting or filtering
- Give the application only required database permissions
- Return generic user errors and detailed protected logs
- Add automated security cases for important inputs

Stored procedures are safe only when they avoid dynamic SQL. An ORM provides no guarantee if raw queries interpolate input.`,
		moduleId: 9,
	},
	{
		id: 20,
		title: 'Cross-Site Scripting',
		length: 1200,
		contentMd: `# Cross-Site Scripting

Cross-site scripting (XSS) occurs when attacker-controlled content executes as code in another user's browser. It may be reflected, stored, or created through unsafe DOM operations.

## Prevent XSS

- Use framework output escaping
- Encode for the exact HTML, attribute, URL, or JavaScript context
- Sanitize HTML only when rich content is required
- Avoid unsafe sinks such as innerHTML
- Deploy Content Security Policy as defense in depth

HttpOnly cookies reduce cookie theft but cannot stop injected code from acting as the user.`,
		moduleId: 9,
	},
	{
		id: 21,
		title: 'CSRF and Layered Defenses',
		length: 1140,
		contentMd: `# CSRF and Layered Defenses

Cross-site request forgery (CSRF) tricks a signed-in browser into sending an unwanted state-changing request. Automatically attached cookies can make it appear legitimate.

## Defenses

- Use unpredictable CSRF tokens
- Set SameSite cookies appropriately
- Verify Origin or Referer for sensitive actions
- Never change state with GET requests
- Require reauthentication for high-impact operations

XSS can bypass many CSRF protections, so both vulnerabilities must be addressed together.`,
		moduleId: 10,
	},
	{
		id: 22,
		title: 'Authentication Done Safely',
		length: 1140,
		contentMd: `# Authentication Done Safely

Authentication proves identity; authorization decides what that identity may do. Keep these checks separate and enforce both on the server.

## Recommended controls

- Hash passwords with a slow password-hashing algorithm
- Support multifactor authentication
- Rate-limit repeated login attempts
- Use generic failures to reduce account enumeration
- Provide secure recovery and credential-change flows

Never trust a role or user identifier supplied by the browser. Load authorization data from a trusted server-side source.`,
		moduleId: 11,
	},
	{
		id: 23,
		title: 'Secure Session Management',
		length: 1080,
		contentMd: `# Secure Session Management

A session connects multiple requests to an authenticated identity. Session identifiers must be unpredictable, confidential, and replaceable.

## Session checklist

- Regenerate the session after login or privilege changes
- Use Secure, HttpOnly, and appropriate SameSite cookie settings
- Set idle and absolute expiration limits
- Invalidate sessions on logout and password reset
- Store only necessary session data

Do not place session identifiers in URLs because they leak through history, logs, and referrer headers.`,
		moduleId: 11,
	},
	{
		id: 24,
		title: 'Input Validation and Output Encoding',
		length: 1080,
		contentMd: `# Input Validation and Output Encoding

Validation checks whether input matches business expectations. Output encoding prevents data from becoming executable syntax in its destination.

Validate type, length, range, format, and allowed values on the server. Normalize carefully before validation and reject unexpected structures. Then encode output for its specific context.

Validation does not replace parameterized SQL, and HTML encoding is not correct for every destination. Choose the defense that matches the interpreter receiving the data.`,
		moduleId: 12,
	},
	{
		id: 25,
		title: 'OWASP Top 10 in Practice',
		length: 1260,
		contentMd: `# OWASP Top 10 in Practice

The OWASP Top 10 groups common web risks, including broken access control, injection, security misconfiguration, vulnerable components, and logging failures.

## Practical workflow

1. Define security requirements during design
2. Review dependencies and configurations
3. Test authentication and authorization boundaries
4. Add abuse cases to automated tests
5. Log security events without recording secrets

Use the list as an awareness and review tool, not as proof that an application is secure. Threat modeling must reflect the application's actual workflows.`,
		moduleId: 12,
	},
	{
		id: 26,
		title: 'What Encryption Provides',
		length: 900,
		contentMd: `# What Encryption Provides

Encryption transforms readable plaintext into ciphertext using an algorithm and a key. Authorized parties reverse the process with the correct key.

Encryption primarily protects confidentiality. It does not automatically prove who created a message or whether it was modified. Authenticated encryption adds integrity checks.

Security depends on proven algorithms, correct modes, strong randomness, and protected keys. Designing a custom cipher is rarely safe because subtle mathematical and implementation errors are difficult to detect.`,
		moduleId: 13,
	},
	{
		id: 27,
		title: 'Symmetric and Asymmetric Cryptography',
		length: 1080,
		contentMd: `# Symmetric and Asymmetric Cryptography

Symmetric cryptography uses the same secret key to encrypt and decrypt. It is fast and suited to protecting large amounts of data.

Asymmetric cryptography uses a public-private key pair. It supports key exchange and signatures but is more computationally expensive.

Real systems use both: asymmetric techniques establish trust or exchange a temporary secret, then symmetric encryption protects session data. The hardest operational problem is often secure key generation, storage, rotation, and revocation.`,
		moduleId: 13,
	},
	{
		id: 28,
		title: 'Hash Functions and Passwords',
		length: 1080,
		contentMd: `# Hash Functions and Passwords

A cryptographic hash maps any input to a fixed-size digest. Secure hashes resist reversing the digest and finding two inputs with the same result.

Hashes support integrity checks, signatures, and data identification. Password storage needs more than a fast general-purpose hash: use a dedicated password-hashing function with a unique salt and configurable work factor.

Never store plaintext passwords or encrypt them with a reusable key. Verify passwords through the password-hashing library.`,
		moduleId: 14,
	},
	{
		id: 29,
		title: 'Integrity, Authenticity, and Trust',
		length: 960,
		contentMd: `# Integrity, Authenticity, and Trust

A hash can reveal accidental change, but an attacker may replace both a file and its hash. A message authentication code uses a shared secret to prove integrity and authenticity between parties that know the key.

A digital signature uses a private key to sign and a public key to verify. It provides stronger evidence about origin when the private key and identity binding remain trustworthy.

Choose a primitive based on the security property required, not merely because it is cryptographic.`,
		moduleId: 14,
	},
	{
		id: 30,
		title: 'AES and Authenticated Encryption',
		length: 1200,
		contentMd: `# AES and Authenticated Encryption

AES is a widely used symmetric block cipher. Applications use it through an operating mode that defines how blocks and additional data are handled.

Prefer an authenticated-encryption mode such as AES-GCM. It encrypts plaintext and produces a tag that detects tampering. A unique nonce is required for every encryption under the same key; reuse can catastrophically break security.

Use a maintained library, generate keys and nonces with a secure random source, and reject data when tag verification fails.`,
		moduleId: 15,
	},
	{
		id: 31,
		title: 'RSA and Safe Key Usage',
		length: 1200,
		contentMd: `# RSA and Safe Key Usage

RSA is an asymmetric algorithm based on the difficulty of factoring large integers. It supports encryption and digital signatures when paired with secure padding.

Never use raw RSA. Use established schemes such as OAEP for encryption and PSS for signatures, with modern key sizes and library defaults. RSA usually protects a small random key rather than an entire message.

Private keys need access controls and rotation plans. Public keys need trustworthy distribution to prevent substitution.`,
		moduleId: 15,
	},
	{
		id: 32,
		title: 'SHA and Message Digests',
		length: 960,
		contentMd: `# SHA and Message Digests

The SHA family contains cryptographic hash functions. SHA-256 and SHA-3 are common modern choices, while SHA-1 should not be used for collision-sensitive security applications.

## Common uses

- Checking artifact integrity
- Building message authentication codes such as HMAC
- Creating digests before digital signatures

A plain hash does not authenticate its source. When attackers can replace both content and digest, use a keyed MAC or verified signature.`,
		moduleId: 15,
	},
	{
		id: 33,
		title: 'Digital Signatures',
		length: 1080,
		contentMd: `# Digital Signatures

A signer uses a private key to create a signature over a message digest. Anyone with the corresponding public key can verify that the message came from the key holder and has not changed.

Signatures do not encrypt the message. They depend on protected private keys and a trustworthy way to associate public keys with identities.

Use a standard signature API, include the intended context in signed data, and verify the complete structured message to prevent fields from being removed or reinterpreted.`,
		moduleId: 16,
	},
	{
		id: 34,
		title: 'Certificates and Public Key Infrastructure',
		length: 1140,
		contentMd: `# Certificates and Public Key Infrastructure

A certificate binds a public key to a subject such as a website. A certificate authority signs that binding, and clients verify a chain leading to a trusted root.

Clients check the signature chain, hostname, validity period, intended usage, and sometimes revocation. A valid certificate establishes control of an identity in the certificate; it does not guarantee that the application is safe.

Automate certificate renewal and protect private keys separately from public certificate files.`,
		moduleId: 16,
	},
	{
		id: 35,
		title: 'TLS for Web Applications',
		length: 1200,
		contentMd: `# TLS for Web Applications

TLS protects application traffic by negotiating algorithms, authenticating the server certificate, deriving session keys, and encrypting records with integrity protection.

## Deployment checklist

- Support current TLS versions and secure cipher suites
- Redirect HTTP to HTTPS
- Use HSTS after confirming every subdomain is ready
- Automate certificate renewal
- Protect session cookies with Secure and HttpOnly

Never disable certificate verification in clients. Doing so enables man-in-the-middle attacks even when traffic appears encrypted.`,
		moduleId: 17,
	},
	{
		id: 36,
		title: 'JWT Signing and Validation',
		length: 1140,
		contentMd: `# JWT Signing and Validation

A JSON Web Token contains encoded claims and is commonly signed so recipients can detect modification. Encoding is not encryption: anyone holding a typical signed JWT can read its payload.

## Validate explicitly

- Pin the expected signing algorithm
- Verify the signature with the correct key
- Check issuer, audience, expiration, and not-before claims
- Keep tokens short-lived and avoid sensitive payload data

JWTs do not solve revocation or session management automatically. Use them only when they fit the architecture.`,
		moduleId: 17,
	},
	{
		id: 37,
		title: 'Password Hashing with bcrypt',
		length: 1080,
		contentMd: `# Password Hashing with bcrypt

bcrypt is a password-hashing function designed to make each guess computationally expensive. It stores a salt and work factor alongside the hash.

Choose a cost that is acceptably slow on production hardware, enforce reasonable password length rules, and rehash after login when the cost increases. Compare passwords through the library's verification function.

bcrypt has an input-length limit, so understand the library's behavior. Never log passwords, and combine secure storage with rate limiting and multifactor authentication.`,
		moduleId: 18,
	},
	{
		id: 38,
		title: 'Common Cryptographic Mistakes',
		length: 1200,
		contentMd: `# Common Cryptographic Mistakes

Cryptographic failures usually come from integration and key management rather than attackers breaking the mathematics.

## Mistakes to avoid

- Creating custom algorithms
- Reusing nonces or initialization vectors
- Hard-coding keys in source code
- Using predictable random values
- Encrypting without integrity protection
- Ignoring signature or certificate errors
- Keeping keys forever without rotation

Use reviewed libraries with safe high-level APIs. Document where keys originate, who can access them, how they rotate, and what happens after suspected compromise.`,
		moduleId: 18,
	},
	{
		id: 39,
		title: 'What Is Digital Forensics?',
		length: 900,
		contentMd: `# What Is Digital Forensics?

Digital forensics is the disciplined process of identifying, preserving, examining, analyzing, and reporting evidence from digital systems.

## Common branches

- Computer and file-system forensics
- Mobile-device forensics
- Memory forensics
- Network and cloud forensics
- Malware analysis

The goal is not simply to find suspicious data. An examiner must use repeatable methods, protect the original evidence, document limitations, and distinguish observed facts from interpretation. Only examine systems and data when you have clear legal authority.`,
		moduleId: 19,
	},
	{
		id: 40,
		title: 'Types and Sources of Evidence',
		length: 1020,
		contentMd: `# Types and Sources of Evidence

Digital evidence can be persistent, such as files stored on disk, or volatile, such as active network connections and data held in RAM.

## Evidence sources

- Storage devices and file-system metadata
- System, authentication, and application logs
- Browser history, downloads, cookies, and cache
- Email, messaging, and cloud activity
- Memory images and running processes
- Packet captures and network-flow records

Evidence is often incomplete. Corroborate important conclusions across independent sources and record time zones, clock drift, and collection gaps.`,
		moduleId: 19,
	},
	{
		id: 41,
		title: 'The Investigation Lifecycle',
		length: 1080,
		contentMd: `# The Investigation Lifecycle

A forensic investigation should follow a planned, repeatable lifecycle.

## Core phases

1. Prepare tools, authority, scope, and response procedures
2. Identify relevant devices and data sources
3. Preserve evidence and minimize changes
4. Acquire verified forensic copies
5. Examine artifacts and recover data
6. Analyze events, relationships, and timelines
7. Report methods, findings, and limitations

Preservation and urgent containment can conflict during a live incident. Document the reason and effect of every action that changes the system.`,
		moduleId: 20,
	},
	{
		id: 42,
		title: 'Chain of Custody and Evidence Integrity',
		length: 1080,
		contentMd: `# Chain of Custody and Evidence Integrity

Chain of custody records who controlled evidence, when they received it, what they did, and when custody changed. This history supports confidence that the evidence was not substituted or altered.

## Good handling practice

- Assign a unique evidence identifier
- Photograph and describe the original item
- Record date, time, location, collector, and transfer details
- Use tamper-evident packaging and controlled storage
- Hash acquired images and verify hashes before analysis
- Analyze working copies rather than original media

A hash supports integrity, but documentation and physical controls remain essential.`,
		moduleId: 20,
	},
	{
		id: 43,
		title: 'FAT and NTFS Fundamentals',
		length: 1200,
		contentMd: `# FAT and NTFS Fundamentals

A file system maps filenames and directories to data stored in blocks or clusters. Understanding its bookkeeping structures helps explain what remains after a file is changed or deleted.

FAT tracks cluster chains through a file allocation table and stores directory entries separately. NTFS stores records in the Master File Table and supports attributes, permissions, journaling, and alternate data streams.

Examiners review allocation status, timestamps, directory records, journals, and unallocated space. Always interpret artifacts using the rules of the specific file-system version and acquisition context.`,
		moduleId: 21,
	},
	{
		id: 44,
		title: 'Deleted Files and Data Recovery',
		length: 1200,
		contentMd: `# Deleted Files and Data Recovery

Deleting a file often removes its directory reference or marks its storage as reusable; it may not immediately erase the underlying bytes.

## Recovery approaches

- Restore records whose metadata and cluster references remain
- Search unallocated space for known file signatures
- Reconstruct fragments using file structure and context
- Review snapshots, recycle bins, backups, and journal records

Recovery becomes less reliable after blocks are overwritten, trimmed on SSDs, or fragmented. Preserve the source first, work from a verified image, and label carved files whose original name or location cannot be proven.`,
		moduleId: 21,
	},
	{
		id: 45,
		title: 'Metadata and Timeline Analysis',
		length: 1080,
		contentMd: `# Metadata and Timeline Analysis

Metadata describes data: file names, sizes, owners, timestamps, permissions, document properties, and application-specific fields.

A timeline combines events from several sources to reconstruct activity. Normalize timestamps to a documented time zone, account for clock drift, and retain each event's source.

Timestamps are clues, not unquestionable facts. Copying, extracting, synchronization, anti-forensic tools, and normal application behavior can change them. Strong conclusions correlate file-system events with logs, browser records, memory, or network evidence.`,
		moduleId: 22,
	},
	{
		id: 46,
		title: 'Browser and Log Artifacts',
		length: 1200,
		contentMd: `# Browser and Log Artifacts

Browsers may retain history, downloads, bookmarks, cache entries, cookies, form data, and extension records. These artifacts can connect a user, time, URL, and downloaded file.

System and application logs record events such as logins, service starts, errors, and access requests. Preserve original files and their metadata before parsing them.

Interpret artifacts cautiously: private browsing, retention limits, rotation, shared accounts, and synchronization can create gaps or misleading attribution. Correlate browser records with DNS, proxy, endpoint, and authentication logs where available.`,
		moduleId: 22,
	},
	{
		id: 47,
		title: 'Acquiring a RAM Image',
		length: 1080,
		contentMd: `# Acquiring a RAM Image

Memory contains volatile evidence that disappears when a system loses power: running processes, loaded modules, network connections, command history, and sometimes decrypted content.

Acquisition itself changes memory, so use a trusted tool, record its version and command, note system time and state, and hash the resulting image. Save the image to suitable external storage when possible.

Balance evidence collection against operational risk. A compromised system may react to tools, while delaying collection can lose short-lived data. Follow the authorized incident-response plan.`,
		moduleId: 23,
	},
	{
		id: 48,
		title: 'Processes, Connections, and Memory Artifacts',
		length: 1260,
		contentMd: `# Processes, Connections, and Memory Artifacts

Memory-analysis frameworks reconstruct operating-system structures using a profile or symbol data matching the captured system.

## Investigation workflow

1. Identify the operating system and acquisition context
2. Enumerate processes and parent-child relationships
3. Compare active and previously terminated process evidence
4. Review loaded modules, handles, command lines, and sockets
5. Extract suspicious regions for further analysis

An unfamiliar process is not automatically malicious. Compare paths, signatures, users, start times, network activity, and persistence artifacts before reaching a conclusion.`,
		moduleId: 23,
	},
	{
		id: 49,
		title: 'Packet Capture Fundamentals',
		length: 1080,
		contentMd: `# Packet Capture Fundamentals

A packet capture records network frames observed at a collection point. Its visibility depends on network placement, routing, switching, encryption, and capture filters.

Packets can reveal endpoints, protocols, timing, DNS requests, connection setup, and unencrypted application data. They do not automatically identify the human responsible for an action.

Preserve the original capture, record the interface and capture conditions, and hash the file. Use display filters for exploration while retaining the complete evidence set so another examiner can reproduce the analysis.`,
		moduleId: 24,
	},
	{
		id: 50,
		title: 'Investigating Traffic with Wireshark',
		length: 1320,
		contentMd: `# Investigating Traffic with Wireshark

Wireshark decodes captured protocols and provides filters, stream reconstruction, statistics, and export tools.

## Practical workflow

1. Review capture duration, endpoints, and protocol hierarchy
2. Filter by host, port, protocol, or indicator
3. Follow relevant TCP or HTTP streams
4. Inspect DNS, TLS handshakes, errors, and unusual connection patterns
5. Export relevant objects carefully and hash extracted files
6. Record filters, packet numbers, and reasoning

Encrypted payloads may be unreadable, but metadata still supports timing and relationship analysis. Treat all extracted content as potentially malicious.`,
		moduleId: 24,
	},
	{
		id: 51,
		title: 'Variables, Types, and Safe Input',
		length: 960,
		contentMd: `# Variables, Types, and Safe Input

Python variables refer to values such as strings, integers, booleans, lists, and dictionaries. Security scripts often transform untrusted filenames, log fields, command-line arguments, or network data.

## Defensive habits

- Convert types explicitly and handle conversion failures
- Set limits on input length and collection size
- Prefer allowlists for known formats
- Never build shell commands by joining untrusted strings
- Avoid printing secrets in errors or debug logs

Treat input validation as a boundary check. Internal code becomes easier to reason about once data has been parsed into a trusted shape.`,
		moduleId: 25,
	},
	{
		id: 52,
		title: 'Loops, Conditions, and Collections',
		length: 1020,
		contentMd: `# Loops, Conditions, and Collections

Conditions select behavior, while loops repeat work across files, events, or hosts. Lists preserve order, sets remove duplicates, and dictionaries associate keys with values.

## Security example workflow

1. Read a collection of log records
2. Skip malformed entries safely
3. Count events by source address
4. Flag counts that cross a documented threshold
5. Produce a deterministic summary

Bound loops and handle empty data. A script processing attacker-controlled input should not consume unlimited memory, CPU, disk space, or time.`,
		moduleId: 25,
	},
	{
		id: 53,
		title: 'Functions, Errors, and Reusable Code',
		length: 1080,
		contentMd: `# Functions, Errors, and Reusable Code

Functions give one task a clear name, explicit inputs, and a predictable result. Small functions are easier to test and audit.

Use exceptions for failures the caller can handle. Catch specific exception types, add useful context, and avoid broad handlers that silently hide errors. Clean up files and sockets with context managers.

Security tools should fail safely: do not continue with incomplete evidence, partial validation, or an unknown target. Separate collection, parsing, analysis, and reporting so each step can be verified independently.`,
		moduleId: 25,
	},
	{
		id: 54,
		title: 'Secure File I/O and Data Formats',
		length: 1140,
		contentMd: `# Secure File I/O and Data Formats

Python can read text, bytes, JSON, and CSV through standard libraries. Open files with an explicit mode and encoding, and use a context manager so handles close reliably.

## Safety checklist

- Resolve and validate paths before sensitive operations
- Avoid overwriting original evidence
- Limit file sizes before loading entire contents
- Parse structured formats with dedicated libraries
- Write results to a new file and record their origin
- Calculate hashes when integrity matters

Never deserialize untrusted pickle data because it can execute code during loading.`,
		moduleId: 26,
	},
	{
		id: 55,
		title: 'Parsing Logs into Useful Signals',
		length: 1200,
		contentMd: `# Parsing Logs into Useful Signals

A log parser converts raw records into normalized fields such as timestamp, source, action, and outcome. Begin with the documented format rather than guessing from visual spacing.

## Reliable pipeline

1. Preserve the original line and source file
2. Parse timestamps with an explicit time zone
3. Validate required fields
4. Count and correlate events
5. Record malformed lines instead of discarding them silently
6. Export a reproducible summary

Detection thresholds need context. Repeated failures may indicate an attack, a broken integration, or ordinary user error.`,
		moduleId: 26,
	},
	{
		id: 56,
		title: 'Hashing Files and Checking Integrity',
		length: 1080,
		contentMd: `# Hashing Files and Checking Integrity

A hash checker reads a file as bytes and computes a digest such as SHA-256. Reading in fixed-size chunks supports large files without loading them fully into memory.

Compare digests using the expected algorithm and a trusted reference value. A matching hash shows that the bytes match the reference; it does not prove the reference itself is trustworthy.

For forensic or deployment workflows, record the path, size, algorithm, digest, collection time, and tool version. Handle unreadable files explicitly and never replace the source during verification.`,
		moduleId: 27,
	},
	{
		id: 57,
		title: 'Building a Scoped Port Checker',
		length: 1260,
		contentMd: `# Building a Scoped Port Checker

A port checker attempts a TCP connection to determine whether a service accepts connections. Use it only on localhost, lab targets, or systems you are authorized to assess.

## Design requirements

- Require an explicit target and small port range
- Validate addresses and port numbers
- Set short connection timeouts
- Limit concurrency and request rate
- Distinguish open, refused, and timed-out results
- Record target, time, and authorization scope

An open port is not proof of a vulnerability. Identify and verify the expected service before making a security conclusion.`,
		moduleId: 27,
	},
	{
		id: 58,
		title: 'Automating an Authorized Lab Check',
		length: 1320,
		contentMd: `# Automating an Authorized Lab Check

A safe testing script sends a controlled input to an intentionally vulnerable lab, checks the response, and reports whether the expected behavior occurred. It should demonstrate one concept without becoming a general-purpose attack tool.

## Guardrails

- Default to localhost and require explicit target approval
- Verify a lab-specific marker before testing
- Use a small request limit and clear timeout
- Avoid persistence, credential theft, evasion, or destructive payloads
- Save enough evidence to reproduce the finding
- Provide the matching remediation and regression test

Automation does not expand authorization. Stop when the approved scope or success condition is reached.`,
		moduleId: 28,
	},
	{
		id: 59,
		title: 'Shell Basics, Pipes, and Exit Codes',
		length: 1080,
		contentMd: `# Shell Basics, Pipes, and Exit Codes

Bash launches commands, expands arguments, connects streams, and exposes each command's exit status. Standard input, output, and error let tools work together in pipelines.

Quote variable expansions, use double dash before untrusted positional arguments where supported, and prefer arrays when building command arguments. Check exit codes instead of assuming a command succeeded.

Start scripts with a clear interpreter line and enable strict error handling deliberately. Strict mode helps reveal failures, but scripts must still handle expected nonzero results and cleanup temporary resources.`,
		moduleId: 29,
	},
	{
		id: 60,
		title: 'Safe File Discovery and Manipulation',
		length: 1140,
		contentMd: `# Safe File Discovery and Manipulation

Security workflows often search files, filter text, compare hashes, and collect artifacts. Tools such as find, grep, sort, uniq, and xargs are powerful but require careful handling of filenames.

## Safe habits

- Quote paths and variables
- Handle spaces and special characters
- Preview matches before moving or deleting anything
- Use explicit destination directories
- Preserve timestamps and permissions when required
- Avoid recursive operations on unresolved variables or broad paths

Work on copies when analyzing evidence, and log every transformation needed to reproduce the result.`,
		moduleId: 29,
	},
	{
		id: 61,
		title: 'Authorized Network Recon with Bash',
		length: 1200,
		contentMd: `# Authorized Network Recon with Bash

Bash can coordinate existing tools to resolve names, test reachability, inspect local interfaces, or run a narrowly scoped service check. Reconnaissance must remain within systems you own or have explicit permission to assess.

Validate the target list before execution, cap concurrency, apply timeouts, and save raw output alongside the parsed summary. Do not treat a missing ping response as proof that a host is offline.

Prefer purpose-built tools for protocol parsing. Bash should orchestrate them and preserve evidence rather than attempting to parse every complex format itself.`,
		moduleId: 30,
	},
	{
		id: 62,
		title: 'Building Repeatable Security Workflows',
		length: 1260,
		contentMd: `# Building Repeatable Security Workflows

A useful automation script has documented inputs, predictable outputs, safe defaults, and clear failure behavior.

## Workflow checklist

1. Validate configuration and authorization scope
2. Create a uniquely named output directory
3. Record tool versions and start time
4. Collect raw data without overwriting prior runs
5. Normalize and summarize results
6. Record errors and completion status
7. Protect or remove sensitive temporary data

Support a dry-run mode for consequential actions. Review scripts like production code because a small quoting or path error can alter evidence or affect unintended systems.`,
		moduleId: 30,
	},
]

const USERS_TO_COURSES = [
	{ userId: 1, courseId: 1 },
	{ userId: 1, courseId: 2 },
	{ userId: 1, courseId: 3 },
	{ userId: 2, courseId: 1 },
	{ userId: 2, courseId: 3 },
	{ userId: 3, courseId: 2 },
]

const REVIEWS = [
	{
		userIndex: 0,
		courseIndex: 0,
		rating: 5,
		content:
			'Excellent introduction to ethical hacking. The lab setup guide was very practical.',
	},
	{
		userIndex: 1,
		courseIndex: 0,
		rating: 4,
		content:
			'Great course, but some sections could use more real-world examples.',
	},
	{
		userIndex: 0,
		courseIndex: 1,
		rating: 4,
		content:
			'Network defense concepts are well explained. The iptables section was super useful.',
	},
	{
		userIndex: 2,
		courseIndex: 1,
		rating: 2,
		content:
			'A bit too advanced for beginners. The firewall rules section was confusing.',
	},
	{
		userIndex: 0,
		courseIndex: 2,
		rating: 3,
		content:
			'Decent overview of cloud security. I wish it covered more AWS-specific topics.',
	},
	{
		userIndex: 1,
		courseIndex: 2,
		rating: 5,
		content:
			'Cloud security architecture was eye-opening. Highly recommended for anyone moving to the cloud.',
	},
]

const LEARNING_PATHS = [
	{
		title: 'Security Foundations',
		description:
			'Master the fundamentals of ethical hacking and network defense.',
		thumbnail: 'https://picsum.photos/seed/security-foundations/600/400',
		tags: ['ethical-hacking', 'network-defense', 'beginners'],
		timeToComplete: 72000,
	},
	{
		title: 'Cloud Practitioner',
		description:
			'Build a strong foundation in cloud security architecture.',
		thumbnail: 'https://picsum.photos/seed/cloud-practitioner/600/400',
		tags: ['cloud', 'aws', 'azure', 'security'],
		timeToComplete: 43200,
	},
	{
		title: 'Web security for beginners',
		description:
			'Build a practical foundation in web security, common attacks, defenses, and secure development.',
		thumbnail: 'https://picsum.photos/seed/web-security-beginners/600/400',
		tags: ['web-security', 'owasp', 'secure-development', 'beginners'],
		timeToComplete: 79200,
	},
	{
		title: 'Cryptography for beginners',
		description:
			'Learn cryptography fundamentals, put common algorithms into practice, and apply crypto safely in web applications.',
		thumbnail: 'https://picsum.photos/seed/cryptography-beginners/600/400',
		tags: ['cryptography', 'encryption', 'web-security', 'beginners'],
		timeToComplete: 79200,
	},
	{
		title: 'Forensics for beginners',
		description:
			'Learn to preserve digital evidence, analyze file-system artifacts, and investigate memory and network captures.',
		thumbnail: 'https://picsum.photos/seed/forensics-beginners/600/400',
		tags: [
			'digital-forensics',
			'incident-response',
			'wireshark',
			'beginners',
		],
		timeToComplete: 79200,
	},
	{
		title: 'Scripting 101',
		description:
			'Build secure scripting foundations and automate repeatable defensive and authorized testing workflows with Python and Bash.',
		thumbnail: 'https://picsum.photos/seed/security-scripting-101/600/400',
		tags: ['python', 'bash', 'automation', 'security', 'beginners'],
		timeToComplete: 79200,
	},
]

const PATH_COURSES = [
	{ pathIndex: 0, courseId: 1, position: 0 },
	{ pathIndex: 0, courseId: 2, position: 1 },
	{ pathIndex: 1, courseId: 3, position: 0 },
	{ pathIndex: 2, courseId: 4, position: 0 },
	{ pathIndex: 2, courseId: 5, position: 1 },
	{ pathIndex: 2, courseId: 6, position: 2 },
	{ pathIndex: 3, courseId: 7, position: 0 },
	{ pathIndex: 3, courseId: 8, position: 1 },
	{ pathIndex: 3, courseId: 9, position: 2 },
	{ pathIndex: 4, courseId: 10, position: 0 },
	{ pathIndex: 4, courseId: 11, position: 1 },
	{ pathIndex: 4, courseId: 12, position: 2 },
	{ pathIndex: 5, courseId: 13, position: 0 },
	{ pathIndex: 5, courseId: 14, position: 1 },
	{ pathIndex: 5, courseId: 15, position: 2 },
]

const PATH_CHALLENGES = [
	{ pathIndex: 0, challengeIndex: 0, position: 0 },
	{ pathIndex: 0, challengeIndex: 4, position: 1 },
	{ pathIndex: 1, challengeIndex: 2, position: 0 },
]

async function seed() {
	console.log('🌱 Seeding database...')

	await db.execute(sql`
		SET search_path TO cyberspace;

		CREATE OR REPLACE FUNCTION fill_user_lessons()
		RETURNS TRIGGER AS $$
		BEGIN
			INSERT INTO users_to_lessons (user_id, lesson_id, completed)
			SELECT NEW.user_id, l.id, false
			FROM lessons l
			INNER JOIN modules m ON l.module_id = m.id
			WHERE m.course_id = NEW.course_id
			ON CONFLICT DO NOTHING;
			RETURN NEW;
		END;
		$$ LANGUAGE plpgsql;

		CREATE OR REPLACE TRIGGER on_course_enrollment
		AFTER INSERT ON cyberspace.users_to_courses
		FOR EACH ROW EXECUTE FUNCTION fill_user_lessons();
	`)

	console.log('✅ Trigger ready')

	const insertedCategories = await db
		.insert(categories)
		.values(CATEGORIES.map(({ id: _, ...c }) => c))
		.returning()

	console.log(`✅ Inserted ${insertedCategories.length} categories`)

	const categoryIdMap = Object.fromEntries(
		CATEGORIES.map((c, i) => [c.id, insertedCategories[i].id]),
	)

	const insertedUsers = await db
		.insert(users)
		.values(USERS.map(({ id: _, ...u }) => u))
		.returning()

	console.log(`✅ Inserted ${insertedUsers.length} users`)

	const userIdMap = Object.fromEntries(
		USERS.map((u, i) => [u.id, insertedUsers[i].id]),
	)

	await db.insert(orders).values(
		SUBSCRIPTION_ORDERS.map((order) => ({
			...order,
			userId: userIdMap[order.userId],
		})),
	)

	console.log(
		`✅ Inserted ${SUBSCRIPTION_ORDERS.length} paid subscription orders from the last 30 days`,
	)

	const insertedCourses = await db
		.insert(courses)
		.values(
			COURSES.map(({ id: _, ...c }) => ({
				...c,
				categoryId: categoryIdMap[c.categoryId],
			})),
		)
		.returning()

	console.log(`✅ Inserted ${insertedCourses.length} courses`)

	const courseIdMap = Object.fromEntries(
		COURSES.map((c, i) => [c.id, insertedCourses[i].id]),
	)

	const insertedModules = await db
		.insert(modules)
		.values(
			MODULES.map(({ id: _, ...m }) => ({
				...m,
				courseId: courseIdMap[m.courseId],
			})),
		)
		.returning()

	console.log(`✅ Inserted ${insertedModules.length} modules`)

	const moduleIdMap = Object.fromEntries(
		MODULES.map((m, i) => [m.id, insertedModules[i].id]),
	)

	const insertedLessons = await db
		.insert(lessons)
		.values(
			LESSONS.map(({ id: _, ...l }) => ({
				...l,
				moduleId: moduleIdMap[l.moduleId],
			})),
		)
		.returning()

	console.log(`✅ Inserted ${insertedLessons.length} lessons`)

	await db.insert(usersToCourses).values(
		USERS_TO_COURSES.map((utc) => ({
			userId: userIdMap[utc.userId],
			courseId: courseIdMap[utc.courseId],
		})),
	)

	console.log(
		'✅ Inserted user-course enrollments (trigger auto-populated users_to_lessons)',
	)

	await db.insert(reviews).values(
		REVIEWS.map((r) => ({
			userId: userIdMap[r.userIndex + 1],
			courseId: courseIdMap[r.courseIndex + 1],
			rating: r.rating,
			content: r.content,
		})),
	)

	console.log(`✅ Inserted ${REVIEWS.length} reviews`)

	const insertedPaths = await db
		.insert(learningPaths)
		.values(LEARNING_PATHS)
		.returning()

	console.log(`✅ Inserted ${insertedPaths.length} learning paths`)

	await db.insert(pathCourses).values(
		PATH_COURSES.map((pc) => ({
			pathId: insertedPaths[pc.pathIndex].id,
			courseId: courseIdMap[pc.courseId],
			position: pc.position,
		})),
	)

	console.log('✅ Inserted path-course associations')

	// Challenge questions — added to lesson 1 (What is Ethical Hacking?) and lesson 6 (Understanding Firewall Rules)
	const CHALLENGE_QUESTIONS = [
		{
			lessonIndex: 0, // "What is Ethical Hacking?"
			type: 'multiple_choice' as const,
			questionText:
				'What distinguishes an ethical hacker from a malicious attacker?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Ethical hackers have better technical skills',
					isCorrect: false,
				},
				{
					optionText: 'Ethical hackers have explicit authorization',
					isCorrect: true,
				},
				{
					optionText: 'Ethical hackers use different tools',
					isCorrect: false,
				},
				{ optionText: 'Ethical hackers work faster', isCorrect: false },
			],
		},
		{
			lessonIndex: 0,
			type: 'flag' as const,
			questionText:
				'What is the term for the practice of testing systems with authorization to find weaknesses?',
			correctAnswer: 'ethical hacking',
			orderIndex: 1,
			options: [],
		},
		{
			lessonIndex: 1, // "Setting Up Your Lab Environment"
			type: 'flag' as const,
			questionText:
				'You are setting up your lab environment and find a sticky note on the monitor with the text "ZmxhZ3thbHc0eXNfZzR0aDNyXzFuZjBfd2gzbl9zM3R0MW5nX3VwfQ==". Decode this message to find the flag and enter it below.',
			correctAnswer: 'flag{alw4ys_g4th3r_1nf0_wh3n_s3tt1ng_up}',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 5, // "Understanding Firewall Rules" (0-indexed after seed: lesson id 6 but index 5)
			type: 'flag' as const,
			questionText:
				'What is the security principle that says traffic should be denied unless explicitly allowed?',
			correctAnswer: 'default deny',
			orderIndex: 0,
			options: [],
		},
		// --- Course 4: Web Security Fundamentals ---
		{
			lessonIndex: 13, // "From URL to Web Page"
			type: 'multiple_choice' as const,
			questionText:
				'What is the first step a browser takes after a user enters a URL?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Resolve the hostname via DNS',
					isCorrect: true,
				},
				{
					optionText: 'Send an HTTP request',
					isCorrect: false,
				},
				{
					optionText: 'Render the HTML response',
					isCorrect: false,
				},
				{
					optionText: 'Establish a TCP connection',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 14, // "HTTP Requests and Responses"
			type: 'multiple_choice' as const,
			questionText:
				'Which HTTP method should never be used to change server state?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{ optionText: 'GET', isCorrect: true },
				{ optionText: 'POST', isCorrect: false },
				{ optionText: 'PUT', isCorrect: false },
				{ optionText: 'DELETE', isCorrect: false },
			],
		},
		{
			lessonIndex: 15, // "HTTPS and Transport Security"
			type: 'multiple_choice' as const,
			questionText:
				'What does TLS provide beyond encrypting data in transit?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText:
						'Server authentication and integrity verification',
					isCorrect: true,
				},
				{
					optionText: 'Faster page load times',
					isCorrect: false,
				},
				{
					optionText: 'Automatic password generation',
					isCorrect: false,
				},
				{
					optionText: 'Protection against SQL injection',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 16, // "CIA Triad and Attack Surfaces"
			type: 'multiple_choice' as const,
			questionText: 'What does the letter I stand for in the CIA triad?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{ optionText: 'Integrity', isCorrect: true },
				{ optionText: 'Infrastructure', isCorrect: false },
				{ optionText: 'Identity', isCorrect: false },
				{ optionText: 'Injection', isCorrect: false },
			],
		},
		{
			lessonIndex: 17, // "DNS and Web Security"
			type: 'multiple_choice' as const,
			questionText:
				'Which technology validates that DNS responses have not been tampered with?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{ optionText: 'DNSSEC', isCorrect: true },
				{ optionText: 'DDoS protection', isCorrect: false },
				{ optionText: 'Load balancing', isCorrect: false },
				{ optionText: 'Caching', isCorrect: false },
			],
		},
		{
			lessonIndex: 18, // "Web APIs and the REST Model"
			type: 'multiple_choice' as const,
			questionText:
				'What should every API endpoint do before processing input?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Validate input and enforce authorization',
					isCorrect: true,
				},
				{
					optionText: 'Log the request to a file',
					isCorrect: false,
				},
				{
					optionText: 'Convert all data to XML',
					isCorrect: false,
				},
				{
					optionText: 'Send a confirmation email',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 19, // "The Same-Origin Policy"
			type: 'flag' as const,
			questionText:
				'What three components define a web origin? (answer as three words separated by spaces, e.g. "word1 word2 word3")',
			correctAnswer: 'scheme hostname port',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 20, // "Security Headers"
			type: 'multiple_choice' as const,
			questionText:
				'Which HTTP header controls which sources the browser may load scripts and styles from?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Content-Security-Policy',
					isCorrect: true,
				},
				{
					optionText: 'Strict-Transport-Security',
					isCorrect: false,
				},
				{
					optionText: 'X-Frame-Options',
					isCorrect: false,
				},
				{
					optionText: 'Referrer-Policy',
					isCorrect: false,
				},
			],
		},
		// --- Course 5: Hands-On Web Attacks & Defenses ---
		{
			lessonIndex: 25, // "SQL Injection Explained"
			type: 'multiple_choice' as const,
			questionText: 'What is the primary defense against SQL injection?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Parameterized queries',
					isCorrect: true,
				},
				{
					optionText: 'Input length limits',
					isCorrect: false,
				},
				{
					optionText: 'Base64 encoding',
					isCorrect: false,
				},
				{
					optionText: 'HTTPS encryption',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 26, // "Preventing SQL Injection"
			type: 'flag' as const,
			questionText:
				'What principle dictates that a database account should have only the permissions it requires? (two words)',
			correctAnswer: 'least privilege',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 27, // "Cross-Site Scripting"
			type: 'multiple_choice' as const,
			questionText:
				'Which cookie attribute prevents client-side JavaScript from accessing the cookie?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{ optionText: 'HttpOnly', isCorrect: true },
				{ optionText: 'Secure', isCorrect: false },
				{ optionText: 'SameSite', isCorrect: false },
				{ optionText: 'Domain', isCorrect: false },
			],
		},
		{
			lessonIndex: 28, // "CSRF and Layered Defenses"
			type: 'multiple_choice' as const,
			questionText:
				'What is a standard defense against cross-site request forgery?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Unpredictable anti-CSRF tokens',
					isCorrect: true,
				},
				{
					optionText: 'Disabling JavaScript',
					isCorrect: false,
				},
				{
					optionText: 'Using only GET requests',
					isCorrect: false,
				},
				{
					optionText: 'Shortening the URL',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 21, // "Command Injection"
			type: 'multiple_choice' as const,
			questionText:
				'What is the most effective way to prevent command injection?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Avoid passing user input to the shell',
					isCorrect: true,
				},
				{
					optionText: 'Use longer command strings',
					isCorrect: false,
				},
				{
					optionText: 'Block all network traffic',
					isCorrect: false,
				},
				{
					optionText: 'Enable verbose logging',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 22, // "NoSQL Injection"
			type: 'flag' as const,
			questionText:
				'What MongoDB operator can be injected to bypass authentication by matching any non-null value? (include the $ sign)',
			correctAnswer: '$ne',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 23, // "Server-Side Request Forgery (SSRF)"
			type: 'multiple_choice' as const,
			questionText: 'What does SSRF stand for?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Server-Side Request Forgery',
					isCorrect: true,
				},
				{
					optionText: 'Secure Socket Relay Function',
					isCorrect: false,
				},
				{
					optionText: 'Server State Recovery Framework',
					isCorrect: false,
				},
				{
					optionText: 'System Security Review Form',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 24, // "XXE Attacks"
			type: 'multiple_choice' as const,
			questionText:
				'What is the most reliable defense against XXE attacks?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText:
						'Disable external entity processing in the XML parser',
					isCorrect: true,
				},
				{
					optionText: 'Use longer XML tag names',
					isCorrect: false,
				},
				{
					optionText: 'Validate XML against a DTD',
					isCorrect: false,
				},
				{
					optionText: 'Compress the XML payload',
					isCorrect: false,
				},
			],
		},
		// --- Course 6: Secure Web Development Practices ---
		{
			lessonIndex: 29, // "Authentication Done Safely"
			type: 'multiple_choice' as const,
			questionText: 'What should be used to store passwords securely?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText:
						'A dedicated password-hashing function with a salt',
					isCorrect: true,
				},
				{
					optionText: 'Reversible encryption with a server key',
					isCorrect: false,
				},
				{
					optionText: 'A fast hash like SHA-256 without salt',
					isCorrect: false,
				},
				{
					optionText: 'Plaintext and protect the database',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 30, // "Secure Session Management"
			type: 'multiple_choice' as const,
			questionText: 'When should a session identifier be regenerated?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'After login and privilege changes',
					isCorrect: true,
				},
				{
					optionText: 'Every time a page is loaded',
					isCorrect: false,
				},
				{
					optionText: 'Only when the user logs out',
					isCorrect: false,
				},
				{
					optionText: 'Never, the original ID must stay the same',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 31, // "Input Validation and Output Encoding"
			type: 'flag' as const,
			questionText:
				'What process prevents data from becoming executable syntax in its destination context? (two words)',
			correctAnswer: 'output encoding',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 32, // "OWASP Top 10 in Practice"
			type: 'multiple_choice' as const,
			questionText: 'What is the main purpose of the OWASP Top 10?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Raise awareness of common web risks',
					isCorrect: true,
				},
				{
					optionText: 'Provide a complete security architecture',
					isCorrect: false,
				},
				{
					optionText: 'Replace threat modeling',
					isCorrect: false,
				},
				{
					optionText: 'Certify applications as secure',
					isCorrect: false,
				},
			],
		},
		// --- Course 7: Cryptography Basics ---
		{
			lessonIndex: 33, // "What Encryption Provides"
			type: 'multiple_choice' as const,
			questionText: 'What is the primary security goal of encryption?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Protect confidentiality',
					isCorrect: true,
				},
				{
					optionText: 'Guarantee availability',
					isCorrect: false,
				},
				{
					optionText: 'Ensure non-repudiation',
					isCorrect: false,
				},
				{
					optionText: 'Authenticate the sender',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 34, // "Symmetric and Asymmetric Cryptography"
			type: 'multiple_choice' as const,
			questionText:
				'Which type of cryptography uses a public and private key pair?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Asymmetric cryptography',
					isCorrect: true,
				},
				{
					optionText: 'Symmetric cryptography',
					isCorrect: false,
				},
				{
					optionText: 'Hash functions',
					isCorrect: false,
				},
				{
					optionText: 'Steganography',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 35, // "Hash Functions and Passwords"
			type: 'multiple_choice' as const,
			questionText:
				'What property must a secure cryptographic hash provide?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Resistance to finding collisions',
					isCorrect: true,
				},
				{
					optionText: 'Reversibility with a key',
					isCorrect: false,
				},
				{
					optionText: 'Variable-length output',
					isCorrect: false,
				},
				{
					optionText: 'Compression of large files',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 36, // "Integrity, Authenticity, and Trust"
			type: 'flag' as const,
			questionText:
				'What cryptographic primitive proves integrity and authenticity between parties that share a secret? (abbreviation)',
			correctAnswer: 'MAC',
			orderIndex: 0,
			options: [],
		},
		// --- Course 8: Cryptographic Algorithms in Practice ---
		{
			lessonIndex: 37, // "AES and Authenticated Encryption"
			type: 'multiple_choice' as const,
			questionText:
				'Which AES mode provides both encryption and integrity verification?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'AES-GCM',
					isCorrect: true,
				},
				{
					optionText: 'AES-ECB',
					isCorrect: false,
				},
				{
					optionText: 'AES-CBC',
					isCorrect: false,
				},
				{
					optionText: 'AES-CTR',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 38, // "RSA and Safe Key Usage"
			type: 'multiple_choice' as const,
			questionText:
				'Which padding scheme should be used with RSA for encryption?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{ optionText: 'OAEP', isCorrect: true },
				{ optionText: 'PKCS#1 v1.5', isCorrect: false },
				{ optionText: 'PSS', isCorrect: false },
				{ optionText: 'Zero padding', isCorrect: false },
			],
		},
		{
			lessonIndex: 39, // "SHA and Message Digests"
			type: 'flag' as const,
			questionText:
				'What SHA variant is considered the minimum secure choice for collision-sensitive applications today? (e.g. SHA-X)',
			correctAnswer: 'SHA-256',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 40, // "Digital Signatures"
			type: 'multiple_choice' as const,
			questionText:
				'What does a digital signature provide beyond what a hash alone offers?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Evidence of the signer identity',
					isCorrect: true,
				},
				{
					optionText: 'Faster computation',
					isCorrect: false,
				},
				{
					optionText: 'Data compression',
					isCorrect: false,
				},
				{
					optionText: 'Larger digest size',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 41, // "Certificates and Public Key Infrastructure"
			type: 'multiple_choice' as const,
			questionText:
				'What does a TLS certificate primarily bind a public key to?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'A domain name or subject identity',
					isCorrect: true,
				},
				{
					optionText: 'An IP address only',
					isCorrect: false,
				},
				{
					optionText: 'The server operating system',
					isCorrect: false,
				},
				{
					optionText: 'A database connection string',
					isCorrect: false,
				},
			],
		},
		// --- Course 9: Applied Crypto for Web & Apps ---
		{
			lessonIndex: 42, // "TLS for Web Applications"
			type: 'multiple_choice' as const,
			questionText: 'What should never be disabled in a TLS client?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'Certificate verification',
					isCorrect: true,
				},
				{
					optionText: 'Session resumption',
					isCorrect: false,
				},
				{
					optionText: 'HTTP/2 support',
					isCorrect: false,
				},
				{
					optionText: 'Cipher suite negotiation',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 43, // "JWT Signing and Validation"
			type: 'flag' as const,
			questionText:
				'What claim in a JWT should be checked to confirm the token has not expired? (three-letter abbreviation)',
			correctAnswer: 'exp',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 44, // "Password Hashing with bcrypt"
			type: 'multiple_choice' as const,
			questionText:
				'What does bcrypt automatically incorporate into each password hash?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'A unique salt and configurable cost factor',
					isCorrect: true,
				},
				{
					optionText: 'A hard-coded encryption key',
					isCorrect: false,
				},
				{
					optionText: 'The username as additional input',
					isCorrect: false,
				},
				{
					optionText: 'A reversible cipher mode',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 45, // "Common Cryptographic Mistakes"
			type: 'multiple_choice' as const,
			questionText:
				'Why is reusing a nonce with the same AES-GCM key catastrophic?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText:
						'It can break the encryption and forge messages',
					isCorrect: true,
				},
				{
					optionText: 'It slows down the algorithm',
					isCorrect: false,
				},
				{
					optionText: 'It increases the output size',
					isCorrect: false,
				},
				{
					optionText: 'It exposes the private key',
					isCorrect: false,
				},
			],
		},
		// --- Course 10: Introduction to Digital Forensics ---
		{
			lessonIndex: 46, // "What Is Digital Forensics?"
			type: 'multiple_choice' as const,
			questionText: 'What is the primary goal of digital forensics?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText:
						'Preserve, examine, and report evidence using repeatable methods',
					isCorrect: true,
				},
				{
					optionText: 'Recover all deleted files from a disk',
					isCorrect: false,
				},
				{
					optionText: 'Identify every user on a network',
					isCorrect: false,
				},
				{
					optionText: 'Prevent future attacks in real time',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 47, // "Types and Sources of Evidence"
			type: 'multiple_choice' as const,
			questionText:
				'Which type of evidence is most volatile and easily lost?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText: 'RAM and active network connections',
					isCorrect: true,
				},
				{
					optionText: 'Files stored on a hard drive',
					isCorrect: false,
				},
				{
					optionText: 'Backup tapes in a safe',
					isCorrect: false,
				},
				{
					optionText: 'Optical media in a drive bay',
					isCorrect: false,
				},
			],
		},
		{
			lessonIndex: 48, // "The Investigation Lifecycle"
			type: 'flag' as const,
			questionText:
				'What is the first phase of a forensic investigation after preparation? (one word)',
			correctAnswer: 'identification',
			orderIndex: 0,
			options: [],
		},
		{
			lessonIndex: 49, // "Chain of Custody and Evidence Integrity"
			type: 'multiple_choice' as const,
			questionText:
				'What does chain of custody primarily ensure about evidence?',
			correctAnswer: null,
			orderIndex: 0,
			options: [
				{
					optionText:
						'That it has not been substituted or altered without documentation',
					isCorrect: true,
				},
				{
					optionText: 'That it is stored in a fireproof safe',
					isCorrect: false,
				},
				{
					optionText: 'That it is encrypted at rest',
					isCorrect: false,
				},
				{
					optionText: 'That it is backed up to the cloud',
					isCorrect: false,
				},
			],
		},
	]

	for (const cq of CHALLENGE_QUESTIONS) {
		const lessonId = insertedLessons[cq.lessonIndex].id

		const [createdQuestion] = await db
			.insert(challengeQuestions)
			.values({
				lessonId,
				questionText: cq.questionText,
				type: cq.type,
				correctAnswer: cq.correctAnswer,
				orderIndex: cq.orderIndex,
			})
			.returning({ id: challengeQuestions.id })

		if (cq.options.length > 0) {
			await db.insert(challengeOptions).values(
				cq.options.map((opt, i) => ({
					questionId: createdQuestion.id,
					optionText: opt.optionText,
					isCorrect: opt.isCorrect,
					orderIndex: i,
				})),
			)
		}
	}

	console.log('✅ Inserted challenge questions')

	// Standalone challenges (CTF-style)
	const CHALLENGES = [
		{
			name: 'SQL Injection Basics',
			description:
				'Find the flag by exploiting a SQL injection vulnerability in the login form. The database contains a secret table with the flag.',
			flag: 'flag{un1on_s3l3ct_1s_p0w3rful}',
			difficulty: 'easy',
			category: 'web',
			points: 100,
			tagNames: ['sql-injection', 'web-exploitation'],
		},
		{
			name: 'Packet Snoop',
			description:
				'A suspicious pcap file was captured on the network. Find the flag hidden in the network traffic.',
			flag: 'flag{p4ck3t_4n4lys1s_1s_k3y}',
			difficulty: 'easy',
			category: 'network',
			points: 100,
			tagNames: ['pcap', 'traffic-analysis'],
		},
		{
			name: "Caesar's Secret",
			description:
				'We intercepted an encrypted message: "fdjlv{ohwv_ghfubsw_whd}". It looks like a classical cipher. Can you decode it?',
			flag: 'flag{lets_decrypt_tea}',
			difficulty: 'easy',
			category: 'crypto',
			points: 100,
			tagNames: ['caesar-cipher', 'classical'],
		},
		{
			name: 'Hidden in Plain Sight',
			description:
				'We found an image with some suspicious bytes at the end. Check the file and extract the secret message.',
			flag: 'flag{st3g0_is_fun}',
			difficulty: 'medium',
			category: 'forensics',
			points: 200,
			tagNames: ['steganography', 'file-analysis'],
		},
		{
			name: 'Buffer Overflow 101',
			description:
				'A simple program has a buffer overflow vulnerability. Overflow the buffer to call the `win` function and get the flag.',
			flag: 'flag{0v3rfl0w_th3_buff3r}',
			difficulty: 'medium',
			category: 'binary',
			points: 250,
			tagNames: ['buffer-overflow', 'pwntools'],
		},
		{
			name: 'Social Media Secrets',
			description:
				'Our target posted a photo on social media. Use OSINT techniques to find the flag hidden in their digital footprint.',
			flag: 'flag{0s1nt_1s_publ1c_1nf0}',
			difficulty: 'easy',
			category: 'osint',
			points: 100,
			tagNames: ['social-media', 'digital-footprint'],
		},
		{
			name: 'XSS Injection',
			description:
				'A comment form on the website is vulnerable to XSS. Bypass the sanitization to steal the admin cookie and get the flag.',
			flag: 'flag{cr0ss_s1t3_scr1pt1ng}',
			difficulty: 'medium',
			category: 'web',
			points: 200,
			tagNames: ['xss', 'web-exploitation'],
		},
		{
			name: 'ARP Poisoning',
			description:
				'An attacker on the local network is performing ARP spoofing. Analyze the traffic and find the intercepted flag.',
			flag: 'flag{4rp_sp00f_4tt4ck}',
			difficulty: 'medium',
			category: 'network',
			points: 200,
			tagNames: ['arp', 'mitm'],
		},
		{
			name: 'RSA Decryption',
			description:
				'We have an RSA encrypted message with n=77, e=7, ciphertext=15. Factor n and decrypt the message.',
			flag: 'flag{rs4_1s_n0t_s3cur3}',
			difficulty: 'hard',
			category: 'crypto',
			points: 350,
			tagNames: ['rsa', 'asymmetric'],
		},
		{
			name: 'Memory Dump Analysis',
			description:
				'A memory dump from a compromised machine was captured. Find the flag that was in the process memory.',
			flag: 'flag{m3m0ry_f0r3ns1cs}',
			difficulty: 'hard',
			category: 'forensics',
			points: 300,
			tagNames: ['memory-analysis', 'volatility'],
		},
		{
			name: 'Return-Oriented Programming',
			description:
				'ASLR and NX are enabled. Use ROP to bypass these protections and get a shell. The flag is in /root/flag.txt.',
			flag: 'flag{r0p_ch41n_m4st3r}',
			difficulty: 'insane',
			category: 'binary',
			points: 500,
			tagNames: ['rop', 'aslr-bypass'],
		},
		{
			name: 'GeoINT Challenge',
			description:
				'A photo was taken from a rooftop. Identify the city and landmark using visual clues to get the flag.',
			flag: 'flag{g30_sp4t14l_1nt3l}',
			difficulty: 'medium',
			category: 'osint',
			points: 200,
			tagNames: ['geolocation', 'visual-osint'],
		},
	]

	type QuizQuestionSeed = {
		questionText: string
		options: [string, string, string, string]
		correctIndex: number
	}

	const CHALLENGE_QUIZ_BANKS: Record<string, QuizQuestionSeed[]> = {
		web: [
			{
				questionText:
					'What is the primary defense against SQL injection?',
				options: [
					'Parameterized queries',
					'Base64 encoding',
					'Longer URLs',
					'Client-side validation',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Which control most directly prevents untrusted text from becoming HTML or script?',
				options: [
					'Context-aware output encoding',
					'DNS filtering',
					'Disk encryption',
					'Port forwarding',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What does the HttpOnly cookie attribute help prevent?',
				options: [
					'JavaScript reading the cookie',
					'All CSRF attacks',
					'Password guessing',
					'TLS downgrade',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Which HTTP method should not perform a state-changing action?',
				options: ['GET', 'POST', 'PUT', 'DELETE'],
				correctIndex: 0,
			},
			{
				questionText:
					'Which mechanism is a standard defense against CSRF?',
				options: [
					'Unpredictable anti-CSRF tokens',
					'HTML comments',
					'Disabling CSS',
					'Changing DNS servers',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What is the safest approach when rich HTML input is required?',
				options: [
					'Sanitize with a maintained allowlist-based library',
					'Remove only script tags',
					'Trust authenticated users',
					'Encode the value with Base64',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What does a restrictive Content Security Policy provide?',
				options: [
					'Defense in depth against script injection',
					'Database encryption',
					'User authentication',
					'Automatic input validation',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Where must authorization checks be enforced?',
				options: [
					'On the server for every protected action',
					'Only in the navigation menu',
					'Only in client-side JavaScript',
					'Only on the login page',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Why are generic login errors useful?',
				options: [
					'They reduce account enumeration',
					'They encrypt passwords',
					'They create session tokens',
					'They patch dependencies',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What is an appropriate scope for web security testing?',
				options: [
					'Systems you own or have explicit permission to test',
					'Any public website',
					'Any site without a warning banner',
					'Only systems with HTTP enabled',
				],
				correctIndex: 0,
			},
		],
		network: [
			{
				questionText:
					'What information does a TCP SYN packet normally begin?',
				options: [
					'A TCP connection handshake',
					'A DNS zone transfer',
					'File encryption',
					'An ARP cache deletion',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does an open TCP port indicate?',
				options: [
					'A service accepted the connection attempt',
					'The service is vulnerable',
					'The host has no firewall',
					'The user is an administrator',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Which protocol maps IPv4 addresses to local network MAC addresses?',
				options: ['ARP', 'HTTP', 'TLS', 'SMTP'],
				correctIndex: 0,
			},
			{
				questionText: 'What is a key sign of ARP spoofing?',
				options: [
					'Unexpected MAC address changes for known IPs',
					'A larger web page',
					'Expired file timestamps',
					'A strong password hash',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Which tool is designed to inspect packet captures interactively?',
				options: ['Wireshark', 'bcrypt', 'SQLite', 'Git'],
				correctIndex: 0,
			},
			{
				questionText: 'Why should a scanner use timeouts?',
				options: [
					'To avoid waiting indefinitely for responses',
					'To encrypt every packet',
					'To change the target address',
					'To disable logging',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What is the principle of least privilege?',
				options: [
					'Grant only the access required for a task',
					'Grant every user administrator access',
					'Block all audit logs',
					'Reuse one account everywhere',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What can packet metadata reveal when payloads are encrypted?',
				options: [
					'Endpoints, timing, and protocol behavior',
					'Every plaintext password',
					'The server private key',
					'Deleted disk sectors',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What should be recorded before authorized network scanning?',
				options: [
					'Targets, scope, timing, and permission',
					'Only the final open ports',
					'The operator password',
					'Unrelated user files',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does a firewall default-deny policy mean?',
				options: [
					'Traffic is blocked unless explicitly allowed',
					'All traffic is logged but allowed',
					'Only DNS is blocked',
					'Every internal host is trusted',
				],
				correctIndex: 0,
			},
		],
		crypto: [
			{
				questionText: 'What is the main purpose of encryption?',
				options: [
					'Protect confidentiality',
					'Guarantee availability',
					'Compress files',
					'Resolve domain names',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does symmetric encryption use?',
				options: [
					'The same secret key for encryption and decryption',
					'No key',
					'Only a public key',
					'A password stored in plaintext',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Which algorithm is a modern symmetric block cipher?',
				options: ['AES', 'RSA', 'SHA-256', 'DNSSEC'],
				correctIndex: 0,
			},
			{
				questionText:
					'Which RSA padding scheme is intended for encryption?',
				options: ['OAEP', 'ECB', 'CRC32', 'Base64'],
				correctIndex: 0,
			},
			{
				questionText:
					'What property should a cryptographic hash resist?',
				options: [
					'Finding two inputs with the same digest',
					'Being computed on large files',
					'Producing fixed-size output',
					'Using binary input',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Why is SHA-1 unsuitable for collision-sensitive uses?',
				options: [
					'Practical collision attacks exist',
					'It requires a private key',
					'It cannot hash text',
					'It always produces random output',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What does a digital signature primarily provide?',
				options: [
					'Integrity and evidence of origin',
					'Message compression',
					'Anonymous browsing',
					'Disk recovery',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What must be unique when using AES-GCM with one key?',
				options: [
					'The nonce',
					'The file extension',
					'The username',
					'The TCP port',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What should protect stored passwords?',
				options: [
					'A dedicated password-hashing function with salts',
					'Reversible Base64 encoding',
					'A fast unsalted hash',
					'A shared plaintext file',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Why should applications use established crypto libraries?',
				options: [
					'Secure cryptography is easy to implement incorrectly',
					'Libraries remove the need for keys',
					'Custom ciphers cannot process bytes',
					'Libraries make encryption unnecessary',
				],
				correctIndex: 0,
			},
		],
		forensics: [
			{
				questionText:
					'What should an examiner analyze whenever practical?',
				options: [
					'A verified working copy',
					'The only original evidence',
					'An undocumented export',
					'A randomly modified file',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does chain of custody document?',
				options: [
					'Who handled evidence and when',
					'Only the evidence hash',
					'The suspect password',
					'The network topology',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Why calculate a hash during acquisition?',
				options: [
					'To verify evidence integrity',
					'To decrypt the disk',
					'To identify every user',
					'To increase storage capacity',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Which evidence is most volatile?',
				options: [
					'RAM contents',
					'A powered-off optical disc',
					'A printed report',
					'A sealed backup tape',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What may happen when a file is deleted?',
				options: [
					'Its storage may be marked reusable while bytes remain',
					'Every byte is always overwritten immediately',
					'The disk is automatically encrypted',
					'Its metadata becomes a TLS certificate',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What is the NTFS Master File Table?',
				options: [
					'A collection of file-system records',
					'A browser cookie database',
					'A packet capture format',
					'A password algorithm',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Why normalize timestamps during timeline analysis?',
				options: [
					'Sources may use different time zones or clocks',
					'To remove all metadata',
					'To encrypt log files',
					'To change file ownership',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What can browser artifacts include?',
				options: [
					'History, downloads, cache, and cookies',
					'Only RAM pages',
					'Only firewall rules',
					'Only certificate private keys',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What should a forensic report separate clearly?',
				options: [
					'Observed facts and analyst interpretation',
					'File names and extensions',
					'Users and timestamps',
					'Tools and versions',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Why record forensic tool versions?',
				options: [
					'To support repeatability and explain behavior',
					'To make evidence writable',
					'To bypass access control',
					'To avoid hashing evidence',
				],
				correctIndex: 0,
			},
		],
		binary: [
			{
				questionText: 'What is a stack buffer overflow?',
				options: [
					'Writing beyond a stack buffer boundary',
					'Encrypting a stack frame',
					'Compressing a binary',
					'Resolving a hostname',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does NX memory protection aim to prevent?',
				options: [
					'Executing code from non-executable data pages',
					'Reading all process memory',
					'Opening network sockets',
					'Using shared libraries',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does ASLR randomize?',
				options: [
					'Memory layout locations',
					'Source-code indentation',
					'Packet checksums',
					'Password length',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What is return-oriented programming?',
				options: [
					'Chaining existing instruction sequences',
					'Writing a new encryption algorithm',
					'Recovering deleted files',
					'Parsing HTTP cookies',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What is a debugger used for?',
				options: [
					'Inspecting program execution and state',
					'Issuing TLS certificates',
					'Filtering email',
					'Managing DNS records',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does a stack canary help detect?',
				options: [
					'Stack corruption before a function returns',
					'ARP spoofing',
					'Weak certificate chains',
					'Deleted browser history',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Why identify the target architecture first?',
				options: [
					'Instruction set and calling conventions affect analysis',
					'It reveals every password',
					'It disables memory protections',
					'It removes the need for authorization',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What is a function calling convention?',
				options: [
					'Rules for arguments, returns, and register usage',
					'A disk partition format',
					'A web authentication method',
					'A packet filtering rule',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'What should happen before testing a binary exploit?',
				options: [
					'Confirm authorization and use an isolated lab',
					'Run it on a public server',
					'Disable all logging',
					'Upload it to unrelated systems',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Why document a crash input?',
				options: [
					'To reproduce and diagnose the failure',
					'To hide the affected version',
					'To erase the stack',
					'To change the CPU architecture',
				],
				correctIndex: 0,
			},
		],
		osint: [
			{
				questionText: 'What is OSINT?',
				options: [
					'Intelligence derived from publicly available sources',
					'Unauthorized private database access',
					'A password-cracking algorithm',
					'A disk encryption mode',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Why should an investigator preserve source URLs and timestamps?',
				options: [
					'Online content can change or disappear',
					'URLs contain encryption keys',
					'Timestamps always prove identity',
					'Browsers cannot save pages',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does corroboration mean in OSINT?',
				options: [
					'Confirming a claim with independent evidence',
					'Repeating one source many times',
					'Removing contradictory facts',
					'Publishing personal data',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Which image detail may assist geolocation?',
				options: [
					'Signs, landmarks, terrain, and shadows',
					'Only the filename',
					'Only image dimensions',
					'Only compression level',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What can EXIF metadata contain?',
				options: [
					'Camera, time, and sometimes location data',
					'Every website password',
					'A full packet capture',
					'Database permissions',
				],
				correctIndex: 0,
			},
			{
				questionText: 'Why should visual clues be cross-checked?',
				options: [
					'Similar-looking places and outdated imagery can mislead',
					'Images never contain metadata',
					'Maps cannot show roads',
					'Search engines always agree',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What is a responsible OSINT practice?',
				options: [
					'Collect only what is necessary for an authorized purpose',
					'Publish unrelated personal details',
					'Contact every person discovered',
					'Bypass private account controls',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What does reverse image search help identify?',
				options: [
					'Other appearances or sources of an image',
					'Encrypted file contents',
					'Open TCP ports',
					'RAM processes',
				],
				correctIndex: 0,
			},
			{
				questionText:
					'Why distinguish event time from publication time?',
				options: [
					'A post may describe an earlier event',
					'They are always identical',
					'Publication time is encrypted',
					'Event time cannot be estimated',
				],
				correctIndex: 0,
			},
			{
				questionText: 'What strengthens a geolocation conclusion?',
				options: [
					'Several independent clues that agree',
					'One ambiguous object',
					'A guessed filename',
					'An unverified repost',
				],
				correctIndex: 0,
			},
		],
	}

	// Insert tags
	const allTagNames = [...new Set(CHALLENGES.flatMap((c) => c.tagNames))]
	const insertedTags = await db
		.insert(tags)
		.values(allTagNames.map((name) => ({ name })))
		.onConflictDoNothing()
		.returning()

	console.log(`✅ Inserted ${insertedTags.length} tags`)

	const tagMap = Object.fromEntries(insertedTags.map((t) => [t.name, t.id]))

	// Insert challenges
	const insertedChallenges = await db
		.insert(challenges)
		.values(CHALLENGES.map(({ tagNames: _, ...c }) => c))
		.returning()

	console.log(`✅ Inserted ${insertedChallenges.length} challenges`)

	for (const [challengeIndex, challenge] of insertedChallenges.entries()) {
		const quiz = CHALLENGE_QUIZ_BANKS[CHALLENGES[challengeIndex].category]
		if (!quiz || quiz.length !== 10) {
			throw new Error(
				`Challenge ${CHALLENGES[challengeIndex].name} must have exactly 10 quiz questions`,
			)
		}

		for (const [questionIndex, question] of quiz.entries()) {
			const [insertedQuestion] = await db
				.insert(challengeQuizQuestions)
				.values({
					challengeId: challenge.id,
					questionText: question.questionText,
					orderIndex: questionIndex,
				})
				.returning({ id: challengeQuizQuestions.id })

			const rotation =
				(challengeIndex + questionIndex) % question.options.length
			const rotatedOptions = question.options.map(
				(_, optionIndex) =>
					question.options[
						(optionIndex + rotation) % question.options.length
					],
			)
			const correctOptionIndex =
				(question.correctIndex - rotation + question.options.length) %
				question.options.length

			await db.insert(challengeQuizOptions).values(
				rotatedOptions.map((optionText, optionIndex) => ({
					questionId: insertedQuestion.id,
					optionText,
					isCorrect: optionIndex === correctOptionIndex,
					orderIndex: optionIndex,
				})),
			)
		}
	}

	console.log('✅ Inserted 10 quiz questions for each challenge')

	// Insert challenge-tag associations
	const challengeTagValues = insertedChallenges.flatMap((ch, i) =>
		CHALLENGES[i].tagNames
			.filter((tn) => tagMap[tn])
			.map((tn) => ({
				challengeId: ch.id,
				tagId: tagMap[tn],
			})),
	)

	if (challengeTagValues.length > 0) {
		await db.insert(challengeTags).values(challengeTagValues)
	}

	console.log('✅ Inserted challenge-tag associations')

	await db.insert(pathChallenges).values(
		PATH_CHALLENGES.map((pch) => ({
			pathId: insertedPaths[pch.pathIndex].id,
			challengeId: insertedChallenges[pch.challengeIndex].id,
			position: pch.position,
		})),
	)

	console.log('✅ Inserted path-challenge associations')

	// Seed some user_challenges for solve counts
	const CHALLENGE_SOLVES = [
		{ userIndex: 0, challengeIndex: 0 }, // alice solved "SQL Injection Basics"
		{ userIndex: 0, challengeIndex: 2 }, // alice solved "Caesar's Secret"
		{ userIndex: 0, challengeIndex: 5 }, // alice solved "Social Media Secrets"
		{ userIndex: 1, challengeIndex: 0 }, // bob solved "SQL Injection Basics"
		{ userIndex: 2, challengeIndex: 0 }, // carol solved "SQL Injection Basics"
		{ userIndex: 2, challengeIndex: 2 }, // carol solved "Caesar's Secret"
	]

	for (const solve of CHALLENGE_SOLVES) {
		await db
			.insert(userChallenges)
			.values({
				userId: userIdMap[solve.userIndex + 1],
				challengeId: insertedChallenges[solve.challengeIndex].id,
			})
			.onConflictDoNothing()
	}

	console.log('✅ Inserted challenge solves')

	// Award achievement points to users who solved challenges
	await db.execute(sql`
		UPDATE users u
		SET achievement_points = (
			SELECT COALESCE(SUM(c.points), 0)
			FROM user_challenges uc
			INNER JOIN challenges c ON c.id = uc.challenge_id
			WHERE uc.user_id = u.id
		)
	`)

	console.log('✅ Updated achievement points')

	console.log('🎉 Seeding complete!')
}

seed()
	.catch((e) => {
		console.error('❌ Seed failed:', e)
		process.exit(1)
	})
	.finally(() => process.exit(0))
