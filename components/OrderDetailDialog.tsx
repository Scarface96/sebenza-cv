import { useEffect, useState } from "react";
import { MessageCircle, Phone, Save, ShieldAlert, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./Dialog";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Badge } from "./Badge";
import { Spinner } from "./Spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { orderStatus } from "../helpers/orderStatus";
import { pricing } from "../helpers/pricing";
import { phone } from "../helpers/phone";
import { useUpdateOrder } from "../helpers/useUpdateOrder";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postOrderErase } from "../endpoints/admin/order_erase_POST.schema";
import { IntakePanel } from "./IntakePanel";
import { toast } from "../helpers/toast";
import type { OrderStatus } from "../helpers/schema";
import type { AdminOrder } from "../endpoints/admin/orders_GET.schema";
import styles from "./OrderDetailDialog.module.css";

interface Props {
  order: AdminOrder | null;
  onOpenChange: (open: boolean) => void;
  className?: string;
}

const statusOrder: OrderStatus[] = [...orderStatus.flow, "cancelled" as OrderStatus];

function waMessage(o: AdminOrder, status: OrderStatus) {
  const first = o.fullName.split(" ")[0];
  const pkg = pricing.getPackage(o.package).name;
  switch (status) {
    case "new":
      return `Hi ${first}, thanks for your Sebenza CV order ${o.reference} (${pkg}). To get started, please pay the deposit of ${pricing.formatRand(o.deposit)} using ${o.reference} as the reference, then send your current CV, the job ad and any certificates here.`;
    case "deposit_paid":
      return `Hi ${first}, we've received your deposit for order ${o.reference}. Thank you! ${o.hasIntake ? "We have your details and we're starting now." : `Please fill in your details here (about 10 minutes): https://sebenzacv.floot.app/intake?ref=${o.reference} . Voice notes here are fine too.`}`;
    case "in_progress":
      return `Hi ${first}, we're busy writing your documents for order ${o.reference}. We'll send your draft soon.`;
    case "draft_sent":
      return `Hi ${first}, your draft for order ${o.reference} is ready! Please check it and let us know any changes. The balance is ${pricing.formatRand(Math.max(o.total - o.amountPaid, 0))}.`;
    case "completed":
      return `Hi ${first}, here are your final files for order ${o.reference}. Good luck with your applications! If you're happy with our work, please leave a quick review: https://sebenzacv.floot.app/track?ref=${o.reference} . Your order number ${o.reference} is also your referral code: friends get R25 off and you earn R25 off your next order.`;
    default:
      return `Hi ${first}, this is Sebenza CV about your order ${o.reference}.`;
  }
}

export function OrderDetailDialog({ order, onOpenChange, className }: Props) {
  const update = useUpdateOrder();
  const qc = useQueryClient();
  const [confirmErase, setConfirmErase] = useState(false);
  const erase = useMutation({
    mutationFn: postOrderErase,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Client details erased");
      setConfirmErase(false);
      onOpenChange(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't erase"),
  });
  const [status, setStatus] = useState<OrderStatus>("new");
  const [paid, setPaid] = useState("0");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (order) {
      setStatus(order.status);
      setPaid(String(order.amountPaid));
      setNotes(order.adminNotes ?? "");
      setConfirmErase(false);
    }
  }, [order]);

  if (!order) return null;

  const paidNum = Math.max(0, Math.floor(Number(paid) || 0));
  const outstanding = Math.max(order.total - paidNum, 0);
  const wa = phone.whatsappLink(order.phone, waMessage(order, status));
  const dirty = status !== order.status || paidNum !== order.amountPaid || notes !== (order.adminNotes ?? "");

  const save = (patch?: { status?: OrderStatus; amountPaid?: number }) => {
    const body = {
      id: order.id,
      status: patch?.status ?? status,
      amountPaid: patch?.amountPaid ?? paidNum,
      adminNotes: notes,
    };
    update.mutate(body, {
      onSuccess: () => {
        toast.success("Order updated");
        if (patch?.status) setStatus(patch.status);
        if (patch?.amountPaid !== undefined) setPaid(String(patch.amountPaid));
      },
      onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save"),
    });
  };

  return (
    <Dialog open={!!order} onOpenChange={onOpenChange}>
      <DialogContent className={`${styles.content} ${className ?? ""}`}>
        <DialogHeader>
          <DialogTitle className={styles.title}>
            {order.fullName}
            <Badge variant={orderStatus.badgeVariant[order.status]}>{orderStatus.labels[order.status]}</Badge>
          </DialogTitle>
          <DialogDescription>
            <span className={styles.ref}>{order.reference}</span> · {pricing.getPackage(order.package).name} ·{" "}
            {new Date(order.createdAt).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" })}
          </DialogDescription>
        </DialogHeader>

        <div className={styles.contactRow}>
          {wa && (
            <Button asChild shape="pill" className={styles.wa}>
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} aria-hidden="true" /> WhatsApp client
              </a>
            </Button>
          )}
          {order.phone && (
            <Button asChild variant="outline" shape="pill">
              <a href={`tel:+${order.phone}`}>
                <Phone size={16} aria-hidden="true" /> +{order.phone}
              </a>
            </Button>
          )}
        </div>
        <p className={styles.small}>The WhatsApp message is pre-written for the status selected below.</p>

        {!order.dataErased && (
          <div className={styles.studio}>
            <div>
              <strong>AI Studio</strong>
              <span>Write the CV, Z83, cover letter and LinkedIn with Claude, ChatGPT or Gemini, then send them to the client to approve.</span>
            </div>
            <Button asChild shape="pill" className={styles.studioBtn}>
              <Link to={`/admin/studio/${order.id}`}>
                <Sparkles size={16} aria-hidden="true" /> Open AI Studio
              </Link>
            </Button>
          </div>
        )}

        <section className={styles.section}>
          <h3>Order</h3>
          <ul className={styles.lines}>
            {order.priceLines.map((l) => (
              <li key={l.label}>
                <span>{l.label}</span>
                <span>{l.amount < 0 ? `−${pricing.formatRand(-l.amount)}` : pricing.formatRand(l.amount)}</span>
              </li>
            ))}
            <li className={styles.totalLine}>
              <span>Total{order.isLaunchPrice ? " (launch price)" : ""}</span>
              <span>{pricing.formatRand(order.total)}</span>
            </li>
          </ul>
          <dl className={styles.facts}>
            <div><dt>Job</dt><dd>{order.targetJob}</dd></div>
            {order.email && <div><dt>Email</dt><dd><a href={`mailto:${order.email}`}>{order.email}</a></dd></div>}
            {order.closingDate && <div><dt>Closing date</dt><dd>{order.closingDate}</dd></div>}
            {order.postReference && <div><dt>Post ref</dt><dd>{order.postReference}</dd></div>}
            {order.squadNames && <div><dt>Squad</dt><dd>{order.squadNames}</dd></div>}
            {order.heardFrom && <div><dt>Found us via</dt><dd>{order.heardFrom}</dd></div>}
            {order.referredByReference && <div><dt>Referred by</dt><dd>Order {order.referredByReference}</dd></div>}
          </dl>
          {order.jobAd && (
            <details className={styles.long}>
              <summary>Job ad</summary>
              <p>{order.jobAd}</p>
            </details>
          )}
          {order.experienceSummary && (
            <details className={styles.long} open>
              <summary>About their experience</summary>
              <p>{order.experienceSummary}</p>
            </details>
          )}
        </section>

        <section className={styles.section}>
          <h3>Payment</h3>
          <div className={styles.payGrid}>
            <label className={styles.field}>
              <span>Amount paid (R)</span>
              <Input type="number" inputMode="numeric" min={0} value={paid} onChange={(e) => setPaid(e.target.value)} />
            </label>
            <div className={styles.owed}>
              <span>Still owed</span>
              <strong>{pricing.formatRand(outstanding)}</strong>
            </div>
          </div>
          <div className={styles.quick}>
            <Button
              variant="outline"
              size="sm"
              disabled={update.isPending}
              onClick={() =>
                save({
                  amountPaid: Math.max(order.deposit, paidNum),
                  status: status === "new" ? "deposit_paid" : status,
                })
              }
            >
              Deposit received ({pricing.formatRand(order.deposit)})
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={update.isPending}
              onClick={() => save({ amountPaid: order.total })}
            >
              Paid in full ({pricing.formatRand(order.total)})
            </Button>
          </div>
        </section>

        {!order.dataErased && (
          <section className={styles.section}>
            <h3>Client details &amp; files</h3>
            <IntakePanel order={order} />
          </section>
        )}

        <section className={styles.section}>
          <h3>Status &amp; notes</h3>
          <label className={styles.field}>
            <span>Status</span>
            <Select value={status} onValueChange={(v) => setStatus(v as OrderStatus)}>
              <SelectTrigger aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOrder.map((s) => (
                  <SelectItem key={s} value={s}>
                    {orderStatus.labels[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className={styles.field}>
            <span>Private notes (clients never see these)</span>
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <Button onClick={() => save()} disabled={!dirty || update.isPending} shape="pill" className={styles.saveBtn}>
            {update.isPending ? <Spinner size="sm" /> : <Save size={16} aria-hidden="true" />} Save changes
          </Button>
        </section>

        {!order.dataErased && (
          <section className={styles.section}>
            <h3>POPIA request</h3>
            <p className={styles.small}>
              If the client asks you to delete their information, erase it here. Their name, phone, email, job details, notes and
              review are removed. Only the anonymous payment record stays for your books.
            </p>
            {confirmErase ? (
              <div className={styles.quick}>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={erase.isPending}
                  onClick={() => erase.mutate({ id: order.id, confirm: "ERASE" })}
                >
                  {erase.isPending ? <Spinner size="sm" /> : <ShieldAlert size={15} aria-hidden="true" />} Yes, erase permanently
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmErase(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" className={styles.eraseBtn} onClick={() => setConfirmErase(true)}>
                <ShieldAlert size={15} aria-hidden="true" /> Erase client details
              </Button>
            )}
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}