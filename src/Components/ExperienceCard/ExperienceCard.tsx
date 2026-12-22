'use client';

import { useState, type KeyboardEvent } from 'react';
import { FiMapPin, FiCalendar, FiPlus } from 'react-icons/fi';
import './ExperienceCard.scss';

type ExperienceCardProps = {
  num: number;
  company: string;
  role: string;
  duration: string;
  location: string;
  points?: string[];
};

const ExperienceCard = ({
  num,
  company,
  role,
  duration,
  location,
  points = [],
}: ExperienceCardProps) => {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((v) => !v);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };

  return (
    <div
      className={`exp-row${open ? ' exp-row--open' : ''}`}
      tabIndex={0}
      role="button"
      aria-pressed={open}
      aria-label={`${company}, ${role}. Click to ${open ? 'hide' : 'view'} details`}
      onClick={toggle}
      onKeyDown={onKey}
    >
      <div className="exp-row__head">
        <span className="exp-row__num">{String(num).padStart(2, '0')}</span>

        <div className="exp-row__titles">
          <h3 className="exp-row__company">{company}</h3>
          <p className="exp-row__role">{role}</p>
        </div>

        <div className="exp-row__meta">
          <span className="exp-row__meta-item">
            <FiCalendar aria-hidden="true" /> {duration}
          </span>
          <span className="exp-row__meta-item">
            <FiMapPin aria-hidden="true" /> {location}
          </span>
        </div>

        <span className="exp-row__toggle" aria-hidden="true">
          <FiPlus />
        </span>
      </div>

      <div className="exp-row__panel">
        <ul className="exp-row__points">
          {points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default ExperienceCard;
