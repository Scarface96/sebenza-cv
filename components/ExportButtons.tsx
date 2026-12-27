import { useState } from "react";
import { Download, ExternalLink, FileText } from "lucide-react";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import { postDocumentExport } from "../endpoints/documents/export_POST.schema";
import { toast } from "../helpers/toast";
import styles from "./ExportButtons.module.css";

type Format = "pdf" | "docx";

interface Props {
  documentId: number;
  /** Z83s only come as the official PDF. */
  pdfOnly?: boolean;
  /** Client access (order number + cellphone). Leave out in the owner's dashboard. */
  reference?: string;
  phone?: string;
  /** Save unsaved edits first, so the file matches the screen. */
  beforeExport?: () => Promise<void>;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Builds the Word/PDF file on the server, then shows an "Open" link. A real link the person taps
 * works in every browser and inside the phone app, where pop-ups opened after a wait are blocked.
 */
export function ExportButtons({ documentId, pdfOnly, reference, phone, beforeExport, size = "sm", className }: Props) {
  const [busy, setBusy] = useState<Format | null>(null);
  const [ready, setReady] = useState<Partial<Record<Format, { url: string; at: number }>>>({});

  const make = async (format: Format) => {
    setBusy(format);
    try {
      if (beforeExport) await beforeExport();
      const r = await postDocumentExport({ documentId, format, reference, phone });
      setReady((p) => ({ ...p, [format]: { url: r.url, at: Date.now() } }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't create the file");
    } finally {
      setBusy(null);
    }
  };

  const fresh = (f: Format) => {
    const r = ready[f];
    return r && Date.now() - r.at < 50 * 60 * 1000 ? r.url : null;
  };

  const button = (format: Format, label: string) => {
    const url = fresh(format);
    if (url) {
      return (
        <Button asChild size={size} shape="pill" className={styles.open}>
          <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => setTimeout(() => setReady((p) => ({ ...p, [format]: undefined })), 1500)}>
            <ExternalLink size={15} aria-hidden="true" /> Open {label}
          </a>
        </Button>
      );
    }
    return (
      <Button size={size} shape="pill" variant="outline" disabled={busy !== null} onClick={() => make(format)}>
        {busy === format ? <Spinner size="sm" /> : format === "pdf" ? <Download size={15} aria-hidden="true" /> : <FileText size={15} aria-hidden="true" />}
        {busy === format ? "Preparing…" : label}
      </Button>
    );
  };

  return (
    <div className={`${styles.row} ${className ?? ""}`}>
      {button("pdf", "PDF")}
      {!pdfOnly && button("docx", "Word")}
    </div>
  );
}