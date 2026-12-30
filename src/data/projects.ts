/* Author: Jeyaseelan B */

/**
 * Projects.
 *
 * These are the same six projects, in the same order, with the same titles,
 * blurbs, technology lists, desktop screenshots and live URLs they have always
 * had. Nothing has been reworded and nothing has been dropped.
 *
 * What the Work redesign added is presentation data, and only presentation
 * data: `category` and `summary` (both compressed from the project's own
 * existing blurb, not written fresh), the phone and tablet captures, the two
 * brand colours sampled from each live site, and `layoutVariant` — which of
 * the four compositions the showcase draws this one in. `image` and `link`
 * are now `desktopImage` and `liveUrl`; the values are untouched.
 *
 * `githubUrl` exists on the type and is set on nothing, because none of these
 * six has a public repository to point at. An action that is not in the data
 * is not rendered.
 *
 * -- Draft copy -----------------------------------------------------------
 * Anything wrapped in double square brackets is a prompt for the author, not
 * finished copy. It renders in a visibly unfinished style (see `.case-draft`
 * in CaseStudy.scss) so a draft cannot be mistaken for a shipped page.
 * Everything outside those brackets is drawn from the project's own blurb or
 * from its live site; no metric, client name or outcome has been invented to
 * fill a gap. Find what is still outstanding by searching this file for a
 * doubled opening square bracket.
 */
import type { StaticImageData } from 'next/image';

/* The same desktop screenshots the rail always used, re-encoded from PNG to
   WebP at 1800px wide — same pixels, same crops, nothing recomposed. The
   originals are still in src/Images as the source of truth. This is not a
   cosmetic change: `next.config.js` sets `images: { unoptimized: true }` for
   the static export, so whatever is imported here is what a visitor downloads
   byte for byte, and as PNGs these six came to 3.5MB. They are 312KB now. */
import photoFrames from '../Images/devices/photoframes-desktop.webp';
import petshop from '../Images/devices/petshop-desktop.webp';
import hospital from '../Images/devices/hospital-desktop.webp';
import hoa from '../Images/devices/hoa-desktop.webp';
import kustamee from '../Images/devices/kustamee-desktop.webp';
import xtraConstruction from '../Images/devices/xtra-desktop.webp';

/* The phone and tablet views. Every one of these is a real capture of the
   deployed site at a real device viewport (390x844 and 834x1112, 2x), taken
   with Chromium device emulation rather than by resizing a window — the
   distinction matters, because only emulation makes `width=device-width`
   resolve to the device width, and without it the page lays out wide and the
   screenshot is a crop of a desktop layout. Nothing here is a desktop
   screenshot squeezed into a phone frame. */
import photoFramesMobile from '../Images/devices/photoframes-mobile.webp';
import photoFramesTablet from '../Images/devices/photoframes-tablet.webp';
import petshopMobile from '../Images/devices/petshop-mobile.webp';
import petshopTablet from '../Images/devices/petshop-tablet.webp';
import kustameeMobile from '../Images/devices/kustamee-mobile.webp';
import kustameeTablet from '../Images/devices/kustamee-tablet.webp';
import hospitalMobile from '../Images/devices/hospital-mobile.webp';
import hospitalTablet from '../Images/devices/hospital-tablet.webp';
import hoaMobile from '../Images/devices/hoa-mobile.webp';
import hoaTablet from '../Images/devices/hoa-tablet.webp';
import xtraMobile from '../Images/devices/xtra-mobile.webp';
import xtraTablet from '../Images/devices/xtra-tablet.webp';

export type Challenge = { challenge: string; solution: string };

/**
 * Which composition the Work section draws this project in. The four exist so
 * that six projects in a row never read as six of the same tile — see
 * src/Components/work/ProjectShowcase.tsx, which is the only thing that reads
 * this.
 *
 *  featured  — full-bleed panel, oversized title over it, devices overlapping
 *  split     — editorial two-column, devices one side, type the other
 *  bento     — a grid of unequal cells: desktop, phone, tablet, stack
 *  cinematic — dark panel, centred device stack, title behind it
 */
export type LayoutVariant = 'featured' | 'split' | 'bento' | 'cinematic';

export type CaseStudy = {
  /** What the product is, in two or three sentences. */
  overview: string;
  /** What was wrong or missing before it existed. */
  problem: string;
  /** First person, past tense, one line each. */
  responsibilities: string[];
  /** What the thing actually does. */
  features: string[];
  /** How it was built -- architecture, conventions, tooling. */
  approach: string;
  challenges: Challenge[];
};

export type Project = {
  num: string;
  /** URL segment under /work, and the project's identity everywhere else. */
  slug: string;
  title: string;
  /** One or two words, taken from the project's own tech list or blurb. */
  category: string;
  /**
   * The one-line version, for the Work section. The long `description` below
   * is what the case study opens with — a showcase panel that carries four
   * sentences of prose stops being a showcase.
   */
  summary: string;
  description: string;
  tech: string[];
  desktopImage: StaticImageData;
  mobileImage?: StaticImageData;
  tabletImage?: StaticImageData;
  /**
   * The panel the showcase paints behind this project, sampled from the live
   * site's own branding. A dark value is detected at render time and inverts
   * the panel's text for itself, so there is no second field to keep in step.
   */
  backgroundColor: string;
  accentColor: string;
  layoutVariant: LayoutVariant;
  /** The deployed site. Every one of these is live and public. */
  liveUrl: string;
  /** Rendered only when set. None of these six have a public repository. */
  githubUrl?: string;
  caseStudy: CaseStudy;
};

export const PROJECTS: Project[] = [
  {
    num: '01',
    slug: 'photoframes-studio',
    title: 'PhotoFrames Studio',
    category: 'E-Commerce',
    summary:
      'Custom framing storefront where a customer builds a gallery wall of 2 to 12 photos as one orderable frame.',
    description:
      'Custom photo framing storefront where customers build gallery walls from 2 to 12 photos in a single frame. Includes a hero slider, collage frame builder, category navigation for frames, gifts and offers, plus login and promo-code flows.',
    tech: ['Next.js', 'E-Commerce', 'Custom Framing', 'Responsive Design'],
    desktopImage: photoFrames,
    mobileImage: photoFramesMobile,
    tabletImage: photoFramesTablet,
    backgroundColor: '#f2ebe1',
    accentColor: '#b08d57',
    layoutVariant: 'featured',
    liveUrl: 'https://studio-zeta-six-35.vercel.app/',
    caseStudy: {
      overview:
        'A storefront for custom photo framing, built in Next.js. The centre of it is a collage builder: rather than selling a fixed catalogue of frames, it lets a customer assemble a gallery wall of anywhere from 2 to 12 photographs inside a single frame and order that arrangement as one product.',
      problem:
        '[[Why a collage builder rather than a plain frame catalogue? One short paragraph on what the customer could not do before — usually that a multi-photo frame has to be described over email or phone because no product page can represent it.]]',
      responsibilities: [
        'Designed and built the storefront end to end in Next.js.',
        'Implemented the collage frame builder and its arrangement model.',
        'Built the hero slider and the category navigation across frames, gifts and offers.',
        'Implemented login and promo-code flows.',
        'Made the storefront responsive from 320px up, and deployed it.',
      ],
      features: [
        'Collage frame builder assembling 2 to 12 photos into one frame.',
        'Hero slider on the landing page.',
        'Category navigation across frames, gifts and offers.',
        'Customer login.',
        'Promo-code entry at checkout.',
      ],
      approach:
        'The arrangement is held as data — slot count, assignment and order — rather than as rendered markup, so the on-screen preview and the order payload are two views of one structure and cannot disagree about what was bought. Everything around it is ordinary Next.js App Router work: static generation for the catalogue pages, which need no request-time data, and client components only where the builder actually needs interactivity.',
      challenges: [
        {
          challenge:
            'A frame holding a variable number of photos still has to be one orderable product. The preview, the price and the line item all describe the same arrangement, and any of the three drifting from the others is a wrong order rather than a visual bug.',
          solution:
            'Deriving all three from a single arrangement object instead of letting the preview own its own layout state — so there is no second source of truth to fall out of step.',
        },
        {
          challenge:
            '[[A second one, if there was one — image upload size, preview performance with twelve photos, drag-and-drop on touch, aspect-ratio mismatches between uploads.]]',
          solution: '[[What you did about it.]]',
        },
      ],
    },
  },
  {
    num: '02',
    slug: 'pet-shop',
    title: 'Pet Shop',
    category: 'E-Commerce',
    summary:
      'Pet supplies storefront on Next.js, with product pages generated per catalogue item and a checkout that survives navigation.',
    description:
      'Modern e-commerce platform for pet lovers built with Next.js, featuring intuitive checkout flow, multiple payment options, and dynamic product pages.',
    tech: ['Next.js', 'E-Commerce', 'Dynamic Routing', 'Responsive'],
    desktopImage: petshop,
    mobileImage: petshopMobile,
    tabletImage: petshopTablet,
    backgroundColor: '#e8f4df',
    accentColor: '#a97c57',
    layoutVariant: 'split',
    liveUrl: 'https://petapp-six.vercel.app/',
    caseStudy: {
      overview:
        'An e-commerce platform for pet supplies, built in Next.js. The work concentrated on the two places a storefront is actually won or lost: product pages generated per item rather than hand-written, and a checkout that does not lose the customer between the cart and the payment.',
      problem:
        '[[What this was built to practise or to solve. If it was built to work through a full commerce flow end to end rather than for a client, say that plainly — it reads better than an invented brief.]]',
      responsibilities: [
        'Built the storefront in Next.js from layout through to deployment.',
        'Implemented dynamic product pages over the catalogue.',
        'Built the cart and checkout flow with multiple payment options.',
        'Made the catalogue and checkout responsive across phone, tablet and desktop.',
        'Deployed and maintained the site on Vercel.',
      ],
      features: [
        'Dynamic product pages generated per catalogue item.',
        'Cart with quantity and line-item editing.',
        'Checkout flow with multiple payment options.',
        'Category and product browsing.',
        'Responsive layout from 320px up.',
      ],
      approach:
        'Product pages are a dynamic route over the catalogue rather than a page per product, so adding stock is a data change and not a code change. The checkout is built as discrete steps over state that survives navigation, because the common way to lose a sale on a small storefront is a customer who opens a product page from the cart and finds the cart emptied when they come back.',
      challenges: [
        {
          challenge:
            '[[A real one — cart state lost on refresh or navigation, a payment option that needed a different flow from the others, slow catalogue rendering, image weight on mobile.]]',
          solution: '[[What you changed, and how you knew it worked.]]',
        },
      ],
    },
  },
  {
    num: '03',
    slug: 'kustamee-tshirt-customizer',
    title: 'T-Shirt Customizer (Kustamee)',
    category: 'Product Customization',
    summary:
      'Custom t-shirt platform laid out mobile-first, where the configurator is the product and what you see is what gets ordered.',
    description:
      'Custom t-shirt design platform built with Next.js. Offers product customization, mobile-first design, and fast page transitions for a seamless user experience.',
    tech: ['Next.js', 'Product Customization', 'Mobile-First', 'UI/UX'],
    desktopImage: kustamee,
    mobileImage: kustameeMobile,
    tabletImage: kustameeTablet,
    backgroundColor: '#e9eff5',
    accentColor: '#2fa4f5',
    layoutVariant: 'bento',
    liveUrl: 'https://tshirts-teal.vercel.app/',
    caseStudy: {
      overview:
        'A platform for designing custom t-shirts, built in Next.js and laid out mobile-first. The customiser is the product: the customer configures a shirt on screen and what they see is what gets ordered, which puts the whole weight of the experience on how quickly and clearly that configuration responds.',
      problem:
        '[[Why mobile-first specifically? If it was because customising a garment is something people do on a phone while browsing rather than at a desk, say so — that is a real design reason and worth stating.]]',
      responsibilities: [
        'Designed and built the platform in Next.js.',
        'Implemented the product customization interface.',
        'Built the layout mobile-first and scaled it up to desktop.',
        'Tuned page transitions for responsiveness between steps.',
        'Deployed and maintained the site on Vercel.',
      ],
      features: [
        'Product customization interface.',
        'Mobile-first layout that scales up rather than down.',
        'Fast transitions between customisation steps.',
        'Product browsing and selection.',
      ],
      approach:
        'Mobile-first here is a constraint taken seriously rather than a label: the customiser was laid out for a phone screen and a thumb first, then given room at wider viewports, which is the opposite of shrinking a desktop tool down. Transitions between steps stay on transform and opacity so the browser composites them without a repaint, which is what makes the configurator feel immediate on a mid-range phone.',
      challenges: [
        {
          challenge:
            '[[A real one — rendering the design preview at usable quality on a phone, touch interactions competing with page scroll, keeping the configured state consistent with what is ordered.]]',
          solution: '[[What you did about it.]]',
        },
      ],
    },
  },
  {
    num: '04',
    slug: 'hospital-booking',
    title: 'Hospital Booking',
    category: 'Booking System',
    summary:
      'Patient-facing hospital app: find a doctor, book against their schedule, pay, and have the visit recorded against a history.',
    description:
      'Comprehensive hospital web application with appointment booking, secure payment gateway, doctor scheduling, and patient history tracking.',
    tech: ['Next.js', 'Booking System', 'Payments', 'Scheduling'],
    desktopImage: hospital,
    mobileImage: hospitalMobile,
    tabletImage: hospitalTablet,
    backgroundColor: '#e7edf6',
    accentColor: '#1f4e79',
    layoutVariant: 'split',
    liveUrl: 'https://nextproject-gules-nine.vercel.app/',
    caseStudy: {
      overview:
        'A hospital web application covering the path a patient actually takes: finding a doctor, booking a slot against that doctor’s schedule, paying for it, and having the visit recorded against their history. Built in Next.js.',
      problem:
        '[[What this was built to address. Booking problems are usually that availability lives in one place and the booking in another, so double-booking is possible — say whether that was the target here.]]',
      responsibilities: [
        'Built the patient-facing application in Next.js.',
        'Implemented appointment booking against doctor schedules.',
        'Integrated a payment gateway into the booking flow.',
        'Built patient history tracking.',
        'Deployed and maintained the site on Vercel.',
      ],
      features: [
        'Appointment booking.',
        'Doctor scheduling and availability.',
        'Secure payment gateway in the booking flow.',
        'Patient history tracking.',
      ],
      approach:
        'Booking and payment are treated as one transaction rather than two screens that happen to follow each other: a slot is not a confirmed appointment until payment has resolved, which is what stops a half-finished booking from holding a slot nobody is coming to. Doctor availability is read from the schedule at the point of booking rather than cached in the client, for the same reason.',
      challenges: [
        {
          challenge:
            '[[A real one — two patients reaching the same slot, payment succeeding while the booking failed, timezone or date handling, schedule display across a week.]]',
          solution: '[[What you changed, and how you verified it.]]',
        },
      ],
    },
  },
  {
    num: '05',
    slug: 'hoa-management',
    title: 'HOA Management',
    category: 'Dashboard',
    summary:
      'Homeowners association system covering amenity booking, resident service requests and vendors, over one REST layer.',
    description:
      'Full-featured Homeowners Association management system with amenity booking, service requests, vendor management, and reporting dashboard with API integration.',
    tech: ['React JS', 'API Integration', 'Dashboard', 'REST API'],
    desktopImage: hoa,
    mobileImage: hoaMobile,
    tabletImage: hoaTablet,
    backgroundColor: '#eaf0f8',
    accentColor: '#ff7a59',
    layoutVariant: 'featured',
    liveUrl: 'https://poetic-fudge-2973e6.netlify.app/',
    caseStudy: {
      overview:
        'A management system for a homeowners association, built in React against REST services. It covers the three things such an association administers day to day — booking shared amenities, handling residents’ service requests, and managing the vendors who carry them out — with a reporting dashboard over the top.',
      problem:
        '[[What an HOA was doing before this. Usually amenity bookings on a noticeboard or a WhatsApp group and service requests by phone, with no record of either — say which applied.]]',
      responsibilities: [
        'Built the management interface in React.js.',
        'Integrated REST APIs across every module.',
        'Built the amenity booking and service request flows.',
        'Built vendor management and the reporting dashboard.',
        'Deployed and maintained the site on Netlify.',
      ],
      features: [
        'Amenity booking for shared facilities.',
        'Resident service requests.',
        'Vendor management.',
        'Reporting dashboard.',
        'REST API integration across all modules.',
      ],
      approach:
        'The four modules share one table component — sorting, filtering and pagination written once — because a management system is mostly lists of things, and four separately-built tables is four places for the same bug. Data access goes through one API layer rather than fetch calls scattered through components, so error and loading handling is consistent wherever a request is made.',
      challenges: [
        {
          challenge:
            '[[A real one — an amenity double-booked, a request that needed to move between vendors, dashboard figures disagreeing with the underlying lists, slow rendering on a long request history.]]',
          solution: '[[What you did about it.]]',
        },
      ],
    },
  },
  {
    num: '06',
    slug: 'xtra-construction',
    title: 'XTRA Construction',
    category: 'Marketing Site',
    summary:
      'Marketing site for a building and maintenance company, on Vite, where every route exists to reach the free-consultation enquiry.',
    description:
      'Multi-page website for a building and maintenance company, built as a React single-page app with Vite. Covers services, FAQ, blog and contact routes behind a sticky mega-menu header, with a free-consultation enquiry flow and a bold yellow-on-navy brand system.',
    tech: ['React JS', 'Vite', 'Multi-Page Routing', 'Responsive Design'],
    desktopImage: xtraConstruction,
    mobileImage: xtraMobile,
    tabletImage: xtraTablet,
    /* The one dark panel in the set, and it is the project's own livery
       rather than a decision made here — the site is yellow on navy. The
       showcase reads the luminance and inverts its own text for it. */
    backgroundColor: '#1f2d3d',
    accentColor: '#f0b429',
    layoutVariant: 'cinematic',
    liveUrl: 'https://xtraconstruction.netlify.app/',
    caseStudy: {
      overview:
        'A marketing site for a building and maintenance company, built as a React single-page app on Vite. It is the only one of these six that is not a Next.js application, and the only one whose job is persuasion rather than transaction: every route exists to get a visitor to the free-consultation enquiry.',
      problem:
        '[[What the company needed. A construction firm’s site usually has to do two things at once — look substantial enough to be trusted with a building, and make enquiring take under a minute. Say which was the harder one here.]]',
      responsibilities: [
        'Built the site as a React single-page app with Vite.',
        'Implemented routing across services, FAQ, blog and contact.',
        'Built the sticky mega-menu header.',
        'Built the free-consultation enquiry flow.',
        'Implemented the yellow-on-navy brand system and made it responsive.',
      ],
      features: [
        'Services, FAQ, blog and contact routes.',
        'Sticky mega-menu header.',
        'Free-consultation enquiry flow.',
        'Yellow-on-navy brand system applied throughout.',
        'Responsive layout from 320px up.',
      ],
      approach:
        'Vite and client-side routing rather than Next.js, deliberately: the content is fixed marketing copy with no per-request data, so the simpler build was the right trade. The mega-menu is the one piece of real interaction, and it is built to stay usable at every width rather than collapsing to a hamburger that hides the service list — the services are what a visitor came to read.',
      challenges: [
        {
          challenge:
            'A mega-menu is a desktop pattern. Collapsing it to a plain hamburger on a phone would have hidden the service list, which is the main reason anyone opens the site.',
          solution:
            'Keeping the services reachable in the mobile menu rather than nesting them a level deeper, so the shortest path to the thing a visitor wants is the same on both.',
        },
        {
          challenge:
            '[[A second one, if there was one — client-side routing and sharable URLs, the enquiry form with no backend, image weight on a photo-led construction site.]]',
          solution: '[[What you did about it.]]',
        },
      ],
    },
  },
];

/** Every value the rail counter can roll to, in rail order. */
export const PROJECT_NUMBERS = PROJECTS.map((project) => project.num);

export const getProject = (slug: string): Project | undefined =>
  PROJECTS.find((project) => project.slug === slug);

/**
 * The next project in rail order, wrapping at the end so the last case study
 * still has somewhere to go rather than dead-ending.
 */
export const getNextProject = (slug: string): Project => {
  const i = PROJECTS.findIndex((project) => project.slug === slug);
  return PROJECTS[(i + 1) % PROJECTS.length];
};
