/* Author: Jeyaseelan B */
'use client';

import {
  SiReact,
  SiNextdotjs,
  SiTypescript,
  SiJavascript,
  SiSass,
  SiRedux,
  SiHtml5,
  SiCss3,
  SiGit,
} from 'react-icons/si';
import { LuCode, LuNetwork } from 'react-icons/lu';
import type { IconType } from 'react-icons';

/**
 * Name-to-glyph, kept here rather than in src/data/portfolio on purpose — the
 * same call that was made for the Skills section. Which picture stands for
 * "REST API" is a presentation decision, and threading an `IconType` through
 * the data file would make it import react-icons so that a module which never
 * renders anything could pass a component along.
 *
 * Anything unlisted falls back to the generic code glyph, so adding a
 * technology to a role is a one-line data change that cannot break this.
 */
const TECH_ICONS: Record<string, IconType> = {
  'Next.js': SiNextdotjs,
  'React.js': SiReact,
  TypeScript: SiTypescript,
  JavaScript: SiJavascript,
  SCSS: SiSass,
  Redux: SiRedux,
  HTML5: SiHtml5,
  CSS3: SiCss3,
  Git: SiGit,
  'REST API': LuNetwork,
};

type TechnologyStackProps = {
  technologies: string[];
  /** Used to give the list an accessible name that says whose stack it is. */
  company: string;
};

/**
 * A role's stack, as outlined labels.
 *
 * Deliberately not badges: transparent fill, a hairline border, muted text,
 * and yellow arriving only on hover. A dozen filled colour chips per panel is
 * the single fastest way to make an editorial layout look like a CV template,
 * which is what this section exists to stop being.
 *
 * `data-xp-chip` is what the section's entrance timeline staggers, and
 * `data-cursor="tech"` is what gives the shared custom cursor its small scale
 * step — neither is wired up here, because both belong to systems that already
 * exist once for the whole page.
 */
const TechnologyStack = ({ technologies, company }: TechnologyStackProps) => {
  if (technologies.length === 0) return null;

  return (
    <ul className="xp-tech" aria-label={`Technologies used at ${company}`}>
      {technologies.map((name) => {
        const Icon = TECH_ICONS[name] ?? LuCode;
        return (
          <li className="xp-tech__item" key={name} data-xp-chip data-cursor="tech">
            <Icon className="xp-tech__icon" aria-hidden="true" />
            {name}
          </li>
        );
      })}
    </ul>
  );
};

export default TechnologyStack;
