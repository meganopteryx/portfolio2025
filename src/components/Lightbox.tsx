import { useState } from 'react';
import './Lightbox.css';

interface LightboxProps {
  title: string;
  description?: string;
  images: { source: string; caption?: string; alt?: string }[];
  startIndex?: number;
}

export default function Lightbox({ title, description, images, startIndex = 0 }: LightboxProps) {
  const [index, setIndex] = useState(startIndex);

  if (images.length === 0) return null;

  const current = images[index];
  const goPrev = () => setIndex((i) => (i - 1 + images.length) % images.length);
  const goNext = () => setIndex((i) => (i + 1) % images.length);

  return (
    <div className="modal-body custom-scrollbar lightbox">
      <div className="lightbox-header">
        <h2 className="lightbox-title">{title}</h2>
        {description && <p className="lightbox-description">{description}</p>}
      </div>

      <div className="lightbox-viewer">
        {images.length > 1 && (
          <button
            type="button"
            className="lightbox-nav lightbox-nav-prev"
            onClick={goPrev}
            aria-label="Previous image"
          >
            ‹
          </button>
        )}
        <img
          className="lightbox-image"
          src={current.source}
          alt={current.alt ?? current.caption ?? `${title} image ${index + 1}`}
        />
        {images.length > 1 && (
          <button
            type="button"
            className="lightbox-nav lightbox-nav-next"
            onClick={goNext}
            aria-label="Next image"
          >
            ›
          </button>
        )}
      </div>

      {current.caption && <p className="lightbox-caption">{current.caption}</p>}
      {images.length > 1 && (
        <p className="lightbox-counter">
          {index + 1} / {images.length}
        </p>
      )}
    </div>
  );
}
