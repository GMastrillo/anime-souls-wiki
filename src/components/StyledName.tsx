import type { CSSProperties } from 'react';

export type NickStyleKind = 'solid' | 'gradient' | 'holographic';

export function getNickStyleKind(value?: string | null): NickStyleKind {
  if (!value) return 'solid';
  if (value.startsWith('holo:')) return 'holographic';
  if (value.startsWith('grad:')) return 'gradient';
  return 'solid';
}

export function getNickSwatchBackground(value?: string | null): string {
  if (!value) return '#e2e8f0';
  if (value.startsWith('holo:')) {
    const parts = value.slice(5).split(':');
    const [c1 = '#38bdf8', c2 = '#f472b6', c3 = '#fde047'] = parts;
    return `linear-gradient(120deg, ${c1} 0%, ${c2} 50%, ${c3} 100%)`;
  }
  if (value.startsWith('grad:')) {
    const parts = value.slice(5).split(':');
    const [c1 = '#38bdf8', c2 = '#c084fc'] = parts;
    return `linear-gradient(90deg, ${c1} 0%, ${c2} 100%)`;
  }
  return value;
}

interface StyledNameProps {
  name: string;
  nickColor?: string | null;
  fallbackColor?: string;
  className?: string;
  style?: CSSProperties;
}

export function StyledName({
  name,
  nickColor,
  fallbackColor = '#ffffff',
  className = '',
  style
}: StyledNameProps) {
  const kind = getNickStyleKind(nickColor);

  if (kind === 'holographic' && nickColor) {
    const [c1 = '#38bdf8', c2 = '#f472b6', c3 = '#fde047'] = nickColor.slice(5).split(':');
    return (
      <span
        className={`hub-name-holo ${className}`.trim()}
        style={{
          backgroundImage: `linear-gradient(110deg, ${c1} 0%, ${c2} 25%, ${c3} 50%, #ffffff 62%, ${c1} 75%, ${c2} 100%)`,
          filter: `drop-shadow(0 0 8px ${c2}aa) drop-shadow(0 0 14px ${c1}66)`,
          ...style
        }}
      >
        {name}
      </span>
    );
  }

  if (kind === 'gradient' && nickColor) {
    const [c1 = '#38bdf8', c2 = '#c084fc'] = nickColor.slice(5).split(':');
    return (
      <span
        className={`hub-name-grad ${className}`.trim()}
        style={{
          backgroundImage: `linear-gradient(90deg, ${c1} 0%, ${c2} 100%)`,
          ...style
        }}
      >
        {name}
      </span>
    );
  }

  return (
    <span className={className} style={{ color: nickColor || fallbackColor, ...style }}>
      {name}
    </span>
  );
}
