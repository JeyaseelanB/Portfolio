/* Author: Jeyaseelan B */
'use client';

import type { CSSProperties, ReactElement } from 'react';
import TechnologyOrbit from './TechnologyOrbit';
import ResponsivePlayground from './ResponsivePlayground';
import StateFlowDiagram from './StateFlowDiagram';
import DevelopmentToolkit from './DevelopmentToolkit';
import EngineeringSkills from './EngineeringSkills';
import { SKILL_GROUPS, type SkillCategory, type SkillLayoutVariant } from '../../data/portfolio';

/**
 * The 12-column bento.
 *
 * The grid itself is four lines of CSS; the interesting part is that the
 * mapping below is total. Every `layoutVariant` the data module can declare
 * has a component here, so a category cannot be added to
 * src/data/portfolio and then silently fail to draw — TypeScript refuses the
 * record if a variant is missing, and the data module refuses a variant that
 * is not in the union.
 *
 * Column widths come from the data too (`span`), because which card is wide
 * is a property of what is in it: the orbit needs room for two ellipses, the
 * state diagram does not. Mixing those widths is what stops five cards
 * reading as five copies of one box.
 */

const LAYOUTS: Record<SkillLayoutVariant, (props: { category: SkillCategory }) => ReactElement> = {
  orbit: TechnologyOrbit,
  responsive: ResponsivePlayground,
  'data-flow': StateFlowDiagram,
  toolkit: DevelopmentToolkit,
  engineering: EngineeringSkills,
};

/**
 * Which cards tip toward the pointer.
 *
 * Not the toolkit: every tile in it is already magnetic, and a magnetic
 * button inside a rotating parent is two transforms arguing over the same
 * pixels. Not the engineering panel either — it is the one card that is
 * mostly paragraphs, and 2.5 degrees of rotation on a block of body copy is
 * exactly where text starts to look soft.
 */
const TILTED = new Set<SkillLayoutVariant>(['orbit', 'responsive', 'data-flow']);

const SkillsBentoGrid = () => (
  <div className="sk-grid">
    {SKILL_GROUPS.map((category) => {
      const Card = LAYOUTS[category.layoutVariant];
      return (
        <div
          key={category.id}
          className="sk-grid__cell"
          /* The desktop width comes from the data as a raw column count;
             the two narrower layouts are decided in the stylesheet off this
             attribute, because "which cards may sit side by side on a
             tablet" is a question about the drawing, not about the data. */
          data-variant={category.layoutVariant}
          style={{ '--span': category.span } as CSSProperties}
          /* The tilt lives on the cell rather than on the card, so the
             rotation GSAP writes here can never collide with the entrance
             tween writing `y` and `opacity` on the card inside it. */
          data-sk-tilt={TILTED.has(category.layoutVariant) ? '2.5' : undefined}
        >
          <Card category={category} />
        </div>
      );
    })}
  </div>
);

export default SkillsBentoGrid;
