import { useEffect, useRef, useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import { useLang } from '../context/LangContext';

const LABELS = {
  en: {
    title: 'Edit image',
    reset: 'Reset',
    cancel: 'Cancel',
    apply: 'Apply',
    hint: 'Drag to reposition · slide to zoom'
  },
  pt: {
    title: 'Editar imagem',
    reset: 'Redefinir',
    cancel: 'Cancelar',
    apply: 'Aplicar',
    hint: 'Arraste para posicionar · deslize para zoom'
  },
  es: {
    title: 'Editar imagen',
    reset: 'Restablecer',
    cancel: 'Cancelar',
    apply: 'Aplicar',
    hint: 'Arrastra para mover · desliza para zoom'
  }
};

interface ImageCropModalProps {
  file: File | null;
  shape: 'circle' | 'banner';
  onCancel: () => void;
  onApply: (croppedFile: File) => void;
}

export function ImageCropModal({ file, shape, onCancel, onApply }: ImageCropModalProps) {
  const { lang } = useLang();
  const t = LABELS[lang];

  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false, startX: 0, startY: 0, origX: 0, origY: 0
  });
  const imgRef = useRef<HTMLImageElement | null>(null);

  const boxW = shape === 'circle' ? 280 : 360;
  const boxH = shape === 'circle' ? 280 : 120;

  useEffect(() => {
    if (!file) {
      setImgUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!file || !imgUrl) return null;

  const baseScale = Math.max(boxW / natural.w, boxH / natural.h);
  const displayScale = baseScale * zoom;

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, origX: offset.x, origY: offset.y };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    setOffset({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY)
    });
  }

  function onPointerUp() {
    dragRef.current.active = false;
  }

  function handleApply() {
    const img = imgRef.current;
    if (!img) return;
    const outW = shape === 'circle' ? 512 : 1500;
    const outH = shape === 'circle' ? 512 : 500;
    const ratio = outW / boxW;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#1c1d21';
    ctx.fillRect(0, 0, outW, outH);
    ctx.save();
    ctx.translate(outW / 2 + offset.x * ratio, outH / 2 + offset.y * ratio);
    ctx.rotate((rotation * Math.PI) / 180);
    const drawW = natural.w * displayScale * ratio;
    const drawH = natural.h * displayScale * ratio;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const baseName = file!.name.replace(/\.[^.]+$/, '');
        const cropped = new File([blob], `${baseName}.webp`, { type: 'image/webp' });
        onApply(cropped);
      },
      'image/webp',
      0.92
    );
  }

  return (
    <div className="hub-modal-backdrop" role="dialog" aria-modal="true" style={{ zIndex: 140 }} onClick={onCancel}>
      <div className="hub-modal" style={{ maxWidth: 440, padding: 20 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>{t.title}</h2>
          <button type="button" className="hub-btn" style={{ padding: 5 }} onClick={onCancel} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {/* Crop Viewport */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: shape === 'circle' ? 300 : 200,
            background: '#111216',
            display: 'grid',
            placeItems: 'center',
            overflow: 'hidden',
            cursor: 'grab',
            userSelect: 'none',
            touchAction: 'none',
            borderRadius: 4,
            border: '1px solid #33343a'
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <img
            ref={imgRef}
            src={imgUrl}
            alt="Crop preview"
            draggable={false}
            onLoad={(e) => {
              const el = e.currentTarget;
              setNatural({ w: el.naturalWidth || 1, h: el.naturalHeight || 1 });
            }}
            style={{
              width: natural.w * displayScale,
              height: natural.h * displayScale,
              maxWidth: 'none',
              transform: `translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg)`,
              pointerEvents: 'none'
            }}
          />
          {/* Cutout Frame Guide */}
          <div
            style={{
              position: 'absolute',
              width: boxW,
              height: boxH,
              borderRadius: shape === 'circle' ? '50%' : 2,
              border: '2px solid rgba(255,255,255,0.9)',
              boxShadow: '0 0 0 999px rgba(0,0,0,0.6)',
              pointerEvents: 'none'
            }}
          />
        </div>

        <p style={{ margin: '8px 0 12px', fontSize: 11.5, color: 'rgba(255,255,255,0.55)', textAlign: 'center' }}>
          {t.hint}
        </p>

        {/* Zoom Slider + Rotate */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            style={{ flex: 1, accentColor: '#009eec' }}
          />
          <button
            type="button"
            className="hub-btn"
            style={{ padding: 6 }}
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="Rotate 90°"
          >
            <RotateCw size={15} />
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="hub-btn"
            style={{ background: 'transparent', borderColor: 'transparent', color: '#009eec' }}
            onClick={() => {
              setZoom(1);
              setRotation(0);
              setOffset({ x: 0, y: 0 });
            }}
          >
            {t.reset}
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="hub-btn" onClick={onCancel}>{t.cancel}</button>
            <button type="button" className="hub-btn hub-btn-primary" onClick={handleApply}>{t.apply}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
