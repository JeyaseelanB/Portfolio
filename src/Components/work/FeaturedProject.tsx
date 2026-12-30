/* Author: Jeyaseelan B */
'use client';

import DeviceMockup, { hostOf } from './DeviceMockup';
import ProjectActions from './ProjectActions';
import ProjectMetadata from './ProjectMetadata';
import { ProjectCategory, ProjectNumber, ProjectTitle, StageLink } from './ProjectParts';
import type { Project } from '../../data/projects';

/**
 * Variant A — the full-width featured showcase.
 *
 * Title first and large, then a panel that runs edge to edge of the page with
 * the devices stacked over it, then a thin line of information under it. The
 * panel is the project's own brand colour, so two featured projects in the
 * same section do not read as the same slide twice.
 *
 * `mirrored` flips which side the phone overlaps from. The section alternates
 * it, which is the cheapest way to stop the second featured project reading as
 * a repeat of the first.
 */
const FeaturedProject = ({
  project,
  total,
  mirrored = false,
}: {
  project: Project;
  total: number;
  mirrored?: boolean;
}) => (
  <>
    <header className="container wk-head">
      <div className="wk-head__row">
        <ProjectNumber num={project.num} total={total} />
        <ProjectCategory>{project.category}</ProjectCategory>
      </div>
      <ProjectTitle title={project.title} slug={project.slug} className="wk-title--xl" />
    </header>

    {/* The panel bleeds to the page edges; the devices inside stay on the
        1440px grid everything else is set on. */}
    <div
      className="wk-panel wk-panel--bleed"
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
        className={`container wk-stage wk-stage--featured${mirrored ? ' is-mirrored' : ''}`}
      >
        <div className="wk-stage__desktop" data-wk-parallax="-16">
          <div className="wk-depth" data-wk-depth="9">
            <DeviceMockup
              kind="desktop"
              shot={project.desktopImage}
              title={project.title}
              host={hostOf(project.liveUrl)}
              sizes="(max-width: 768px) 92vw, (max-width: 1200px) 76vw, 960px"
            />
          </div>
        </div>

        {project.tabletImage ? (
          <div className="wk-stage__tablet" data-wk-parallax="20">
            <div className="wk-depth" data-wk-depth="13">
              <DeviceMockup
                kind="tablet"
                shot={project.tabletImage}
                title={project.title}
                sizes="(max-width: 768px) 30vw, 260px"
              />
            </div>
          </div>
        ) : null}

        {project.mobileImage ? (
          <div className="wk-stage__mobile" data-wk-parallax="34">
            <div className="wk-depth" data-wk-depth="15">
              <DeviceMockup
                kind="mobile"
                shot={project.mobileImage}
                title={project.title}
                sizes="(max-width: 768px) 26vw, 200px"
              />
            </div>
          </div>
        ) : null}
      </StageLink>
    </div>

    <footer className="container wk-foot">
      <ProjectMetadata project={project} />
      <ProjectActions project={project} />
    </footer>
  </>
);

export default FeaturedProject;
