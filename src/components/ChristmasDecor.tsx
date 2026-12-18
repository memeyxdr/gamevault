import React, { useMemo } from 'react';
import { useSettings } from '../context/SettingsContext';

// White dots that fall from the top of the screen.
const FLAKE_COUNT = 48;

interface Flake {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

/**
 * Seasonal layer for GameVault: a soft red and green glow when the Christmas
 * theme is on, and falling snow while the Snowfall switch is on. It never
 * catches clicks, so links and buttons below it keep working.
 */
export const ChristmasDecor: React.FC = () => {
  const { settings } = useSettings();

  // One fixed pattern, so the flakes do not jump on every render.
  const flakes = useMemo<Flake[]>(() => {
    let seed = 20261225;
    const random = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const list: Flake[] = [];
    for (let i = 0; i < FLAKE_COUNT; i++) {
      list.push({
        left: random() * 100,
        size: 2 + random() * 3,
        duration: 9 + random() * 11,
        delay: -random() * 20,
        drift: -30 + random() * 60,
        opacity: 0.35 + random() * 0.55,
      });
    }
    return list;
  }, []);

  const showTheme = settings.christmasTheme;
  // Snow follows the Christmas theme too: when Christmas is on, snow falls.
  const showSnow = (settings.snowfall || settings.christmasTheme) && !settings.reduceMotion && !settings.performanceMode;

  if (!showTheme && !showSnow) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
      aria-hidden="true"
      data-christmas-layer="true"
    >
      {showTheme && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 6% 2%, rgba(220, 38, 38, 0.16), transparent 42%),' +
              'radial-gradient(circle at 96% 4%, rgba(250, 204, 21, 0.10), transparent 38%),' +
              'radial-gradient(circle at 92% 98%, rgba(16, 185, 129, 0.16), transparent 44%)',
          }}
        />
      )}

      {showSnow &&
        flakes.map((flake, index) => (
          <span
            key={index}
            className="gv-snowflake"
            style={
              {
                left: `${flake.left}%`,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
                animationDuration: `${flake.duration}s`,
                animationDelay: `${flake.delay}s`,
                '--gv-snow-drift': `${flake.drift}px`,
              } as React.CSSProperties
            }
          />
        ))}
    </div>
  );
};
