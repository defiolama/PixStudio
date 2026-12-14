import { FileSpreadsheet, X, AlertTriangle, Download } from "lucide-react";

interface CsvDialogProps {
  filenames: string[];
  onDownload: () => void;
  onDismiss: () => void;
}

/**
 * Shown when a user drops more than 10 images. Offers a CSV template
 * pre-seeded with the real filenames of everything they selected.
 */
export default function CsvDialog({ filenames, onDownload, onDismiss }: CsvDialogProps) {
  const preview = filenames.slice(0, 6);
  const extra = filenames.length - preview.length;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center surface backdrop-blur-sm p-4"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="toast-pop w-full max-w-[380px] rounded-2xl glass glass-sheen border border-linelight shadow-[0_24px_64px_rgba(91,45,165,0.7)] p-4 flex flex-col gap-3"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="w-9 h-9 rounded-xl clay clay-sm !bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
            <AlertTriangle size={17} className="text-amber-500" />
          </span>
          <button
            onClick={onDismiss}
            className="w-6 h-6 clay clay-sm text-faint hover:text-accent flex items-center justify-center transition-colors"
          >
            <X size={12} />
          </button>
        </div>

        <div>
          <h2 className="text-[13px] font-semibold text-ink-strong leading-snug">
            Batch Mode for More than 10 Images should use csv upload
          </h2>
          <p className="text-[10.5px] text-faint leading-relaxed mt-1.5">
            You selected <span className="text-ink-strong font-semibold tabular-nums">{filenames.length}</span>{" "}
            images. Download the CSV template pre-filled with your filenames, set the text and styling
            for each, then re-upload it with your images to process the whole batch.
          </p>
        </div>

        {preview.length > 0 && (
          <div className="clay-inset px-2.5 py-2 flex flex-col gap-1">
            {preview.map((n) => (
              <span key={n} className="text-[9.5px] text-dim truncate flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-accent shrink-0" />
                {n}
              </span>
            ))}
            {extra > 0 && (
              <span className="text-[9.5px] text-faint">+ {extra} more file{extra === 1 ? "" : "s"}</span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 pt-0.5">
          <button
            onClick={() => {
              onDownload();
              onDismiss();
            }}
            className="flex-1 h-9 btn-accent text-[11.5px] font-semibold text-white flex items-center justify-center gap-1.5 hover:brightness-110 transition-all"
          >
            <Download size={13} />
            Download CSV ({filenames.length})
          </button>
          <button
            onClick={onDismiss}
            className="h-9 px-3 clay clay-sm text-[11px] font-medium text-dim hover:text-accent flex items-center gap-1.5"
          >
            <FileSpreadsheet size={12} />
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
