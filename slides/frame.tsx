import React, { createContext, useContext } from 'react';
import './theme.css';

export const Language = createContext(false);
export const useText = () => {
  const en = useContext(Language);
  return (zh: string, english: string) => (en ? english : zh);
};

export function Scene({
  label,
  title,
  hint,
  children,
}: {
  label: string;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  const t = useText();
  return (
    <div className="talk" data-series={label.slice(0, 2)} data-page={label.slice(-2)}>
      <div className="sheet">
        <div className="eyebrow">
          <span>{label.split('·')[0]}</span>{' '}
          <span>
            {t('互動模擬', 'SIMULATION')}　/　{label.slice(-2)}
          </span>
        </div>
        <h1>{title}</h1>
        <div className="stage">{children}</div>
        <p className="take">{hint}</p>
      </div>
    </div>
  );
}

export function Pick({
  items,
  value,
  change,
}: {
  items: string[];
  value: number;
  change: (n: number) => void;
}) {
  return (
    <div className="choices">
      {items.map((item, i) => (
        <button key={item} type="button" aria-pressed={i === value} onClick={() => change(i)}>
          {item}
        </button>
      ))}
    </div>
  );
}

export function Network({
  paths,
  active,
  source,
  end,
}: {
  paths: string[];
  active: number;
  source: string;
  end?: string;
}) {
  const ys = paths.length === 2 ? [44, 156] : [30, 100, 170];
  return (
    <div className={'network' + (end ? ' merge' : '')}>
      <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
        {ys.map((y, i) => {
          const d =
            'M80 100 H120 C185 100 178 ' +
            y +
            ' 253 ' +
            y +
            ' H300' +
            (end ? ' H347 C422 ' + y + ' 415 100 480 100 H520' : '');
          return (
            <g key={i}>
              <path d={d} className="wire" />
              {active === i && (
                <>
                  <path d={d} className="signal" pathLength="1" />
                  <path d={d} className="pulse" pathLength="1" />
                </>
              )}
            </g>
          );
        })}
      </svg>
      <span className="origin">{source}</span>
      {paths.map((name, i) => (
        <span
          key={name}
          className={'node ' + (active === i ? 'lit' : '')}
          style={{ top: ys[i]! * 0.5 + '%' }}
        >
          {name}
        </span>
      ))}
      {end && <span className="destination">{end}</span>}
    </div>
  );
}
