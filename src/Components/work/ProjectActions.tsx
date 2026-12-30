/* Author: Jeyaseelan B */
'use client';

import Link from 'next/link';
import { DiagonalArrow, ElbowArrow } from '../Icon/Arrows';
import type { Project } from '../../data/projects';

/**
 * The controls under a showcase.
 *
 * Only the case study is guaranteed — every project has a page. The live site
 * and the repository are rendered if, and only if, the data has them, so a
 * project without a public repo shows two buttons rather than a third one
 * pointing nowhere. None of these six has a repository, so today that branch
 * renders nothing; it exists because the alternative is inventing a URL.
 *
 * `data-cursor` hands each control to the shared custom cursor
 * (src/Components/animations/CustomCursor.tsx) — `button` is its compact
 * arrowed state, which is what the brief asks for on an action.
 */
const ProjectActions = ({
  project,
  className = '',
}: {
  project: Project;
  className?: string;
}) => (
  <div className={`wk-actions ${className}`.trim()}>
    {/* The visible label is the same on all six, so the title is folded into
        the accessible name — without it a screen reader gets six
        indistinguishable "View case study" links. */}
    <Link
      href={`/work/${project.slug}`}
      className="btn btn--primary"
      data-wk="action"
      data-cursor="button"
      data-flip=""
      aria-label={`View case study: ${project.title}`}
    >
      View case study
      <ElbowArrow size={18} stroke={1.2} className="btn__arrow" />
    </Link>

    {project.liveUrl ? (
      <a
        href={project.liveUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn--outline"
        data-wk="action"
        data-cursor="button"
        aria-label={`Open the live ${project.title} site in a new tab`}
      >
        Live site
        <DiagonalArrow size={18} stroke={1.2} className="btn__arrow" />
      </a>
    ) : null}

    {project.githubUrl ? (
      <a
        href={project.githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn--outline"
        data-wk="action"
        data-cursor="button"
        aria-label={`Open the ${project.title} repository in a new tab`}
      >
        GitHub
        <DiagonalArrow size={18} stroke={1.2} className="btn__arrow" />
      </a>
    ) : null}
  </div>
);

export default ProjectActions;
