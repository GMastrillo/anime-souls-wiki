interface AvatarWithFrameProps {
  src: string;
  alt?: string;
  size?: number;
  frameId?: string | null;
  previewValue?: string | null;
}

const ANIM_FRAME_MAP: Record<string, string> = {
  frame_frost: 'frost',
  frame_sakura: 'sakura',
  frame_lightning: 'lightning',
  frame_inferno: 'inferno',
  frame_cosmos: 'cosmos',
  frame_aurora: 'aurora',
  frame_solar: 'solar',
  frame_monarch: 'monarch'
};

const STATIC_BORDER_MAP: Record<string, string> = {
  none: '2px solid rgba(255,255,255,0.22)',
  gold: '3px solid #f5c451',
  secret: '3px solid #ff4d6d',
  eclipse: '3px solid #c77dff',
  monarch: '3px solid #009eec',
  frame_cyan: '3px solid #009eec',
  frame_crimson: '3px solid #ef4444'
};

export function AvatarWithFrame({
  src,
  alt = '',
  size = 56,
  frameId,
  previewValue
}: AvatarWithFrameProps) {
  const isImageOverlay = Boolean(previewValue && (previewValue.startsWith('/') || previewValue.startsWith('http')));
  const animKey = previewValue?.startsWith('anim:')
    ? previewValue.slice(5)
    : (frameId ? ANIM_FRAME_MAP[frameId] : undefined);

  const staticBorder = !isImageOverlay && !animKey
    ? (previewValue && !previewValue.startsWith('anim:') ? previewValue.split(';')[0] : (frameId ? STATIC_BORDER_MAP[frameId] : undefined) ?? '2px solid rgba(255,255,255,0.22)')
    : 'none';

  return (
    <span
      className={`hub-avatar-wrap${animKey ? ` hub-frame-anim hub-frame-${animKey}` : ''}`}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        className="hub-avatar-img"
        loading="lazy"
        decoding="async"
        style={{ border: staticBorder }}
      />
      {isImageOverlay && previewValue && (
        <img
          src={previewValue}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable={false}
          className="hub-avatar-overlay"
        />
      )}
    </span>
  );
}
