/* Author: Jeyaseelan B */
'use client';

import DeviceMockup, { hostOf } from './DeviceMockup';
import ProjectActions from './ProjectActions';
import ProjectMetadata from './ProjectMetadata';
import { ProjectCategory, ProjectNumber, ProjectTitle, StageLink } from './ProjectParts';
import type { Project } from '../../data/projects';

/**
 * Variant B — the split editorial layout.
 *
 * Devices on one side of the page, the whole of the project's type on the
 * other. `mirrored` swaps the two, and the section alternates it between the
 * split projects so the eye crosses the page rather than running down one
 * column.
 *
 * The phone deliberately hangs off the bottom edge of the tinted panel rather
 * than sitting inside it. That one overlap is most of what separates this from
 * a card with a picture in it.
 */
const SplitProject = ({
  project,
  total,
  mirrored = false,
}: {
  project: Project;
  total: number;
  mirrored?: boolean;
}) => (
  <div className={`container wk-split${mirrored ? ' is-mirrored' : ''}`}>
    <div
      className="wk-panel wk-split__panel"
      data-wk="panel"
      style={{ background: project.backgroundColor }}
    >
      <span
        className="wk-panel__accent"
        data-wk="deco"
        aria-hidden="true"
        style={{ background: project.accentColor }}
      />

      <StageLink
        slug={project.slug}
        title={project.title}
        className="wk-stage wk-stage--split"
      >
        <div className="wk-stage__desktop" data-wk-parallax="-12">
          <div className="wk-depth" data-wk-depth="8">
            <DeviceMockup
              kind="desktop"
              shot={project.desktopImage}
              title={project.title}
              host={hostOf(project.liveUrl)}
              sizes="(max-width: 768px) 88vw, (max-width: 1200px) 52vw, 620px"
            />
          </div>
        </div>

        {project.mobileImage ? (
          <div className="wk-stage__mobile" data-wk-parallax="30">
            <div className="wk-depth" data-wk-depth="14">
              <DeviceMockup
                kind="mobile"
                shot={project.mobileImage}
                title={project.title}
                sizes="(max-width: 768px) 24vw, 180px"
              />
            </div>
          </div>
        ) : null}
      </StageLink>
    </div>

    <div className="wk-split__type">
      <div className="wk-head__row">
        <ProjectNumber num={project.num} total={total} />
        <ProjectCategory>{project.category}</ProjectCategory>
      </div>
      <ProjectTitle title={project.title} slug={project.slug} />
      <ProjectMetadata project={project} />
      <ProjectActions project={project} />
    </div>
  </div>
);

export default SplitProject;
