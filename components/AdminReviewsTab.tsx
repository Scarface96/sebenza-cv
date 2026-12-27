import { useState } from "react";
import { Check, EyeOff, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Checkbox } from "./Checkbox";
import { Skeleton } from "./Skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { useAdminContent } from "../helpers/useAdminContent";
import { pricing } from "../helpers/pricing";
import { toast } from "../helpers/toast";
import type { PackageId } from "../helpers/schema";
import styles from "./AdminContent.module.css";

export function AdminReviewsTab({ className }: { className?: string }) {
  const { query, saveReview } = useAdminContent();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ displayName: "", location: "", pkg: "__none", rating: 5, body: "", source: "whatsapp", consent: false });
  const reviews = query.data?.reviews ?? [];
  const pending = reviews.filter((r) => r.status === "pending");

  const act = (input: Parameters<typeof saveReview.mutate>[0], msg: string) =>
    saveReview.mutate(input, {
      onSuccess: () => toast.success(msg),
      onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save"),
    });

  return (
    <div className={`${styles.wrap} ${className ?? ""}`}>
      <div className={styles.intro}>
        <p>
          Clients can review you on the Track page once their order is <strong>Completed</strong>. Approve a review to show it on your
          website. Only add reviews that clients really sent you and agreed to share.
        </p>
        <Button shape="pill" variant="outline" onClick={() => setAdding((v) => !v)}>
          <Plus size={16} aria-hidden="true" /> Add a review from WhatsApp
        </Button>
      </div>

      {adding && (
        <form
          className={styles.card}
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.consent) return toast.error("Only add reviews the client agreed to share.");
            saveReview.mutate(
              {
                action: "create",
                displayName: form.displayName,
                location: form.location || undefined,
                package: form.pkg === "__none" ? undefined : (form.pkg as PackageId),
                rating: form.rating,
                body: form.body,
                source: form.source as "whatsapp" | "facebook" | "email" | "other",
                consentConfirmed: true,
              },
              {
                onSuccess: () => {
                  toast.success("Review added and published");
                  setAdding(false);
                  setForm({ displayName: "", location: "", pkg: "__none", rating: 5, body: "", source: "whatsapp", consent: false });
                },
                onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save"),
              },
            );
          }}
        >
          <div className={styles.row}>
            <label className={styles.field}>
              <span>Name to show (e.g. Thabo M.)</span>
              <Input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
            </label>
            <label className={styles.field}>
              <span>Town (optional)</span>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </label>
          </div>
          <div className={styles.row}>
            <label className={styles.field}>
              <span>Package</span>
              <Select value={form.pkg} onValueChange={(v) => setForm({ ...form, pkg: v })}>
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
            <label className={styles.field}>
              <span>Where they sent it</span>
              <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                <SelectTrigger aria-label="Source">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className={styles.field}>
              <span>Stars</span>
              <Select value={String(form.rating)} onValueChange={(v) => setForm({ ...form, rating: Number(v) })}>
                <SelectTrigger aria-label="Stars">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} star{n > 1 ? "s" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          <label className={styles.field}>
            <span>Their words, exactly as they wrote them</span>
            <Textarea rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </label>
          <label className={styles.consent}>
            <Checkbox checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
            <span>The client wrote this review and agreed that I can publish it with this name.</span>
          </label>
          <Button type="submit" shape="pill" disabled={saveReview.isPending} className={styles.submit}>
            Publish review
          </Button>
        </form>
      )}

      {query.isFetching && !query.data && <Skeleton className={styles.skeleton} />}
      {query.isError && <p className={styles.error}>Couldn't load reviews. Refresh to try again.</p>}
      {query.data && reviews.length === 0 && (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No reviews yet.</p>
          <p>When you mark an order Completed, WhatsApp the client and ask them to review you on the Track page.</p>
        </div>
      )}
      {pending.length > 0 && <p className={styles.sectionLabel}>Waiting for your approval ({pending.length})</p>}
      <ul className={styles.list}>
        {reviews.map((r) => (
          <li key={r.id} className={styles.card}>
            <div className={styles.cardHead}>
              <span className={styles.stars} aria-label={`${r.rating} stars`}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} size={15} aria-hidden="true" className={i <= r.rating ? styles.on : styles.off} />
                ))}
              </span>
              <Badge variant={r.status === "approved" ? "success" : r.status === "pending" ? "warning" : "secondary"}>
                {r.status === "approved" ? "Showing on website" : r.status === "pending" ? "Waiting for approval" : "Hidden"}
              </Badge>
            </div>
            <p className={styles.body}>"{r.body}"</p>
            <p className={styles.meta}>
              <strong>{r.displayName}</strong>
              {r.location ? `, ${r.location}` : ""}
              {r.package ? ` · ${pricing.getPackage(r.package).name}` : ""}
              {r.orderReference ? ` · Order ${r.orderReference}` : ` · Added from ${r.source}`}
            </p>
            <div className={styles.actions}>
              {r.status !== "approved" && (
                <Button size="sm" shape="pill" disabled={saveReview.isPending} onClick={() => act({ action: "status", id: r.id, status: "approved" }, "Review is now on your website")}>
                  <Check size={15} aria-hidden="true" /> Approve
                </Button>
              )}
              {r.status !== "hidden" && (
                <Button size="sm" shape="pill" variant="outline" disabled={saveReview.isPending} onClick={() => act({ action: "status", id: r.id, status: "hidden" }, "Review hidden")}>
                  <EyeOff size={15} aria-hidden="true" /> Hide
                </Button>
              )}
              <Button size="sm" shape="pill" variant="ghost" disabled={saveReview.isPending} onClick={() => act({ action: "delete", id: r.id }, "Review deleted")}>
                <Trash2 size={15} aria-hidden="true" /> Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}