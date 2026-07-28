import React, { useState } from 'react';
import { FiMapPin, FiCalendar, FiRefreshCw } from 'react-icons/fi';
import './ExperienceCard.scss';

const ExperienceCard = ({ num, company, role, duration, location, points = [] }) => {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((v) => !v);
  const onKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };

  return (
    <div
      className={`exp-card${flipped ? ' exp-card--flipped' : ''}`}
      tabIndex={0}
      role="button"
      aria-pressed={flipped}
      aria-label={`${company}, ${role}. Click to ${flipped ? 'hide' : 'view'} details`}
      onClick={toggle}
      onKeyDown={onKey}
    >
      <div className="exp-card__inner">
        <div className="exp-card__face exp-card__face--front">
          <button
            type="button"
            className="exp-card__flip-icon"
            onClick={(e) => { e.stopPropagation(); toggle(); }}
            aria-label="Flip card"
          >
            <FiRefreshCw />
          </button>
          <span className="exp-card__num">{String(num).padStart(2, '0')}</span>
          <div className="exp-card__front-body">
            <h3 className="exp-card__company">{company}</h3>
            <p className="exp-card__role">{role}</p>
          </div>
          <span className="exp-card__hint">Click to view details</span>
        </div>

        <div className="exp-card__face exp-card__face--back">
          <button
            type="button"
            className="exp-card__flip-icon exp-card__flip-icon--back"
            onClick={(e) => { e.stopPropagation(); toggle(); }}
            aria-label="Flip card back"
          >
            <FiRefreshCw />
          </button>
          <h3 className="exp-card__company exp-card__company--back">{company}</h3>
          <p className="exp-card__role exp-card__role--back">{role}</p>
          <div className="exp-card__meta">
            <span className="exp-card__meta-item">
              <FiCalendar aria-hidden="true" /> {duration}
            </span>
            <span className="exp-card__meta-item">
              <FiMapPin aria-hidden="true" /> {location}
            </span>
          </div>
          <ul className="exp-card__points">
            {points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ExperienceCard;
