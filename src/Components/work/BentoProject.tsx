/* Author: Jeyaseelan B */
'use client';

import DeviceMockup, { hostOf } from './DeviceMockup';
import ProjectActions from './ProjectActions';
import { ProjectCategory, ProjectNumber, ProjectTitle, StageLink } from './ProjectParts';
import type { Project } from '../../data/projects';

/**
 * Variant C — the bento showcase.
 *
 * One tinted panel divided into unequal cells: the desktop capture takes the
 * large one, the tablet runs full height down the right, and the bottom row
 * pairs the phone with the project's own words. It is the only variant where
 * the three device views are shown together at comparable size, which is why
 * it is given to the project whose whole argument is that it was built
 * mobile-first.
 *
 * The cells collapse to a single column under 900px rather than shrinking —
 * a four-cell bento at 390px is four illegible cells.
 */
const BentoProject = ({ project, total }: { project: Project; total: number }) => (
  <div className="container">
    <header className="wk-head">
      <div className="wk-head__row">
        <ProjectNumber num={project.num} total={total} />
        <ProjectCategory>{project.category}</ProjectCategory>
      </div>
      <ProjectTitle title={project.title} slug={project.slug} />
    </header>

    <div
      className="wk-panel wk-bento"
      data-wk="panel"
      style={{ background: project.backgroundColor }}
    >
      <StageLink slug={project.slug} title={project.title} className="wk-bento__desktop">
        <div data-wk-parallax="-10">
          <div className="wk-depth" data-wk-depth="8">
            <DeviceMockup
              kind="desktop"
              shot={project.desktopImage}
              title={project.title}
              host={hostOf(project.liveUrl)}
              sizes="(max-width: 900px) 88vw, (max-width: 1200px) 56vw, 700px"
            />
          </div>
        </div>
      </StageLink>

      {project.tabletImage ? (
        <div className="wk-bento__tablet" data-wk-parallax="16">
          <div className="wk-depth" data-wk-depth="11">
            <DeviceMockup
              kind="tablet"
              shot={project.tabletImage}
              title={project.title}
              sizes="(max-width: 900px) 60vw, 300px"
            />
          </div>
        </div>
      ) : null}

      {project.mobileImage ? (
        <div className="wk-bento__mobile" data-wk-parallax="22">
          <div className="wk-depth" data-wk-depth="14">
            <DeviceMockup
              kind="mobile"
              shot={project.mobileImage}
              title={project.title}
              sizes="(max-width: 900px) 40vw, 190px"
            />
          </div>
        </div>
      ) : null}

      {/* The supporting cell. It carries the same two things every other
          variant's metadata block does, laid out as a column because that is
          the shape of the cell it has to fill. */}
      <div className="wk-bento__detail" data-wk="meta">
        <p className="wk-meta__summary">{project.summary}</p>
        <ul className="wk-meta__tech wk-meta__tech--stacked">
          {project.tech.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
        <span
          className="wk-bento__rule"
          aria-hidden="true"
          style={{ background: project.accentColor }}
        />
      </div>
    </div>

    <footer className="wk-foot wk-foot--end">
      <ProjectActions project={project} />
    </footer>
  </div>
);

export default BentoProject;
