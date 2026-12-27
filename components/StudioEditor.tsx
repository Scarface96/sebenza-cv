import { useEffect, useState } from "react";
import { AlertTriangle, Check, ClipboardCopy, MessageSquareWarning, Save, Send, Sparkles, Trash2, Undo2, Wand2 } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Badge } from "./Badge";
import { Spinner } from "./Spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { DocumentPreview } from "./DocumentPreview";
import { ExportButtons } from "./ExportButtons";
import { Z83Form } from "./Z83Form";
import { adminDocumentHooks } from "../helpers/adminDocumentHooks";
import { documentKinds } from "../helpers/documentKinds";
import { docMarkdown } from "../helpers/docMarkdown";
import { z83, type Z83Data } from "../helpers/z83";
import { toast } from "../helpers/toast";
import type { AiProvider } from "../helpers/schema";
import type { AdminDocument } from "../endpoints/admin/documents_GET.schema";
import styles from "./StudioEditor.module.css";

const quickAsks = [
  "Make it shorter and punchier",
  "Turn more duties into achievements",
  "Use more keywords from the job ad (only where true)",
  "Make the tone warmer",
  "Apply the client's requested changes",
];

interface Props {
  doc: AdminDocument;
  orderId: number;
  onDeleted: () => void;
  className?: string;
}

export function StudioEditor({ doc, orderId, onDeleted, className }: Props) {
  const save = adminDocumentHooks.useSave(orderId);
  const revise = adminDocumentHooks.useRevise(orderId);
  const del = adminDocumentHooks.useDelete(orderId);
  const [title, setTitle] = useState(doc.title);
  const [body, setBody] = useState(doc.body);
  const [form, setForm] = useState<Z83Data>(doc.z83 ?? z83.empty());
  const [ask, setAsk] = useState("");
  const [provider, setProvider] = useState<AiProvider>(doc.provider ?? "claude");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Load the document when another one is opened or the server version changes (after an AI revision).
  useEffect(() => {
    setTitle(doc.title);
    setBody(doc.body);
    setForm(doc.z83 ?? z83.empty());
    setConfirmDelete(false);
  }, [doc.id, doc.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const isZ83 = doc.kind === "z83";
  const internal = !!documentKinds.kinds[doc.kind].internal;
  const dirty = title !== doc.title || (isZ83 ? JSON.stringify(form) !== JSON.stringify(doc.z83 ?? z83.empty()) : body !== doc.body);
  const gaps = isZ83 ? z83.missing(form) : [];
  const adminGaps = gaps.filter((g) => !g.clientOnly);
  const placeholders = !isZ83 && documentKinds.hasPlaceholders(body);

  const persist = async (status?: AdminDocument["status"]) => {
    const r = await save.mutateAsync({
      id: doc.id,
      title,
      ...(isZ83 ? { z83: form } : { body }),
      ...(status ? { status } : {}),
    });
    return r;
  };

  const onSave = () =>
    persist()
      .then(() => toast.success("Saved"))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't save"));

  const onShare = () =>
    persist("shared")
      .then((r) =>
        toast.success("Sent to the client's documents area", {
          description: r.orderMovedToDraftSent ? "Order moved to 'Draft sent'. Let them know on WhatsApp." : "Let them know on WhatsApp.",
        }),
      )
      .catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't send"));

  const onWithdraw = () =>
    persist("draft")
      .then(() => toast.success("Back to draft: the client can no longer see it"))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't update"));

  const onRevise = (instructions: string) => {
    if (instructions.trim().length < 3) return;
    revise.mutate(
      { id: doc.id, provider, instructions, body },
      {
        onSuccess: () => {
          toast.success(`${documentKinds.providerLabel(provider)} revised the draft`);
          setAsk("");
        },
        onError: (e) => {
          if ((e as { code?: string }).code === "OUT_OF_CREDITS") return console.warn("AI credits used up");
          toast.error(e instanceof Error ? e.message : "Couldn't revise");
        },
      },
    );
  };

  const copyText = () =>
    navigator.clipboard
      .writeText(docMarkdown.toPlainText(body))
      .then(() => toast.success("Copied as plain text"))
      .catch(() => toast.error("Couldn't copy"));

  const shared = doc.status !== "draft";

  return (
    <section className={`${styles.editor} ${className ?? ""}`} aria-label="Document editor">
      <div className={styles.head}>
        <Input aria-label="Document title" value={title} onChange={(e) => setTitle(e.target.value)} className={styles.titleInput} />
        <div className={styles.meta}>
          <Badge variant={documentKinds.statusVariant[doc.status]}>{documentKinds.statusLabels[doc.status]}</Badge>
          <span>
            {doc.provider ? `${documentKinds.providerLabel(doc.provider)} (${doc.aiModel})` : "Written by hand"} · updated{" "}
            {new Date(doc.updatedAt).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
      </div>

      {doc.status === "changes_requested" && doc.clientFeedback && (
        <div className={styles.feedback} role="status">
          <MessageSquareWarning size={18} aria-hidden="true" />
          <div>
            <strong>The client asked for changes:</strong>
            <p>{doc.clientFeedback}</p>
          </div>
        </div>
      )}
      {doc.status === "approved" && (
        <div className={styles.approved} role="status">
          <Check size={18} aria-hidden="true" /> Approved by the client
          {doc.approvedAt ? ` on ${new Date(doc.approvedAt).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}` : ""}.
          {doc.clientFeedback ? ` Note: ${doc.clientFeedback}` : ""}
        </div>
      )}

      {doc.aiNotes && (
        <details className={styles.notes} open={placeholders}>
          <summary>
            <AlertTriangle size={16} aria-hidden="true" /> AI notes &amp; questions for the client
          </summary>
          <pre>{doc.aiNotes}</pre>
        </details>
      )}

      {isZ83 ? (
        <Z83Form value={form} onChange={setForm} mode="admin" />
      ) : (
        <Tabs defaultValue="edit" className={styles.tabs}>
          <TabsList>
            <TabsTrigger value="edit">Edit</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="edit">
            <Textarea
              aria-label="Document text"
              className={styles.text}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              spellCheck
              rows={22}
            />
            <p className={styles.help}>
              <code># Name</code> · <code>## Section</code> · <code>### Job title | Employer</code> · <code>- bullet</code> · <code>**bold**</code>
            </p>
          </TabsContent>
          <TabsContent value="preview">
            <DocumentPreview body={body} />
          </TabsContent>
        </Tabs>
      )}

      {!isZ83 && (
        <div className={styles.improve}>
          <span className={styles.improveTitle}>
            <Wand2 size={16} aria-hidden="true" /> Improve with AI
          </span>
          <div className={styles.chips}>
            {quickAsks
              .filter((q) => !q.includes("client's requested") || doc.status === "changes_requested")
              .map((q) => (
                <button key={q} type="button" className={styles.chip} disabled={revise.isPending} onClick={() => onRevise(q)}>
                  {q}
                </button>
              ))}
          </div>
          <div className={styles.askRow}>
            <Input
              value={ask}
              onChange={(e) => setAsk(e.target.value)}
              placeholder="Or say what to change…"
              onKeyDown={(e) => {
                if (e.key === "Enter") onRevise(ask);
              }}
            />
            <Select value={provider} onValueChange={(v) => setProvider(v as AiProvider)}>
              <SelectTrigger aria-label="AI model" className={styles.providerSelect}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {documentKinds.providers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button shape="pill" disabled={revise.isPending || ask.trim().length < 3} onClick={() => onRevise(ask)}>
              {revise.isPending ? <Spinner size="sm" /> : <Sparkles size={16} aria-hidden="true" />} Revise
            </Button>
          </div>
          {revise.isPending && <p className={styles.help}>{documentKinds.providerLabel(provider)} is revising… your edits are included.</p>}
        </div>
      )}

      <div className={styles.bar}>
        <Button shape="pill" variant={dirty ? "primary" : "outline"} disabled={!dirty || save.isPending} onClick={onSave}>
          {save.isPending ? <Spinner size="sm" /> : <Save size={16} aria-hidden="true" />} Save
        </Button>
        {!internal &&
          (doc.status === "draft" || doc.status === "changes_requested" || dirty ? (
            <Button
              shape="pill"
              className={styles.share}
              disabled={save.isPending || placeholders || (isZ83 && adminGaps.length > 0)}
              title={placeholders ? "Fill in the [ASK CLIENT] gaps first" : isZ83 && adminGaps.length ? "Complete the fields you can fill first" : undefined}
              onClick={onShare}
            >
              <Send size={16} aria-hidden="true" /> {shared ? "Send updated version" : "Send to client"}
            </Button>
          ) : (
            <Button shape="pill" variant="ghost" disabled={save.isPending} onClick={onWithdraw}>
              <Undo2 size={16} aria-hidden="true" /> Back to draft
            </Button>
          ))}
        <ExportButtons documentId={doc.id} pdfOnly={isZ83} beforeExport={dirty ? async () => void (await persist()) : undefined} />
        {!isZ83 && (
          <Button variant="ghost" shape="pill" size="sm" onClick={copyText}>
            <ClipboardCopy size={15} aria-hidden="true" /> Copy text
          </Button>
        )}
        <span className={styles.spacer} />
        {confirmDelete ? (
          <>
            <Button
              variant="destructive"
              size="sm"
              disabled={del.isPending}
              onClick={() =>
                del.mutate(
                  { id: doc.id },
                  { onSuccess: () => { toast.success("Deleted"); onDeleted(); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't delete") },
                )
              }
            >
              Yes, delete
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="icon-sm" aria-label="Delete document" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={16} />
          </Button>
        )}
      </div>
      {placeholders && <p className={styles.blocker}>Replace every highlighted [ASK CLIENT] gap before sending this to the client.</p>}
      {isZ83 && adminGaps.length > 0 && <p className={styles.blocker}>Fill in the fields you can before sending. The client answers the declarations themselves.</p>}
    </section>
  );
}