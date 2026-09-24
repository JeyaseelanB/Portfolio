import React from 'react';
import './ProgressiveBlur.scss';

/**
 * Layered backdrop blur that fades out down the top edge of the viewport,
 * so content dissolves under the fixed header instead of cutting off.
 */
const ProgressiveBlur = () => (
  <div className="progressive-blur" aria-hidden="true">
    <div className="progressive-blur__layer progressive-blur__layer--1" />
    <div className="progressive-blur__layer progressive-blur__layer--2" />
    <div className="progressive-blur__layer progressive-blur__layer--3" />
    <div className="progressive-blur__layer progressive-blur__layer--4" />
    <div className="progressive-blur__layer progressive-blur__layer--5" />
  </div>
);

export default ProgressiveBlur;
