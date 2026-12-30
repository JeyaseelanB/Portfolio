/* Author: Jeyaseelan B */
'use client';

import {
  SiCss3,
  SiFigma,
  SiGit,
  SiGithub,
  SiGitlab,
  SiHtml5,
  SiJavascript,
  SiNextdotjs,
  SiPostman,
  SiReact,
  SiRedux,
  SiSass,
  SiTailwindcss,
  SiTypescript,
} from 'react-icons/si';
import { VscCode } from 'react-icons/vsc';
import { FaBolt, FaCode, FaCubes, FaDatabase, FaLock, FaMobileAlt } from 'react-icons/fa';
import { LuNetwork } from 'react-icons/lu';
import type { IconType } from 'react-icons';

/**
 * Technology id to glyph.
 *
 * Kept here rather than in src/data/portfolio on purpose: which picture
 * stands for "Redux Toolkit" is a presentation decision, and threading an
 * `IconType` through the data module would make it import react-icons just so
 * the header and the footer — which import that module for the name and the
 * nav — could carry a pack they never render.
 *
 * Keyed by `Skill.id`, so rewording a technology's display name never
 * silently drops its logo. Anything unlisted falls back to the generic code
 * glyph, which means adding a skill to the data file stays a change that
 * cannot break this section.
 */
const SKILL_ICONS: Record<string, IconType> = {
  react: SiReact,
  nextjs: SiNextdotjs,
  typescript: SiTypescript,
  javascript: SiJavascript,
  html5: SiHtml5,
  css3: SiCss3,
  tailwind: SiTailwindcss,
  scss: SiSass,
  sass: SiSass,
  responsive: FaMobileAlt,
  redux: SiRedux,
  'redux-toolkit': SiRedux,
  'context-api': SiReact,
  git: SiGit,
  github: SiGithub,
  gitlab: SiGitlab,
  vscode: VscCode,
  postman: SiPostman,
  figma: SiFigma,
  /* The five below are practices, not products, so none of them has a logo.
     Simple Icons correctly has no mark for "authentication" — these take a
     generic glyph each, and the fact that they visibly are not logos is the
     right signal rather than a shortfall. */
  'rest-api': LuNetwork,
  authentication: FaLock,
  performance: FaBolt,
  architecture: FaCubes,
  sql: FaDatabase,
};

type SkillIconProps = {
  /** `Skill.id` from src/data/portfolio. */
  id: string;
  className?: string;
};

/**
 * One technology glyph.
 *
 * Always `aria-hidden`: every place this is rendered already carries the
 * technology's name as real text beside it, so announcing the icon as well
 * would read the name twice.
 */
const SkillIcon = ({ id, className }: SkillIconProps) => {
  const Icon = SKILL_ICONS[id] ?? FaCode;
  return <Icon className={className} aria-hidden="true" focusable="false" />;
};

export default SkillIcon;
