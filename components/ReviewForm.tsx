import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Star } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Checkbox } from "./Checkbox";
import { Spinner } from "./Spinner";
import { postSubmitReview } from "../endpoints/reviews/submit_POST.schema";
import styles from "./ReviewForm.module.css";

interface Props {
  reference: string;
  phone: string;
  defaultName: string;
  className?: string;
}

/** Lets a client with a completed order leave a review. Reviews are approved by the owner before they appear. */
export function ReviewForm({ reference, phone, defaultName, className }: Props) {
  const parts = defaultName.trim().split(/\s+/);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [name, setName] = useState(parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] ?? "");
  const [location, setLocation] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({ mutationFn: postSubmitReview });

  if (mutation.isSuccess) {
    return (
      <div className={`${styles.done} ${className ?? ""}`}>
        <CheckCircle2 size={22} aria-hidden="true" />
        <p>Thank you for your review! It will appear on our website once we've checked it.</p>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (rating < 1) return setError("Choose a star rating.");
    if (body.trim().length < 10) return setError("Please write at least a sentence about your experience.");
    if (name.trim().length < 2) return setError("Enter the name to show with your review.");
    if (!consent) return setError("Please agree so we can show your review.");
    mutation.mutate(
      { reference, phone, rating, body, displayName: name, location: location || undefined, consentPublish: true },
      { onError: (err) => setError(err instanceof Error ? err.message : "Could not send your review.") },
    );
  };

  return (
    <form className={`${styles.form} ${className ?? ""}`} onSubmit={submit} noValidate>
      <fieldset className={styles.stars}>
        <legend className={styles.label}>How did we do?</legend>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            className={styles.starBtn}
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
            aria-pressed={rating === i}
            onClick={() => setRating(i)}
          >
            <Star size={30} aria-hidden="true" className={i <= rating ? styles.on : styles.off} />
          </button>
        ))}
      </fieldset>
      <label className={styles.field}>
        <span className={styles.label}>Your review</span>
        <Textarea rows={4} value={body} maxLength={800} onChange={(e) => setBody(e.target.value)} placeholder="How did the CV help you? What did you like?" />
      </label>
      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>Name to show</span>
          <Input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Town (optional)</span>
          <Input value={location} maxLength={60} placeholder="e.g. Soweto" onChange={(e) => setLocation(e.target.value)} />
        </label>
      </div>
      <label className={styles.consent}>
        <Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I agree that Sebenza CV may show this review, with the name and town above, on its website and social media.</span>
      </label>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <Button type="submit" shape="pill" disabled={mutation.isPending} className={styles.submit}>
        {mutation.isPending && <Spinner size="sm" />} Send my review
      </Button>
    </form>
  );
}