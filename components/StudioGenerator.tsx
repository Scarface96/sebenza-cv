import { useState } from "react";
import { FilePlus2, Sparkles } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Spinner } from "./Spinner";
import { ToggleGroup, ToggleGroupItem } from "./ToggleGroup";
import { adminDocumentHooks } from "../helpers/adminDocumentHooks";
import { documentKinds } from "../helpers/documentKinds";
import { toast } from "../helpers/toast";
import type { AiProvider, DocumentKind } from "../helpers/schema";
import type { OutputType as DocsOutput } from "../endpoints/admin/documents_GET.schema";
import styles from "./StudioGenerator.module.css";

interface Props {
  order: DocsOutput["order"];
  existingKinds: DocumentKind[];
  onCreated: (ids: number[]) => void;
  className?: string;
}

export function StudioGenerator({ order, existingKinds, onCreated, className }: Props) {
  const inPackage = documentKinds.packageKinds[order.package];
  const firstTodo = inPackage.find((k) => !existingKinds.includes(k)) ?? inPackage[0];
  const [kind, setKind] = useState<DocumentKind>(firstTodo);
  const [providers, setProviders] = useState<AiProvider[]>(["claude"]);
  const [jobAd, setJobAd] = useState(order.jobAd ?? "");
  const [instructions, setInstructions] = useState("");
  const generate = adminDocumentHooks.useGenerate(order.id);

  const run = (list: AiProvider[]) => {
    generate.mutate(
      {
        orderId: order.id,
        kind,
        providers: list,
        jobAd: jobAd.trim() && jobAd !== (order.jobAd ?? "") ? jobAd : undefined,
        instructions: instructions.trim() || undefined,
      },
      {
        onSuccess: (r) => {
          onCreated(r.documents.map((d) => d.id));
          if (list.length === 0) toast.success("Blank document added");
          else toast.success(r.documents.length > 1 ? `${r.documents.length} drafts ready to compare` : "Draft ready");
          r.errors.forEach((e) => {
            if (e.code === "OUT_OF_CREDITS") console.warn("AI credits used up", e);
            else toast.error(`${documentKinds.providerLabel(e.provider as AiProvider)}: ${e.error}`);
          });
        },
        onError: (e) => {
          if ((e as { code?: string }).code === "OUT_OF_CREDITS") {
            console.warn("AI credits used up", e);
            return;
          }
          toast.error(e instanceof Error ? e.message : "Couldn't write the document");
        },
      },
    );
  };

  const names = providers.map((p) => documentKinds.providerLabel(p));
  const outOfCredits = (generate.error as { code?: string } | null)?.code === "OUT_OF_CREDITS";

  return (
    <section className={`${styles.panel} ${className ?? ""}`} aria-labelledby="gen-title">
      <h2 id="gen-title" className={styles.title}>
        <Sparkles size={18} aria-hidden="true" /> Write with AI
      </h2>

      <div className={styles.block}>
        <span className={styles.label}>Document</span>
        <div className={styles.kinds}>
          {documentKinds.order.map((k) => (
            <button
              key={k}
              type="button"
              className={`${styles.kind} ${kind === k ? styles.kindOn : ""}`}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              <span className={styles.kindName}>
                {documentKinds.label(k)}
                {inPackage.includes(k) && <span className={styles.pkgDot} title="Included in this package" />}
              </span>
              <span className={styles.kindDesc}>{documentKinds.kinds[k].description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.block}>
        <span className={styles.label}>AI model {providers.length > 1 && <em>· compare {providers.length} drafts side by side</em>}</span>
        <ToggleGroup
          type="multiple"
          value={providers}
          onValueChange={(v) => v.length && setProviders(v as AiProvider[])}
          aria-label="AI models"
          className={styles.models}
        >
          {documentKinds.providers.map((p) => (
            <ToggleGroupItem key={p.id} value={p.id} className={styles.model}>
              <span className={styles.modelName}>{p.label}</span>
              <span className={styles.modelNote}>{p.note}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <details className={styles.details}>
        <summary>Job ad {order.jobAd ? "(from the order)" : "(none yet: paste one)"}</summary>
        <Textarea
          rows={6}
          value={jobAd}
          onChange={(e) => setJobAd(e.target.value)}
          placeholder="Paste the job advert here. For an extra cover letter or Z83, paste the other advert."
        />
      </details>

      <label className={styles.block}>
        <span className={styles.label}>Extra instructions (optional)</span>
        <Input value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. Keep to one page, lead with the BAS experience" />
      </label>

      {outOfCredits && <p className={styles.warn}>AI is paused: your Floot credits have run out. Top up in Floot, then try again.</p>}

      <div className={styles.actions}>
        <Button shape="pill" size="lg" disabled={generate.isPending} onClick={() => run(providers)}>
          {generate.isPending ? <Spinner size="sm" /> : <Sparkles size={17} aria-hidden="true" />}
          {generate.isPending ? `${names.join(", ")} writing…` : providers.length > 1 ? `Write ${providers.length} drafts` : `Write with ${names[0]}`}
        </Button>
        <Button variant="ghost" shape="pill" disabled={generate.isPending} onClick={() => run([])}>
          <FilePlus2 size={16} aria-hidden="true" /> Start blank
        </Button>
      </div>
      {generate.isPending && <p className={styles.wait}>Usually 10–20 seconds. The AI reads the client's details, uploads and the job ad.</p>}
    </section>
  );
}