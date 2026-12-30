/* Author: Jeyaseelan B */

/**
 * The one place personal information lives.
 *
 * Before this file the same facts were typed into five or six components
 * each: the name sat in Hero, Header and Footer, the nav list in Header and
 * Footer, the email and phone in Contact and in the WhatsApp social link.
 * Every one of those was a place to miss when a fact changed — and one had
 * already drifted (see `GITHUB_URL` below).
 *
 * Nothing in here is inferred. Every value is either something supplied
 * directly or something already present in the repository.
 */
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import type { IconType } from 'react-icons';

/* ── deployment ────────────────────────────────────────────────────────── */

/**
 * The public origin, used to build the absolute canonical and Open Graph URLs
 * in app/layout.tsx and the entries in app/sitemap.ts. Crawlers ignore
 * relative URLs in those places, so this has to be the real address.
 *
 * NEXT_PUBLIC_SITE_URL overrides it, which is how to set it per environment
 * without editing source; the fallback is the Netlify default for this repo.
 * Point it at the custom domain once there is one — a wrong value here does
 * not break the build, it just publishes canonical tags for an address that
 * is not the site.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://jeyaseelan-b.netlify.app';

/* ── experience ────────────────────────────────────────────────────────── */

/**
 * The employment history, and the arithmetic the rest of the site quotes from
 * it.
 *
 * This block sits above `PERSON` rather than at the foot of the file because
 * `PERSON.experience` is now derived from it. The duration used to be typed
 * out as the string "2 Years 10 Months" in three places — here, the hero and
 * the About paragraph — which meant it was wrong by one month roughly as often
 * as it was right, and nothing in the repository could tell you so.
 */

/** Dates are `YYYY-MM`. Nobody quotes a start day, and a day would only
    invite a precision this data does not have. */
export type MonthStamp = `${number}-${number}`;

export interface Experience {
  /** Stable key — used for React keys and for the panel's DOM id. */
  id: string;
  company: string;
  designation: string;
  startDate: MonthStamp;
  /** `null` means the role is still running; `current` has to agree. */
  endDate: MonthStamp | null;
  location: string;
  responsibilities: string[];
  technologies: string[];
  companyLogo?: string;
  current: boolean;
}

export const EXPERIENCE: Experience[] = [
  {
    id: 'oasys',
    company: 'OASYS Cybernetics Pvt. Ltd.',
    designation: 'Software Engineer',
    startDate: '2025-11',
    endDate: null,
    location: 'Chennai, India',
    current: true,
    responsibilities: [
      'Enterprise web application development across procurement, ERP and supplier management modules.',
      'Built product surfaces in Next.js and TypeScript against a shared SCSS token layer.',
      'Integrated REST APIs with Axios and handled dynamic data rendering.',
      'Implemented JWT authentication and role-based access control.',
      'Developed reusable UI components for scalable module architecture.',
      'Implemented responsive interfaces and complex form validation flows.',
      'Optimized UI performance by reducing unnecessary re-renders.',
    ],
    technologies: ['Next.js', 'React.js', 'TypeScript', 'JavaScript', 'SCSS', 'REST API', 'Git'],
  },
  {
    id: 'svj',
    company: 'SVJ Technologies',
    designation: 'Frontend Developer',
    startDate: '2024-03',
    endDate: '2025-10',
    location: 'Tenkasi, India',
    current: false,
    responsibilities: [
      'React.js application development with JavaScript and TypeScript.',
      'Built responsive user interfaces across phone, tablet and desktop widths.',
      'Built reusable frontend components and implemented application routing.',
      'Integrated REST APIs using Axios and the Fetch API.',
      'Used Redux Toolkit for predictable application state.',
      'Application maintenance and debugging against live issues.',
      'Built dashboards with search and filtering.',
    ],
    technologies: ['React.js', 'JavaScript', 'Redux', 'HTML5', 'CSS3', 'REST API'],
  },
];

/**
 * The month the statically exported HTML is rendered against.
 *
 * A running role has no end date, so its length depends on today — and "today"
 * is two different days for a static export: the day it was built, and the day
 * someone opens it. Reading the real clock at module scope would therefore
 * produce one string on the server and a different one in the browser, and
 * React would tear the hero and the About paragraph apart over it.
 *
 * So the pre-hydration figure is computed against this pinned month, which is
 * identical on both sides, and the Experience section recomputes against the
 * real clock once it has mounted (see `useLiveMonth`). Nothing displayed is
 * hardcoded — this is a baseline for one render, not the answer.
 */
export const EXPERIENCE_AS_OF: MonthStamp = '2026-12';

/**
 * The year the export was built, for the footer's copyright line.
 *
 * Derived from the stamp above rather than read off the clock, and for the
 * same reason — but with a sharper edge, because the footer renders on the
 * case-study routes, and those ARE server-rendered. `new Date().getFullYear()`
 * there is evaluated twice: once by `next build`, which bakes the answer into
 * the static HTML, and again by the browser when it hydrates. The two agree
 * for most of the year and disagree for the rest of it — a build shipped in
 * December serves "© 2026" to a visitor whose browser says 2027, and React
 * reports a hydration mismatch and re-renders the subtree on the client.
 *
 * So the pre-hydration value is this constant, identical on both sides, and
 * the footer corrects it against the real clock after mount (see Footer.tsx).
 * Nothing displayed is frozen — this is a baseline for one render.
 */
export const BUILD_YEAR = Number(EXPERIENCE_AS_OF.split('-')[0]);

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** `'2025-11'` -> 24311, a plain month count. Comparable and subtractable. */
const toMonthIndex = (stamp: MonthStamp): number => {
  const [year, month] = stamp.split('-').map(Number);
  return year * 12 + (month - 1);
};

/** `'2025-11'` -> `'Nov 2025'`. */
export const formatMonth = (stamp: MonthStamp): string => {
  const [year, month] = stamp.split('-').map(Number);
  return `${MONTHS[month - 1] ?? '?'} ${year}`;
};

/** The dash is an en dash, matching every other range on the site. */
export const formatRange = (role: Experience): string =>
  `${formatMonth(role.startDate)} – ${role.endDate ? formatMonth(role.endDate) : 'Present'}`;

/** Inclusive of both end months: Mar 2024 to Oct 2025 is 20 months, not 19. */
export const roleMonths = (role: Experience, asOf: MonthStamp): number =>
  Math.max(0, toMonthIndex(role.endDate ?? asOf) - toMonthIndex(role.startDate) + 1);

/**
 * Total months worked, summed per role rather than measured from the earliest
 * start to `asOf` — the second form silently counts a career break as
 * experience, and this history happens to be contiguous only by accident.
 */
export const totalExperienceMonths = (asOf: MonthStamp = EXPERIENCE_AS_OF): number =>
  EXPERIENCE.reduce((total, role) => total + roleMonths(role, asOf), 0);

/** `34` -> `{ years: 2, months: 10 }`. */
export const splitDuration = (months: number): { years: number; months: number } => ({
  years: Math.floor(months / 12),
  months: months % 12,
});

/** `34` -> `'2 Years 10 Months'`. Drops either half when it is zero. */
export const formatDuration = (months: number): string => {
  const { years, months: rest } = splitDuration(months);
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'Year' : 'Years'}`);
  if (rest > 0 || years === 0) parts.push(`${rest} ${rest === 1 ? 'Month' : 'Months'}`);
  return parts.join(' ');
};

/** The year the first role started — the "journey started" stat. */
export const JOURNEY_START_YEAR = EXPERIENCE.reduce(
  (earliest, role) => Math.min(earliest, Number(role.startDate.split('-')[0])),
  Number.POSITIVE_INFINITY
);

/* ── identity ──────────────────────────────────────────────────────────── */

export const PERSON = {
  name: 'Jeyaseelan B',
  /** The two initials the nav mark is drawn from. */
  initials: 'JB',
  title: 'Software Engineer',
  /** The pair of roles the hero eyebrow alternates between. */
  roles: ['Frontend Developer', 'Software Engineer'],
  /* Derived, not typed out: see EXPERIENCE_AS_OF above for why this one is
     computed against a pinned month rather than the real clock. */
  experience: formatDuration(totalExperienceMonths()),
  location: 'Chennai, Tamil Nadu, India',
  headline: 'Building digital experiences that combine design, technology and performance.',
  intro:
    'I am a Software Engineer specializing in frontend development, building modern, scalable, responsive and user-friendly web applications with React.js, Next.js and TypeScript.',
} as const;

/* ── contact ───────────────────────────────────────────────────────────── */

export const EMAIL = 'jeyaseelan869583@gmail.com';
export const PHONE = '+91 6382100596';
/** wa.me wants the number bare — no plus, no spaces. */
export const WHATSAPP_NUMBER = '916382100596';
export const LINKEDIN_HANDLE = 'jeyaseelan-b-jm112002';
export const LINKEDIN_URL = `https://www.linkedin.com/in/${LINKEDIN_HANDLE}`;

/**
 * Still a bare domain rather than a profile. It was already wrong when the
 * social list was first centralised and the comment there flagged it; moving
 * it here does not fix it. Replace the whole URL with the real profile —
 * guessing a username from the LinkedIn handle would just publish a dead
 * link under a different disguise.
 */
export const GITHUB_URL = 'https://github.com/';

export const RESUME_PATH = '/resume.pdf';
export const RESUME_FILENAME = 'Jeyaseelan_B_Frontend_Developer.pdf';

export type SocialLink = {
  Icon: IconType;
  href: string;
  /** used as the accessible name — the icons carry no text of their own. */
  label: string;
};

export const SOCIAL_LINKS: SocialLink[] = [
  { Icon: FaGithub, href: GITHUB_URL, label: 'GitHub' },
  { Icon: FaLinkedin, href: LINKEDIN_URL, label: 'LinkedIn' },
  { Icon: FaWhatsapp, href: `https://wa.me/${WHATSAPP_NUMBER}`, label: 'WhatsApp' },
];

/* ── navigation ────────────────────────────────────────────────────────── */

export type NavLink = { label: string; id: string };

/**
 * The top navigation, in display order — which is also page order.
 *
 * Six section links, sentence case. Resume and "Let's Talk" are not in this
 * list: they are the two buttons on the right of the bar, because one is a
 * download and the other is the single call to action, and neither is a place
 * on the page to scroll to.
 *
 * This briefly became an uppercase slash-separated row with EXPERIENCE and
 * RESUME standing in for a reference site's BLOG and FUN. That nav is gone and
 * so is the substitution — every entry here is a real section of this page.
 */
export const NAV_LINKS: NavLink[] = [
  { label: 'Home', id: 'home' },
  { label: 'About', id: 'about' },
  { label: 'Skills', id: 'skills' },
  { label: 'Work', id: 'work' },
  { label: 'Experience', id: 'experience' },
  { label: 'Contact', id: 'contact' },
];

/**
 * Kept as a named export because the header's scroll-spy and the footer both
 * walk it. Every entry is a section now, so it is the whole list — but the
 * two call sites stay pointed here rather than at NAV_LINKS, so adding a
 * non-section entry later cannot silently put `getElementById(null)` in a
 * scroll handler again.
 */
export const SECTION_LINKS: NavLink[] = NAV_LINKS;

/* ── skills ────────────────────────────────────────────────────────────── */

/**
 * One technology.
 *
 * `id` is the stable key: the React key, the DOM id and the glyph lookup in
 * src/Components/skills/SkillIcon.tsx are all keyed off it, so rewording
 * `name` never breaks any of the three.
 *
 * There is deliberately no `icon` field. Which picture stands for "Redux
 * Toolkit" is a presentation decision, and giving this module an `IconType`
 * would make it import react-icons — which the header, the footer and every
 * case-study route pull in for the name and the nav alone. The mapping lives
 * beside the component that renders it, and anything unmapped falls back to a
 * generic glyph, so adding a skill here stays a change that cannot break the
 * section.
 */
export interface Skill {
  id: string;
  name: string;
  /**
   * One short sentence, revealed on hover or focus. These say what the
   * technology IS and how it is used in the work already listed in
   * EXPERIENCE — never a proficiency claim, a rating or a year count.
   */
  description: string;
  /**
   * The technology's own colour, used only on hover and only where it is
   * legible against the surface it lands on. Omitted for anything that is a
   * practice rather than a product: REST, authentication and component
   * architecture have no brand, and inventing one for them would be the same
   * mistake as inventing a logo.
   */
  brandColor?: string;
}

/**
 * How a category draws itself. Each variant is a component under
 * src/Components/skills, and the grid picks one per category — which is what
 * stops the five cards being five copies of one box.
 */
export type SkillLayoutVariant =
  | 'orbit'
  | 'responsive'
  | 'data-flow'
  | 'toolkit'
  | 'engineering';

export interface SkillCategory {
  id: string;
  /** The short label — the group's name at nav size. */
  label: string;
  /** The editorial title drawn on the card. */
  title: string;
  description: string;
  skills: Skill[];
  layoutVariant: SkillLayoutVariant;
  /** Width in the 12-column desktop bento grid. */
  span: number;
}

export const SKILL_GROUPS: SkillCategory[] = [
  {
    id: 'frontend',
    label: 'Frontend',
    title: 'Frontend Development',
    description: 'The core stack every interface here is built from — rendered, typed, styled.',
    layoutVariant: 'orbit',
    span: 7,
    skills: [
      {
        id: 'react',
        name: 'React.js',
        description: 'Component-driven UI, the foundation of every interface I build.',
        brandColor: '#61DAFB',
      },
      {
        id: 'nextjs',
        name: 'Next.js',
        description: 'App Router, routing and rendering for production React applications.',
        /* Next.js has no colour of its own — its mark is black on white and
           white on black. The orbit it appears in is a dark card, so this is
           the correct half of that pair rather than an invented hue. */
        brandColor: '#FFFFFF',
      },
      {
        id: 'typescript',
        name: 'TypeScript',
        description: 'Typed contracts across components, props and API responses.',
        brandColor: '#3178C6',
      },
      {
        id: 'javascript',
        name: 'JavaScript',
        description: 'The language underneath it all — modules, async flows, the DOM.',
        brandColor: '#F7DF1E',
      },
      {
        id: 'html5',
        name: 'HTML5',
        description: 'Semantic, accessible markup as the base layer of every page.',
        brandColor: '#E34F26',
      },
      {
        id: 'css3',
        name: 'CSS3',
        description: 'Grid, flexbox, custom properties and modern layout primitives.',
        brandColor: '#1572B6',
      },
    ],
  },
  {
    id: 'styling',
    label: 'Styling',
    title: 'Design and Styling',
    description: 'One interface, every width — from a 320px phone to a 2560px display.',
    layoutVariant: 'responsive',
    span: 5,
    skills: [
      {
        id: 'tailwind',
        name: 'Tailwind CSS',
        description: 'Utility-first styling for quick, consistent interface work.',
        brandColor: '#38BDF8',
      },
      {
        id: 'scss',
        name: 'SCSS',
        description: 'Nested, token-driven stylesheets — the layer this site is built on.',
        brandColor: '#CC6699',
      },
      {
        id: 'sass',
        name: 'SASS',
        description: 'Variables, mixins and partials that keep a stylesheet maintainable.',
        brandColor: '#CC6699',
      },
      {
        id: 'responsive',
        name: 'Responsive Design',
        description: 'Fluid type, flexible grids and layouts that adapt rather than break.',
      },
    ],
  },
  {
    id: 'state',
    label: 'State',
    title: 'State Management',
    description: 'Two alternative answers to one problem, picked per application.',
    layoutVariant: 'data-flow',
    span: 5,
    skills: [
      {
        id: 'redux',
        name: 'Redux',
        description: 'A single predictable store for application-wide state.',
        brandColor: '#764ABC',
      },
      {
        id: 'redux-toolkit',
        name: 'Redux Toolkit',
        description: 'Slices and reducers with far less of the boilerplate.',
        brandColor: '#764ABC',
      },
      {
        id: 'context-api',
        name: 'Context API',
        description: "React's own answer, where a full store is more than the app needs.",
        brandColor: '#61DAFB',
      },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    title: 'Development Tools',
    description: 'The daily set — version control, the editor, the API client, the design file.',
    layoutVariant: 'toolkit',
    span: 7,
    skills: [
      {
        id: 'git',
        name: 'Git',
        description: 'Branching, rebasing and resolving conflicts on shared work.',
        brandColor: '#F05032',
      },
      {
        id: 'github',
        name: 'GitHub',
        description: 'Pull requests, reviews and the history behind this site.',
        brandColor: '#181717',
      },
      {
        id: 'gitlab',
        name: 'GitLab',
        description: 'Repositories and merge requests on enterprise projects.',
        brandColor: '#FC6D26',
      },
      {
        id: 'vscode',
        name: 'VS Code',
        description: 'The editor — extensions, debugging and an integrated terminal.',
        brandColor: '#007ACC',
      },
      {
        id: 'postman',
        name: 'Postman',
        description: 'Inspecting and exercising REST endpoints before wiring them up.',
        brandColor: '#FF6C37',
      },
      {
        id: 'figma',
        name: 'Figma',
        description: 'Reading designs — spacing, type scales and component specs.',
        brandColor: '#F24E1E',
      },
    ],
  },
  {
    id: 'additional',
    label: 'Additional',
    title: 'Beyond the Interface',
    description: 'The engineering underneath the pixels — the frontend work that is not visual.',
    layoutVariant: 'engineering',
    span: 12,
    skills: [
      {
        id: 'rest-api',
        name: 'REST API Integration',
        description: 'Wiring interfaces to backend services with Axios and the Fetch API.',
      },
      {
        id: 'authentication',
        name: 'Authentication',
        description: 'JWT authentication and role-based access control on product surfaces.',
      },
      {
        id: 'performance',
        name: 'Performance Optimization',
        description: 'Cutting unnecessary re-renders and keeping interaction responsive.',
      },
      {
        id: 'architecture',
        name: 'Component Architecture',
        description: 'Reusable components composed into scalable application modules.',
      },
      {
        id: 'sql',
        name: 'SQL Basics',
        description: 'Reading and writing the queries behind the data an interface shows.',
      },
    ],
  },
];

/** Every technology in the section, flattened — what the marquee walks. */
export const ALL_SKILLS: Skill[] = SKILL_GROUPS.flatMap((group) => group.skills);

/**
 * The snippet the animated editor types out.
 *
 * It lives here rather than in the component because every value in it is a
 * fact this module already holds — the name, the title, the stack — and the
 * whole point of this file is that those are written once.
 */
export const DEVELOPER_SNIPPET = {
  name: PERSON.name,
  role: PERSON.title,
  stack: ['React.js', 'Next.js', 'TypeScript'],
  focus: 'Building better digital experiences',
} as const;

/* ── availability ──────────────────────────────────────────────────────── */

/**
 * Whether the hero shows the pulsing "Open to New Opportunities" chip.
 *
 * Derived rather than typed, and deliberately conservative: the one fact this
 * repository holds about availability is that the OASYS role is still running
 * (`current: true`), so the honest default is "not advertising a search".
 * Being employed and being open are not the same thing — but only Jeyaseelan
 * knows which is true this month, and publishing a claim about his own
 * availability that the data does not support is the one thing a portfolio
 * must not do.
 *
 * To turn the chip on, replace the right-hand side with `true`. Nothing else
 * changes — the hero's eyebrow row is laid out to read correctly with or
 * without it.
 */
export const OPEN_TO_OPPORTUNITIES: boolean = !EXPERIENCE.some((role) => role.current);

/** The chip's label. Only ever rendered when the flag above is true. */
export const AVAILABILITY_LABEL = 'Open to New Opportunities';

/* ── the hero ──────────────────────────────────────────────────────────── */

/**
 * One word (or short phrase) of the hero headline, and how it is set.
 *
 *   undefined   the headline's own colour — the default, and most of the line
 *   'fill'      painted in the accent
 *   'outline'   transparent, drawn with a 1px stroke of the headline colour
 *
 * Two treatments across three lines is the ceiling. A third would stop reading
 * as emphasis and start reading as a ransom note.
 */
export type HeadlineWord = { text: string; accent?: 'fill' | 'outline' };

/**
 * The headline, one array per rendered line.
 *
 * The line breaks are content, not reflow: this is a three-line typographic
 * composition and the hero reserves the room for exactly three lines at every
 * width (see `--hl-size` in Hero.scss). Writing it as one string and letting
 * it wrap would put the break wherever the viewport happened to land it, and
 * "Engineering Digital Experiences / That Make a Difference." is a different
 * sentence to look at.
 */
export const HERO_HEADLINE: HeadlineWord[][] = [
  [{ text: 'Engineering' }, { text: 'Digital', accent: 'outline' }],
  [{ text: 'Experiences' }, { text: 'That' }],
  [{ text: 'Make a' }, { text: 'Difference.', accent: 'fill' }],
];

/** The flat string, for the `aria-label` on the <h1>. */
export const HERO_HEADLINE_TEXT = HERO_HEADLINE.map((line) =>
  line.map((word) => word.text).join(' ')
).join(' ');

export const HERO = {
  /* Uppercased by the stylesheet, not here — the string stays readable for
     the accessibility tree and for anyone grepping for it. */
  eyebrow: `Hello, I'm ${PERSON.name}`,
  designation: `${PERSON.title} / Frontend Developer`,
  description:
    'I build modern, scalable, and high-performance web applications using React.js, Next.js, and TypeScript, transforming complex business requirements into seamless digital experiences.',
  /** The rotating ring around the portrait. The bullet is part of the string
      so the repetition reads as one continuous band rather than three words. */
  orbitText: 'DESIGN • DEVELOP • INNOVATE • ',
} as const;

/**
 * The three facts in the strip at the foot of the hero.
 *
 * Every one of them is either derived (`PERSON.experience`, which comes from
 * the EXPERIENCE array at the top of this file) or a description of the work
 * already listed there. No project counts, no client counts, no awards — the
 * three figures a portfolio reaches for first and the three it can least
 * often support.
 */
export const HERO_STATS: { value: string; label: string }[] = [
  { value: PERSON.experience, label: 'Professional Experience' },
  { value: 'Frontend Engineering', label: 'Specialization' },
  { value: 'Enterprise Applications', label: 'Development Focus' },
];
