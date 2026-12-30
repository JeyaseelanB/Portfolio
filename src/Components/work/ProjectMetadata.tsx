/* Author: Jeyaseelan B */
'use client';

import type { Project } from '../../data/projects';

/**
 * The words a showcase carries: one line about the project, then its stack.
 *
 * It is deliberately short. The old rail gave each project four sentences and
 * then clamped them to four lines, which is the worst of both — a paragraph
 * written to be read, truncated so it cannot be. The long version lives on
 * the case study, one click away, and this is the line that earns the click.
 *
 * `data-wk="meta"` makes the direct children the entrance timeline's stagger
 * targets, so the order they appear in here is the order they arrive in.
 */
const ProjectMetadata = ({
  project,
  className = '',
}: {
  project: Project;
  className?: string;
}) => (
  <div className={`wk-meta ${className}`.trim()} data-wk="meta">
    <p className="wk-meta__summary">{project.summary}</p>

    <ul className="wk-meta__tech">
      {project.tech.map((tech) => (
        <li key={tech}>{tech}</li>
      ))}
    </ul>
  </div>
);

export default ProjectMetadata;
