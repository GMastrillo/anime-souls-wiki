import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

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

// Global shared cache of shop_items frame preview_values so every AvatarWithFrame
// resolves overlay PNG/APNG/WebP frames automatically without prop drilling.
let frameCache: Record<string, string> | null = null;
let framePromise: Promise<Record<string, string>> | null = null;

function loadFrameCache(): Promise<Record<string, string>> {
  if (frameCache) return Promise.resolve(frameCache);
  if (framePromise) return framePromise;
  if (!supabase) return Promise.resolve({});

  framePromise = (async () => {
    const { data } = await supabase
      .from('shop_items')
      .select('id, preview_value')
      .eq('category', 'frame')
      .eq('is_active', true);
    const map: Record<string, string> = {};
    for (const row of (data ?? []) as { id: string; preview_value: string }[]) {
      map[row.id] = row.preview_value;
    }
    frameCache = map;
    return map;
  })();

  return framePromise;
}

export function AvatarWithFrame({
  src,
  alt = '',
  size = 56,
  frameId,
  previewValue
}: AvatarWithFrameProps) {
  const needsLookup = Boolean(!previewValue && frameId && !ANIM_FRAME_MAP[frameId] && !STATIC_BORDER_MAP[frameId]);
  const [resolvedPreview, setResolvedPreview] = useState<string | null>(
    () => (previewValue ?? (frameId && frameCache ? frameCache[frameId] ?? null : null))
  );

  useEffect(() => {
    if (previewValue) {
      setResolvedPreview(previewValue);
      return;
    }
    if (!frameId || !needsLookup) {
      setResolvedPreview(null);
      return;
    }
    if (frameCache) {
      setResolvedPreview(frameCache[frameId] ?? null);
      return;
    }
    let active = true;
    void loadFrameCache().then((map) => {
      if (active) setResolvedPreview(map[frameId] ?? null);
    });
    return () => { active = false; };
  }, [frameId, previewValue, needsLookup]);

  const effectivePreview = previewValue ?? resolvedPreview;
  const isImageOverlay = Boolean(effectivePreview && (effectivePreview.startsWith('/') || effectivePreview.startsWith('http')));
  const animKey = effectivePreview?.startsWith('anim:')
    ? effectivePreview.slice(5)
    : (frameId ? ANIM_FRAME_MAP[frameId] : undefined);

  const staticBorder = !isImageOverlay && !animKey
    ? (effectivePreview && !effectivePreview.startsWith('anim:') ? effectivePreview.split(';')[0] : (frameId ? STATIC_BORDER_MAP[frameId] : undefined) ?? '2px solid rgba(255,255,255,0.22)')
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
      {isImageOverlay && effectivePreview && (
        <img
          src={effectivePreview}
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
