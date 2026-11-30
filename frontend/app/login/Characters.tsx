// app/login/Characters.tsx

import type { RefObject } from 'react';
import type { Mode } from './constants';

const Eye = () => <span className="lg-eye"><i /></span>;

const Brows = () => (
  <>
    <span className="lg-brow lg-brow-l" />
    <span className="lg-brow lg-brow-r" />
  </>
);

export function Characters({
  stageRef,
  mode,
}: {
  stageRef: RefObject<HTMLDivElement | null>;
  mode: Mode;
}) {
  return (
    <div className="lg-stage" ref={stageRef} data-mode={mode} aria-hidden="true">
      <div className="lg-char lg-violet">
        <div className="lg-face">
          <div className="lg-eyes"><Brows /><Eye /><Eye /></div>
          <span className="lg-mouth" />
        </div>
      </div>

      <div className="lg-char lg-ink">
        <div className="lg-face">
          <div className="lg-eyes"><Brows /><Eye /><Eye /></div>
        </div>
      </div>

      <div className="lg-char lg-dome">
        <div className="lg-face"><span className="lg-dots"><i /><i /><i /></span></div>
      </div>

      <div className="lg-char lg-bird">
        <div className="lg-face"><Eye /><span className="lg-beak" /></div>
      </div>
    </div>
  );
}