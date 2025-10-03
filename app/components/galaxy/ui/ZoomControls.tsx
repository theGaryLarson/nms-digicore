"use client";
type Props = {
  onZoomIn?: () => void;
  onZoomOut?: () => void;
};

export default function ZoomControls({ onZoomIn, onZoomOut }: Props) {
  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" className="panel panel-pad" onClick={onZoomOut} aria-label="Zoom out">−</button>
      <button type="button" className="panel panel-pad" onClick={onZoomIn} aria-label="Zoom in">+</button>
    </div>
  );
}

