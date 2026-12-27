import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Checkbox } from "./Checkbox";
import { Switch } from "./Switch";
import { Skeleton } from "./Skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { useAdminContent } from "../helpers/useAdminContent";
import { pricing } from "../helpers/pricing";
import { toast } from "../helpers/toast";
import type { PackageId } from "../helpers/schema";
import styles from "./AdminContent.module.css";

const empty = { id: undefined as number | undefined, title: "", pkg: "__none", beforeText: "", afterText: "", consent: false, published: true };

export function AdminShowcaseTab({ className }: { className?: string }) {
  const { query, saveShowcase } = useAdminContent();
  const [editing, setEditing] = useState<typeof empty | null>(null);
  const items = query.data?.showcase ?? [];

  return (
    <div className={`${styles.wrap} ${className ?? ""}`}>
      <div className={styles.intro}>
        <p>
          Show real before-and-after examples on your website. Only publish a client's CV with their permission, and remove their name,
          contact details, ID number and employer names.
        </p>
        <Button shape="pill" variant="outline" onClick={() => setEditing({ ...empty })}>
          <Plus size={16} aria-hidden="true" /> Add a transformation
        </Button>
      </div>

      {editing && (
        <form
          className={styles.card}
          onSubmit={(e) => {
            e.preventDefault();
            if (!editing.consent) return toast.error("Only publish with the client's permission.");
            saveShowcase.mutate(
              {
                action: "upsert",
                id: editing.id,
                title: editing.title,
                package: editing.pkg === "__none" ? undefined : (editing.pkg as PackageId),
                beforeText: editing.beforeText,
                afterText: editing.afterText,
                consentConfirmed: true,
                published: editing.published,
              },
              {
                onSuccess: () => {
                  toast.success(editing.published ? "Transformation is on your website" : "Saved as a draft");
                  setEditing(null);
                },
                onError: (err) => toast.error(err instanceof Error ? err.message : "Couldn't save"),
              },
            );
          }}
        >
          <div className={styles.row}>
            <label className={styles.field}>
              <span>Title</span>
              <Input placeholder="e.g. Retail worker to Sales Assistant" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </label>
            <label className={styles.field}>
              <span>Package</span>
              <Select value={editing.pkg} onValueChange={(v) => setEditing({ ...editing, pkg: v })}>
                <SelectTrigger aria-label="Package">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Not specified</SelectItem>
                  {pricing.packages.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          <div className={styles.row}>
            <label className={styles.field}>
              <span>Before (short extract)</span>
              <Textarea rows={5} value={editing.beforeText} onChange={(e) => setEditing({ ...editing, beforeText: e.target.value })} />
            </label>
            <label className={styles.field}>
              <span>After (one point per line)</span>
              <Textarea rows={5} value={editing.afterText} onChange={(e) => setEditing({ ...editing, afterText: e.target.value })} />
            </label>
          </div>
          <label className={styles.consent}>
            <Checkbox checked={editing.consent} onChange={(e) => setEditing({ ...editing, consent: e.target.checked })} />
            <span>The client agreed to this being published, and I've removed their name, contact details, ID number and employer names.</span>
          </label>
          <label className={styles.switchRow}>
            <Switch checked={editing.published} onCheckedChange={(v) => setEditing({ ...editing, published: v })} aria-label="Show on website" />
            <span>Show on website</span>
          </label>
          <div className={styles.actions}>
            <Button type="submit" shape="pill" disabled={saveShowcase.isPending}>
              Save
            </Button>
            <Button type="button" variant="ghost" shape="pill" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {query.isFetching && !query.data && <Skeleton className={styles.skeleton} />}
      {query.isError && <p className={styles.error}>Couldn't load transformations. Refresh to try again.</p>}
      {query.data && items.length === 0 && !editing && (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No transformations yet.</p>
          <p>Until you add one, your website shows clearly labelled illustrative examples instead.</p>
        </div>
      )}
      <ul className={styles.list}>
        {items.map((s) => (
          <li key={s.id} className={styles.card}>
            <div className={styles.cardHead}>
              <strong>{s.title}</strong>
              <Badge variant={s.published ? "success" : "secondary"}>{s.published ? "On website" : "Draft"}</Badge>
            </div>
            <div className={styles.row}>
              <p className={styles.before}>{s.beforeText}</p>
              <p className={styles.after}>{s.afterText}</p>
            </div>
            <div className={styles.actions}>
              <Button
                size="sm"
                shape="pill"
                variant="outline"
                onClick={() =>
                  setEditing({ id: s.id, title: s.title, pkg: s.package ?? "__none", beforeText: s.beforeText, afterText: s.afterText, consent: s.consentConfirmed, published: s.published })
                }
              >
                <Pencil size={15} aria-hidden="true" /> Edit
              </Button>
              <Button
                size="sm"
                shape="pill"
                variant="ghost"
                disabled={saveShowcase.isPending}
                onClick={() =>
                  saveShowcase.mutate(
                    { action: "delete", id: s.id },
                    { onSuccess: () => toast.success("Deleted"), onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't delete") },
                  )
                }
              >
                <Trash2 size={15} aria-hidden="true" /> Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}