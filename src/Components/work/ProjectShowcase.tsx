/* Author: Jeyaseelan B */
'use client';

import { useRef } from 'react';
import BentoProject from './BentoProject';
import CinematicProject from './CinematicProject';
import FeaturedProject from './FeaturedProject';
import SplitProject from './SplitProject';
import { isDarkHex } from './ProjectParts';
import { usePointerDepth, useShowcaseEntrance } from '../../lib/workMotion';
import type { Project } from '../../data/projects';

/**
 * One project, in whichever composition its data asks for.
 *
 * This is the only place `layoutVariant` is read, and it is the only place the
 * motion hooks are attached — which is the point of the arrangement. Every
 * variant below is pure markup: it declares its parts with `data-wk`, its
 * drifting layers with `data-wk-parallax` and its pointer-reactive ones with
 * `data-wk-depth`, and the two hooks here find them. Adding a fifth
 * composition means writing a fifth component and nothing else.
 *
 * `mirrored` alternates the asymmetric variants left and right by position in
 * the list, so two neighbours in the same variant never sit the same way
 * round.
 */
const ProjectShowcase = ({
  project,
  variantIndex,
  total,
}: {
  project: Project;
  /** Position among the projects drawn in the same layout variant. */
  variantIndex: number;
  total: number;
}) => {
  const rootRef = useRef<HTMLElement>(null);

  useShowcaseEntrance(rootRef);
  usePointerDepth(rootRef);

  /* Alternation has to count within the variant, not down the whole list.
     The six sit featured, split, bento, split, featured, cinematic — so
     `index % 2` handed both featured projects the same parity and both split
     projects the same parity, i.e. it alternated nothing. `variantIndex` is
     the project's position among its own kind, which is the only sequence
     where flipping every other one is visible. */
  const mirrored = variantIndex % 2 === 1;

  /* A project whose brand colour is dark gets the site's own tone inversion
     rather than a set of overrides written for this one panel — one attribute,
     and every token in the subtree re-resolves (see `[data-tone='dark']` in
     main.scss). */
  const tone = isDarkHex(project.backgroundColor) ? 'dark' : undefined;

  return (
    <article
      ref={rootRef}
      id={`work-${project.slug}`}
      className={`wk wk--${project.layoutVariant}`}
      data-tone={tone}
      style={{ ['--wk-accent' as string]: project.accentColor }}
      aria-label={project.title}
    >
      {project.layoutVariant === 'featured' ? (
        <FeaturedProject project={project} total={total} mirrored={mirrored} />
      ) : null}

      {project.layoutVariant === 'split' ? (
        <SplitProject project={project} total={total} mirrored={mirrored} />
      ) : null}

      {project.layoutVariant === 'bento' ? (
        <BentoProject project={project} total={total} />
      ) : null}

      {project.layoutVariant === 'cinematic' ? (
        <CinematicProject project={project} total={total} />
      ) : null}
    </article>
  );
};

export default ProjectShowcase;
