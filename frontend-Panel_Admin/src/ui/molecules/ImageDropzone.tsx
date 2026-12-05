import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  ImageIcon,
  Loader2,
  Maximize2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/cn';
import { validateImageFile } from '../../lib/validators';
import { Button } from '../atoms/Button';
import { Modal } from '../organisms/Modal';

export interface ImageDropzoneProps {
  label: string;
  description?: string;
  imageUrl: string | null;
  isUploading?: boolean;
  onSelectFile: (file: File) => void | Promise<void>;
  onRefreshUrl?: () => void | Promise<void>;
  emptyHint?: string;
  aspectClassName?: string;
  className?: string;
}

/**
 * Zona de carga y previsualización Apple Glass para imágenes (JPEG/PNG/WEBP <= 5 MB).
 * Incluye drag & drop, visor ampliado (lightbox) y recuperación de Signed URLs expiradas.
 */
export function ImageDropzone({
  label,
  description,
  imageUrl,
  isUploading = false,
  onSelectFile,
  onRefreshUrl,
  emptyHint = 'Arrastra una imagen o haz clic para seleccionar (JPEG, PNG, WEBP · máx. 5 MB)',
  aspectClassName = 'aspect-[16/10]',
  className,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);

  const handleFile = (file?: File) => {
    if (!file || isUploading) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    void onSelectFile(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    handleFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    handleFile(file);
  };

  const handleRefresh = async () => {
    if (!onRefreshUrl) return;
    setRefreshing(true);
    try {
      await onRefreshUrl();
      setImageError(false);
    } finally {
      setRefreshing(false);
    }
  };

  const hasValidImage = Boolean(imageUrl && !imageError);

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            {label}
          </p>
          {description && (
            <p className="text-xs text-[var(--text-secondary)]">{description}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {hasValidImage && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              title="Ampliar imagen"
              aria-label={`Ampliar ${label}`}
              className="glass-pill flex h-8 w-8 items-center justify-center rounded-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
          )}
          {onRefreshUrl && imageUrl && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refrescar enlace firmado"
              aria-label={`Refrescar ${label}`}
              className="glass-pill flex h-8 w-8 items-center justify-center rounded-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')}
                strokeWidth={1.85}
              />
            </button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="hidden"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => {
          if (!hasValidImage && !isUploading) inputRef.current?.click();
        }}
        className={cn(
          'relative overflow-hidden rounded-[16px] border transition-all',
          aspectClassName,
          isDragging
            ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]/10 ring-2 ring-[var(--focus-ring)]'
            : hasValidImage
              ? 'border-[var(--border-subtle)] bg-black/20'
              : 'border-dashed border-[var(--border-dashed)] bg-[var(--bg-surface-muted)] hover:border-[var(--brand-yellow)]/60 cursor-pointer',
        )}
      >
        {hasValidImage && imageUrl ? (
          <>
            <img
              src={imageUrl}
              alt={label}
              onError={() => setImageError(true)}
              onClick={() => setZoomOpen(true)}
              className="h-full w-full cursor-zoom-in object-cover transition-transform duration-300 hover:scale-[1.02]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                disabled={isUploading}
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                className="bg-black/60 text-white border-white/20 hover:bg-black/80"
              >
                Reemplazar
              </Button>
            </div>
          </>
        ) : imageError && imageUrl ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-4 text-center">
            <ImageIcon className="h-7 w-7 text-[var(--text-tertiary)]" />
            <p className="max-w-[26ch] text-xs text-[var(--text-secondary)]">
              El enlace temporal expiró o no pudo cargarse.
            </p>
            <div className="flex items-center gap-2">
              {onRefreshUrl && (
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={refreshing}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleRefresh();
                  }}
                >
                  Refrescar enlace
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
              >
                Subir nueva
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-5 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--brand-yellow)]">
              <Upload className="h-4 w-4" strokeWidth={1.85} />
            </div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Subir imagen
            </p>
            <p className="max-w-[28ch] text-[11.5px] leading-snug text-[var(--text-secondary)]">
              {emptyHint}
            </p>
          </div>
        )}

        {isUploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 backdrop-blur-xs">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-lime)]" />
            <span className="text-xs font-medium text-white">
              Subiendo archivo...
            </span>
          </div>
        )}
      </div>

      {/* Modal lightbox para inspección detallada */}
      <Modal
        open={zoomOpen && hasValidImage}
        onClose={() => setZoomOpen(false)}
        title={label}
        description={description}
        size="lg"
      >
        {imageUrl && (
          <div className="flex flex-col items-center gap-4">
            <img
              src={imageUrl}
              alt={label}
              className="max-h-[68vh] w-full rounded-[14px] border border-[var(--border-subtle)] bg-black/30 object-contain"
            />
            <div className="flex w-full items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setZoomOpen(false)}>
                Cerrar vista
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
