/* Author: Jeyaseelan B */
'use client';

import { useRef, type CSSProperties } from 'react';
import SkillIcon from './SkillIcon';
import { useMagneticEffect } from '../../hooks/useMagneticEffect';
import type { Skill, SkillCategory } from '../../data/portfolio';

/**
 * The tools card: six rows, each a logo plate and what the tool is for.
 *
 * ── why this is a list of rows and not a grid of logos ──────────────────
 * It was three columns of near-square tiles, and that shape could not hold.
 * This card shares its bento row with the state diagram, a grid stretches
 * both cells to the taller one, and the diagram is roughly 900px tall — so
 * six tiles split that height two rows at a time and every one of them came
 * out 218x324 at 1440px and 310x500 on a 1920 screen: a 48px logo and a
 * one-word label adrift in a quarter-megapixel of grey.
 *
 * Six rows divide the same slack six ways instead of two, which is the
 * whole fix — the row floor is 4.75rem and what is left over spreads thin
 * enough that nothing looks hollow at any width.
 *
 * The second thing it buys: the description is simply there. It used to be
 * folded into a `0fr` grid row behind hover, with a click to open it on
 * touch — so a third of this card's content was a gesture away on every
 * device. A row is wide enough to print the sentence, so it prints it.
 *
 * What is left of the interaction is the part worth keeping: the logo plate
 * is magnetic, and the mark takes the technology's own brand colour as the
 * cursor reaches it. `--accent` is declared per row, which is also what the
 * page's shared cursor reads off whatever is under the pointer — so the
 * cursor turns the tool's colour at the same moment the logo does, and the
 * two cannot disagree.
 */

type ToolkitProps = { category: SkillCategory };

const ToolRow = ({ skill }: { skill: Skill }) => {
  /* The plate, not the row: a magnetic pull on a 795px-wide row is a long
     slab sliding sideways, where the same pull on the 56px plate inside it
     reads as the logo leaning toward the hand. Gentle, because the plates
     sit one above the other at a 0.6rem gap. */
  const plateRef = useMagneticEffect<HTMLSpanElement>({
    strength: 7,
    textStrength: 3,
    radius: 60,
  });

  return (
    <li
      className="sk-tool"
      data-sk-stagger
      data-cursor="tech"
      style={skill.brandColor ? ({ '--accent': skill.brandColor } as CSSProperties) : undefined}
    >
      <span className="sk-tool__plate" ref={plateRef} aria-hidden="true">
        <span className="sk-tool__mark" data-magnetic-text>
          <SkillIcon id={skill.id} className="sk-tool__icon" />
        </span>
      </span>

      <span className="sk-tool__text">
        <span className="sk-tool__name">{skill.name}</span>
        <span className="sk-tool__desc">{skill.description}</span>
      </span>
    </li>
  );
};

const DevelopmentToolkit = ({ category }: ToolkitProps) => {
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <article
      className="sk-card sk-card--toolkit"
      data-sk="card"
      ref={cardRef}
      aria-labelledby={`sk-title-${category.id}`}
    >
      <div className="sk-card__head">
        <span className="sk-card__index">04</span>
        <h3 className="sk-card__title" id={`sk-title-${category.id}`}>
          {category.title}
        </h3>
        <p className="sk-card__note">{category.description}</p>
      </div>

      <ul className="sk-tools">
        {category.skills.map((skill) => (
          <ToolRow key={skill.id} skill={skill} />
        ))}
      </ul>
    </article>
  );
};

export default DevelopmentToolkit;
