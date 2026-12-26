/* A product's photos, versions and price. Picking a version shows its photo, and the other way round. */
import { useState, type ReactNode } from 'react';
import type { ProductPhoto, ProductVersion } from '../lib/products';
import Button from './Button';
import Lightbox from './Lightbox';
import { ModalProvider } from './modal/ModalContext';
import useModal from './modal/useModal';
import './ProductView.css';

/* group is the dropdown heading it goes under, e.g. "Made to order" */
type Version = ProductVersion & { status: string; group: string };

export interface ProductViewProps {
  name: string;
  /* What to show until a version is picked */
  price: string;
  status: string;
  /* Set when it's in stock but can be made too */
  priceToMake?: string;
  leadTime?: string;
  photos: (ProductPhoto & { thumbnail: string; large: string; full: string })[];
  versions: Version[];
  /* Slots, already built as HTML */
  description?: ReactNode;
  children?: ReactNode;
}

export default function ProductView(props: ProductViewProps) {
  return (
    <ModalProvider>
      <View {...props} />
    </ModalProvider>
  );
}

function View({
  name,
  price,
  status,
  priceToMake,
  leadTime,
  photos,
  versions,
  description,
  children,
}: ProductViewProps) {
  const { openModal } = useModal();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [picked, setPicked] = useState<Version>();

  const photo = photos[photoIndex];
  const shown = picked ?? { price, status, priceToMake };
  // The versions list their own counts, so this keeps the total unless the picked one is out of stock
  const shownStatus = picked && picked.availability !== 'in-stock' ? picked.status : status;
  const subject = `Question about ${name}${picked ? ` (${picked.name})` : ''}`;

  const versionGroups = (['in-stock', 'made-to-order', 'sold-out'] as const)
    .map((availability) => versions.filter((version) => version.availability === availability))
    .filter((group) => group.length > 0);

  const pickVersion = (version: Version | undefined) => {
    setPicked(version);
    setPhotoIndex(version?.photos[0] ?? 0);
  };

  const pickPhoto = (index: number) => {
    setPhotoIndex(index);
    // A group photo can belong to several versions, so it doesn't pick one
    const owners = versions.filter((version) => version.photos.includes(index));
    if (owners.length === 1) setPicked(owners[0]);
  };

  const openPhoto = () =>
    openModal(
      <Lightbox
        title={name}
        images={photos.map(({ full, alt }) => ({ source: full, alt }))}
        startIndex={photoIndex}
      />,
    );

  return (
    <div className="productView">
      {photo && (
        <div className="productView-photos">
          <button type="button" className="productView-photo" onClick={openPhoto} aria-label="View full photo">
            <img src={photo.large} alt={photo.alt} />
          </button>
          {photos.length > 1 && (
            <div className="productView-thumbnails">
              {photos.map((p, index) => (
                <button
                  key={p.url}
                  type="button"
                  className="productView-thumbnail"
                  onClick={() => pickPhoto(index)}
                  aria-label={`Show photo ${index + 1}: ${p.alt}`}
                  aria-current={index === photoIndex}
                >
                  <img src={p.thumbnail} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="productView-info">
        <div aria-live="polite">
          <p className="productView-price">{shown.price}</p>
          <p className="productView-status">{shownStatus}</p>
          {shown.priceToMake && <p>Can also be made to order: {shown.priceToMake}</p>}
        </div>
        {leadTime && <p className="productView-leadTime">Made-to-order lead time: {leadTime}</p>}
        {description}

        {versions.length > 0 && (
          <label className="productView-versions">
            <span>Choose one</span>
            <select
              value={picked?.id ?? ''}
              onChange={(event) => pickVersion(versions.find(({ id }) => id === event.target.value))}
            >
              <option value="">Select an option</option>
              {versionGroups.map((group) => (
                <optgroup key={group[0].availability} label={group[0].group}>
                  {group.map((version) => (
                    <option key={version.id} value={version.id}>
                      {version.name}, {version.price}
                      {version.left ? `, ${version.left} left` : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}

        {children}

        <Button
          variant="primary"
          href={`mailto:meganopteryx@gmail.com?subject=${encodeURIComponent(subject)}`}
        >
          Ask about this
        </Button>
      </div>
    </div>
  );
}
