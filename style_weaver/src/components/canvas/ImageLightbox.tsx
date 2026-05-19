import React from 'react';

interface ImageLightboxProps {
  src: string;
  alt?: string;
  onClose: () => void;
}

const ImageLightbox: React.FC<ImageLightboxProps> = ({ src, alt, onClose }) => {
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    a.download = `fashion-${Date.now()}.png`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
        <img
          src={src}
          alt={alt || 'Preview'}
          className="max-h-[85vh] max-w-[85vw] rounded-lg object-contain shadow-2xl"
        />
        <div className="absolute -top-10 right-0 flex gap-2">
          <button
            onClick={handleDownload}
            className="rounded-full bg-[var(--canvas-accent)] px-3 py-1 text-xs font-bold text-black hover:bg-[#b8ef47] transition-colors"
          >
            ⬇ Download
          </button>
          <button
            onClick={onClose}
            className="rounded-full bg-[#2a2d3a] px-3 py-1 text-xs text-white hover:bg-[#3a3d4a] transition-colors"
          >
            ✕ Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageLightbox;
