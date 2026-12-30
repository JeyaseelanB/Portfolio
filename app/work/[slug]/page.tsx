/* Author: Jeyaseelan B */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PageChrome from '../../../src/Components/PageChrome/PageChrome';
import CaseStudy from '../../../src/sections/CaseStudy/CaseStudy';
import { PROJECTS, getNextProject, getProject } from '../../../src/data/projects';
import { PERSON } from '../../../src/data/portfolio';

/**
 * The site is a static export (`output: 'export'` in next.config.js), so a
 * dynamic segment has to enumerate itself at build time — without this the
 * build fails outright rather than falling back to rendering on request.
 * Every slug in the data file gets a page; there is no other source of them.
 */
export const generateStaticParams = () => PROJECTS.map(({ slug }) => ({ slug }));

/* A slug that is not in the list cannot exist in an export — generateStaticParams
   is the complete set of pages — so anything else is a 404 rather than a
   render attempt. */
export const dynamicParams = false;

type Params = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};

  /* Just the project name. The root layout's title template appends
     "| <name>" to it — spelling the name here as well produced
     "Supplier 360 — Jeyaseelan B | Jeyaseelan B". The social cards below do
     want the full string, so they are built from it explicitly. */
  const title = project.title;
  const social = `${project.title} — ${PERSON.name}`;
  const description = project.description;

  return {
    title,
    description,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: {
      title: social,
      description,
      type: 'article',
      url: `/work/${project.slug}`,
    },
    twitter: { card: 'summary_large_image', title: social, description },
  };
};

const WorkPage = async ({ params }: Params) => {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <PageChrome>
      <CaseStudy project={project} next={getNextProject(slug)} />
    </PageChrome>
  );
};

export default WorkPage;
