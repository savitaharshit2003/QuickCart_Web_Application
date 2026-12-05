interface ProductThumbProps {
  emoji: string;
  imageUrl?: string;
  imageBg?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ProductThumb({
  emoji,
  imageUrl,
  imageBg = '#F4F6FB',
  alt,
  size = 'md',
}: ProductThumbProps) {
  const fontSize = size === 'sm' ? '22px' : size === 'lg' ? '56px' : '42px';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: imageBg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={alt}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <span style={{ fontSize, lineHeight: 1 }} role="img" aria-label={alt}>
          {emoji}
        </span>
      )}
    </div>
  );
}
