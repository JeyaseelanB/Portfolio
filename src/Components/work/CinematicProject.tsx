/* Author: Jeyaseelan B */
'use client';

import DeviceMockup, { hostOf } from './DeviceMockup';
import ProjectActions from './ProjectActions';
import ProjectMetadata from './ProjectMetadata';
import { ProjectCategory, ProjectNumber, ProjectTitle, StageLink } from './ProjectParts';
import type { Project } from '../../data/projects';

/**
 * Variant D — the cinematic showcase.
 *
 * A full-bleed panel in the project's own colour with everything centred on
 * it: category, number, an oversized title, then the devices stacked under it
 * and drifting against the scroll. It closes the section, which is why it is
 * the one allowed to take the whole screen.
 *
 * When the panel colour is dark the showcase sets `data-tone="dark"` on
 * itself (see ProjectShowcase) and every token in the subtree re-resolves —
 * so this component contains no dark variant of its own.
 */
const CinematicProject = ({ project, total }: { project: Project; total: number }) => (
  <div
    className="wk-panel wk-panel--bleed wk-cinematic"
    data-wk="panel"
    style={{ background: project.backgroundColor }}
  >
    <span
      className="wk-cinematic__glow"
      data-wk="deco"
      aria-hidden="true"
      style={{ background: project.accentColor }}
    />

    <div className="container wk-cinematic__inner">
      <header className="wk-cinematic__head">
        <div className="wk-head__row wk-head__row--centred">
          <ProjectNumber num={project.num} total={total} />
          <ProjectCategory>{project.category}</ProjectCategory>
        </div>
        <ProjectTitle
          title={project.title}
          slug={project.slug}
          className="wk-title--xl wk-title--centred"
        />
      </header>

      <StageLink
        slug={project.slug}
        title={project.title}
        className="wk-stage wk-stage--cinematic"
      >
        <div className="wk-stage__desktop" data-wk-parallax="-20">
          <div className="wk-depth" data-wk-depth="10">
            <DeviceMockup
              kind="desktop"
              shot={project.desktopImage}
              title={project.title}
              host={hostOf(project.liveUrl)}
              sizes="(max-width: 768px) 92vw, (max-width: 1200px) 78vw, 900px"
            />
          </div>
        </div>

        {project.mobileImage ? (
          <div className="wk-stage__mobile" data-wk-parallax="36">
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

      <footer className="wk-cinematic__foot">
        <ProjectMetadata project={project} className="wk-meta--centred" />
        <ProjectActions project={project} className="wk-actions--centred" />
      </footer>
    </div>
  </div>
);

export default CinematicProject;
