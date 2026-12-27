import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { useMutation } from "@tanstack/react-query";
import { Check, Gift, Search, Star, XCircle } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Spinner } from "../components/Spinner";
import { Badge } from "../components/Badge";
import { Form, FormControl, FormItem, FormLabel, FormMessage, useForm } from "../components/Form";
import { PaymentDetails } from "../components/PaymentDetails";
import { ReviewForm } from "../components/ReviewForm";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { ClientDocuments } from "../components/ClientDocuments";
import { schema as trackSchema, postTrackOrder } from "../endpoints/orders/track_POST.schema";
import { orderStatus } from "../helpers/orderStatus";
import { pricing } from "../helpers/pricing";
import styles from "./track.module.css";

function fmt(d: Date) {
  return new Date(d).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

// The phone app remembers the last order on this device, so clients open straight to it.
const SAVED_KEY = "sebenza.lastOrder";
function readSaved(): { reference: string; phone: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "null");
    return v && typeof v.reference === "string" && typeof v.phone === "string" ? v : null;
  } catch {
    return null;
  }
}
function writeSaved(v: { reference: string; phone: string } | null) {
  try {
    if (v) localStorage.setItem(SAVED_KEY, JSON.stringify(v));
    else localStorage.removeItem(SAVED_KEY);
  } catch {
    /* storage unavailable: nothing to remember */
  }
}

export default function TrackPage() {
  const [params] = useSearchParams();
  const [submitted, setSubmitted] = useState(false);
  const saved = useRef(readSaved());
  const refParam = params.get("ref");
  const useSaved = !!saved.current && (!refParam || refParam.toUpperCase() === saved.current.reference.toUpperCase());
  const form = useForm({
    schema: trackSchema,
    defaultValues: useSaved && saved.current ? saved.current : { reference: refParam ?? "", phone: "" },
  });
  const mutation = useMutation({
    mutationFn: postTrackOrder,
    onSuccess: (r, v) => writeSaved({ reference: r.order.reference, phone: v.phone }),
  });
  const { mutate } = mutation;

  useEffect(() => {
    if (useSaved && saved.current) {
      setSubmitted(true);
      mutate(saved.current);
    }
  }, [useSaved, mutate]);

  const order = mutation.data?.order;
  const lookedUpPhone = mutation.variables?.phone ?? form.values.phone;
  const settings = mutation.data?.settings;
  const outstanding = order ? Math.max(order.total - order.amountPaid, 0) : 0;
  const currentIdx = order ? orderStatus.flow.indexOf(order.status) : -1;
  const pkgName = order ? pricing.getPackage(order.package).name : "";
  const review = mutation.data?.review;
  const referral = mutation.data?.referral;
  const paidStatuses = ["deposit_paid", "in_progress", "draft_sent", "completed"];
  const shareText = referral
    ? `I got my CV done by Sebenza CV. Use my code ${referral.code} for R25 off your first order: https://sebenzacv.floot.app/order?ref=${referral.code}`
    : "";

  return (
    <div className={styles.page}>
      <Helmet>
        <title>Track your order – Sebenza CV</title>
      </Helmet>
      <div className={styles.container}>
        <h1 className={styles.title}>Track your order</h1>
        <p className={styles.muted}>Enter your order number and the cellphone number you ordered with.</p>

        <Form {...form}>
          <form
            className={styles.form}
            onSubmit={form.handleSubmit((v) => {
              setSubmitted(true);
              mutation.mutate(v);
            })}
            noValidate
          >
            <FormItem name="reference">
              <FormLabel>Order number</FormLabel>
              <FormControl>
                <Input
                  placeholder="SCV-7K4P2"
                  autoCapitalize="characters"
                  value={form.values.reference}
                  onChange={(e) => form.setValues((p) => ({ ...p, reference: e.target.value }))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
            <FormItem name="phone">
              <FormLabel>Cellphone number</FormLabel>
              <FormControl>
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="082 123 4567"
                  value={form.values.phone}
                  onChange={(e) => form.setValues((p) => ({ ...p, phone: e.target.value }))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
            <Button type="submit" size="lg" shape="pill" disabled={mutation.isPending} className={styles.submit}>
              {mutation.isPending ? <Spinner size="sm" /> : <Search size={18} aria-hidden="true" />} Find my order
            </Button>
          </form>
        </Form>

        {submitted && mutation.isError && (
          <p className={styles.errorBox} role="alert">
            {mutation.error instanceof Error ? mutation.error.message : "Something went wrong."}
          </p>
        )}

        {order && settings && (
          <div className={styles.result}>
            <div className={styles.resultHead}>
              <div>
                <p className={styles.ref}>{order.reference}</p>
                <p className={styles.muted}>
                  {pkgName} · ordered {fmt(order.createdAt)}
                </p>
              </div>
              <Badge variant={orderStatus.badgeVariant[order.status]}>{orderStatus.labels[order.status]}</Badge>
            </div>
            <p className={styles.statusText}>{orderStatus.clientDescriptions[order.status]}</p>
            <button
              type="button"
              className={styles.switchOrder}
              onClick={() => {
                writeSaved(null);
                saved.current = null;
                mutation.reset();
                setSubmitted(false);
                form.setValues({ reference: "", phone: "" });
              }}
            >
              Not your order? Look up another one
            </button>

            {order.status !== "cancelled" && <ClientDocuments reference={order.reference} phone={lookedUpPhone} />}

            {order.status === "cancelled" ? (
              <p className={styles.cancelled}>
                <XCircle size={18} aria-hidden="true" /> This order was cancelled.
              </p>
            ) : (
              <ol className={styles.timeline}>
                {orderStatus.flow.map((s, i) => {
                  const ev = [...order.events].reverse().find((e) => e.status === s);
                  const done = i <= currentIdx;
                  return (
                    <li key={s} className={`${styles.tlItem} ${done ? styles.tlDone : ""} ${i === currentIdx ? styles.tlCurrent : ""}`}>
                      <span className={styles.tlDot} aria-hidden="true">{done && <Check size={13} />}</span>
                      <span className={styles.tlLabel}>{orderStatus.labels[s]}</span>
                      {done && ev && <span className={styles.tlDate}>{fmt(ev.createdAt)}</span>}
                    </li>
                  );
                })}
              </ol>
            )}

            <div className={styles.money}>
              <div><span>Total</span><strong>{pricing.formatRand(order.total)}</strong></div>
              <div><span>Paid</span><strong>{pricing.formatRand(order.amountPaid)}</strong></div>
              <div><span>Still to pay</span><strong>{pricing.formatRand(outstanding)}</strong></div>
            </div>

            {(order.status === "new" || order.status === "deposit_paid" || order.status === "in_progress") && (
              <div className={styles.intakeBox}>
                <p>
                  <strong>Your details:</strong> fill in or update the form for your CV and upload your documents.
                </p>
                <Button asChild shape="pill" variant="outline">
                  <Link to={`/intake?ref=${encodeURIComponent(order.reference)}`}>Open my details form</Link>
                </Button>
              </div>
            )}
            {order.status !== "cancelled" && outstanding > 0 && (order.status === "new" || order.status === "draft_sent") && (
              <div className={styles.payBox}>
                <h2>{order.status === "new" ? "Pay your deposit to get started" : "Pay the balance to get your final files"}</h2>
                <PaymentDetails
                  settings={settings}
                  reference={order.reference}
                  amountDue={order.status === "new" ? Math.max(order.deposit - order.amountPaid, 0) || outstanding : outstanding}
                  amountLabel={order.status === "new" ? "Deposit due" : "Balance due"}
                  whatsappMessage={`Hi Sebenza CV! Order ${order.reference}: here is my proof of payment.`}
                />
              </div>
            )}

            {review?.canReview && (
              <div className={styles.payBox}>
                <h2>
                  <Star size={20} aria-hidden="true" /> How did we do?
                </h2>
                <p className={styles.muted}>Your review helps other job seekers trust us. It takes a minute.</p>
                <ReviewForm reference={order.reference} phone={form.values.phone} defaultName={order.fullName} />
              </div>
            )}
            {review?.submitted && (
              <p className={styles.reviewThanks}>
                <Check size={16} aria-hidden="true" /> Thank you for reviewing your order.
              </p>
            )}

            {referral && paidStatuses.includes(order.status) && (
              <div className={styles.referBox}>
                <h2>
                  <Gift size={20} aria-hidden="true" /> Share your code, earn R25
                </h2>
                <p>
                  Your referral code is <strong>{referral.code}</strong>. Friends get R25 off their first order, and you get R25 off
                  your next order for each friend who pays their deposit.
                </p>
                {referral.paidReferrals > 0 && (
                  <p className={styles.referStat}>
                    You've referred {referral.paidReferrals} {referral.paidReferrals === 1 ? "friend" : "friends"}.{" "}
                    {referral.creditAvailable > 0
                      ? `${pricing.formatRand(referral.creditAvailable)} will come off your next order automatically.`
                      : "Your rewards have been used. Thank you!"}
                  </p>
                )}
                <div className={styles.referActions}>
                  <Button asChild shape="pill" variant="outline">
                    <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
                      Share on WhatsApp
                    </a>
                  </Button>
                  {order.status === "completed" && (
                    <Button asChild shape="pill">
                      <Link to="/order">Order again</Link>
                    </Button>
                  )}
                  {order.status === "completed" && (
                    <WhatsAppButton size="md" variant="outline" label="Update my CV (R80)" message={`Hi Sebenza CV! I'd like to update my CV. My last order was ${order.reference}.`} />
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}