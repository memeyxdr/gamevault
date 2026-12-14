import React from 'react';

interface ChristmasTreeIconProps {
  className?: string;
  /** Set to false for a still tree, for example in a list header. */
  animated?: boolean;
}

const BULBS: { x: number; y: number; color: string; delay: number }[] = [
  { x: 12, y: 6.6, color: '#fbbf24', delay: 0 },
  { x: 10.2, y: 9.7, color: '#f87171', delay: 0.35 },
  { x: 13.8, y: 9.5, color: '#4ade80', delay: 0.7 },
  { x: 9.3, y: 12.7, color: '#60a5fa', delay: 1.05 },
  { x: 14.4, y: 12.6, color: '#fbbf24', delay: 0.5 },
  { x: 8.6, y: 15.9, color: '#f87171', delay: 1.4 },
  { x: 12, y: 15.5, color: '#4ade80', delay: 0.9 },
  { x: 15.3, y: 15.9, color: '#60a5fa', delay: 0.2 },
];

/**
 * Small Christmas tree for the navigation. The bulbs glow on their own
 * staggered timing, so this is the only nav icon with moving lights.
 */
export const ChristmasTreeIcon: React.FC<ChristmasTreeIconProps> = ({
  className = 'h-5 w-5',
  animated = true,
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
    {/* Tree body, drawn in the rail's text color */}
    <path
      d="M12 2.2 9.1 7.3h1.5L7.2 12.4h1.6L5.1 17.6h13.8l-3.7-5.2h1.6l-3.4-5.1h1.5L12 2.2Z"
      fill="currentColor"
    />
    <rect x="11" y="17.4" width="2" height="3.1" rx="0.6" fill="currentColor" opacity="0.75" />

    {/* Star */}
    <path
      d="M12 0.6l0.8 1.7 1.8 0.2-1.3 1.3 0.3 1.8L12 4.7l-1.6 0.9 0.3-1.8L9.4 2.5l1.8-0.2L12 0.6Z"
      fill="#fbbf24"
      className={animated ? 'gv-tree-star' : undefined}
    />

    {/* Glowing bulbs */}
    {BULBS.map((bulb, index) => (
      <circle
        key={index}
        cx={bulb.x}
        cy={bulb.y}
        r="1.15"
        fill="currentColor"
        style={{
          color: bulb.color,
          animationDelay: animated ? `${bulb.delay}s` : undefined,
        }}
        className={animated ? 'gv-tree-bulb' : undefined}
      />
    ))}
  </svg>
);
