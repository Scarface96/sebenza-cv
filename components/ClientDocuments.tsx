import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileText, MessageSquarePlus, Save, ShieldCheck } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Spinner } from "./Spinner";
import { Skeleton } from "./Skeleton";
import { Textarea } from "./Textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./Dialog";
import { DocumentPreview } from "./DocumentPreview";
import { ExportButtons } from "./ExportButtons";
import { Z83Form } from "./Z83Form";
import { postClientDocuments, type ClientDocument } from "../endpoints/client/documents_POST.schema";
import { postClientDocumentRespond } from "../endpoints/client/document_respond_POST.schema";
import { documentKinds } from "../helpers/documentKinds";
import { z83, type Z83Data } from "../helpers/z83";
import { toast } from "../helpers/toast";
import styles from "./ClientDocuments.module.css";

interface Props {
  reference: string;
  phone: string;
  className?: string;
}

function DocumentDialog({ doc, reference, phone, onClose }: { doc: ClientDocument; reference: string; phone: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Z83Data>(doc.z83 ?? z83.empty());
  const [feedback, setFeedback] = useState("");
  const [asking, setAsking] = useState(false);
  useEffect(() => setForm(doc.z83 ?? z83.empty()), [doc.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const respond = useMutation({
    mutationFn: postClientDocumentRespond,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client", "documents"] }),
  });
  const isZ83 = doc.kind === "z83";
  const gaps = isZ83 ? z83.missing(form) : [];
  const send = (action: "approve" | "request_changes" | "save") =>
    respond.mutate(
      { reference, phone, documentId: doc.id, action, feedback: feedback.trim() || undefined, ...(isZ83 ? { z83: form } : {}) },
      {
        onSuccess: () => {
          if (action === "approve") toast.success("Approved. Thank you!", { description: "We'll prepare your final files." });
          else if (action === "request_changes") toast.success("Got it. We'll make the changes and let you know.");
          else toast.success("Your answers are saved");
          if (action !== "save") onClose();
        },
        onError: (e) => toast.error(e instanceof Error ? e.message : "Something went wrong"),
      },
    );

  const done = doc.status === "approved";
  return (
    <DialogContent className={styles.dialog}>
      <DialogHeader>
        <DialogTitle>{doc.title}</DialogTitle>
        <DialogDescription>
          {isZ83
            ? "We typed your Z83 on the official DPSA form. Check every answer, answer the questions only you can answer, then approve it. Print it, sign and initial each page."
            : "Read it carefully. Check names, dates, numbers and contact details. Tell us if anything is wrong or missing."}
        </DialogDescription>
      </DialogHeader>

      {isZ83 ? <Z83Form value={form} onChange={setForm} mode="client" disabled={respond.isPending} /> : <DocumentPreview body={doc.body} />}

      <div className={styles.dialogActions}>
        <ExportButtons documentId={doc.id} pdfOnly={isZ83} reference={reference} phone={phone} size="md" />
      </div>

      {asking ? (
        <div className={styles.ask}>
          <label htmlFor={`fb-${doc.id}`} className={styles.askLabel}>What should we change?</label>
          <Textarea
            id={`fb-${doc.id}`}
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="e.g. My end date at Shoprite is wrong. Please add my forklift licence."
          />
          <div className={styles.row}>
            <Button shape="pill" disabled={respond.isPending || feedback.trim().length < 3} onClick={() => send("request_changes")}>
              {respond.isPending ? <Spinner size="sm" /> : <MessageSquarePlus size={16} aria-hidden="true" />} Send my changes
            </Button>
            <Button variant="ghost" shape="pill" onClick={() => setAsking(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.row}>
          {isZ83 && (
            <Button variant="outline" shape="pill" disabled={respond.isPending} onClick={() => send("save")}>
              <Save size={16} aria-hidden="true" /> Save my answers
            </Button>
          )}
          {!done && (
            <Button shape="pill" className={styles.approve} disabled={respond.isPending || gaps.length > 0} onClick={() => send("approve")}>
              {respond.isPending ? <Spinner size="sm" /> : <CheckCircle2 size={16} aria-hidden="true" />} It's correct, approve
            </Button>
          )}
          <Button variant="ghost" shape="pill" onClick={() => setAsking(true)}>
            <MessageSquarePlus size={16} aria-hidden="true" /> {done ? "I need another change" : "Ask for changes"}
          </Button>
        </div>
      )}
      {isZ83 && gaps.length > 0 && !done && <p className={styles.hint}>Answer every question to approve. Use N/A where a question doesn't apply.</p>}
    </DialogContent>
  );
}

/** The client's own documents area: read, download, approve or ask for changes. */
export function ClientDocuments({ reference, phone, className }: Props) {
  const { data, isFetching, isError } = useQuery({
    queryKey: ["client", "documents", reference, phone],
    queryFn: () => postClientDocuments({ reference, phone }),
  });
  const [openId, setOpenId] = useState<number | null>(null);
  const docs = data?.documents ?? [];
  const open = docs.find((d) => d.id === openId) ?? null;

  if (isFetching && !data) return <Skeleton className={styles.skeleton} />;
  if (isError || docs.length === 0) return null;

  const waiting = docs.filter((d) => d.status === "shared").length;
  return (
    <section className={`${styles.box} ${className ?? ""}`} aria-labelledby="your-docs">
      <h2 id="your-docs" className={styles.title}>
        <FileText size={20} aria-hidden="true" /> Your documents
      </h2>
      <p className={styles.lead}>
        {waiting > 0
          ? `${waiting} ${waiting === 1 ? "document is" : "documents are"} ready for you to check. Open each one, then approve it or tell us what to change.`
          : "Thank you for checking your documents. Download them any time."}
      </p>
      <ul className={styles.list}>
        {docs.map((d) => (
          <li key={d.id}>
            <button type="button" className={styles.item} onClick={() => setOpenId(d.id)}>
              {d.kind === "z83" ? <ShieldCheck size={20} aria-hidden="true" /> : <FileText size={20} aria-hidden="true" />}
              <span className={styles.itemMain}>
                <span className={styles.itemTitle}>{d.title}</span>
                <span className={styles.itemMeta}>{documentKinds.kinds[d.kind].description}</span>
              </span>
              <Badge variant={documentKinds.statusVariant[d.status]}>{documentKinds.clientStatusLabels[d.status]}</Badge>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        {open && <DocumentDialog doc={open} reference={reference} phone={phone} onClose={() => setOpenId(null)} />}
      </Dialog>
    </section>
  );
}