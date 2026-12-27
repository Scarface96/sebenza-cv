import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { ArrowLeft, CalendarClock, Coins, FileText, MessageCircle, Paperclip } from "lucide-react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import { StudioGenerator } from "../components/StudioGenerator";
import { StudioEditor } from "../components/StudioEditor";
import { adminDocumentHooks } from "../helpers/adminDocumentHooks";
import { documentKinds } from "../helpers/documentKinds";
import { orderStatus } from "../helpers/orderStatus";
import { pricing } from "../helpers/pricing";
import { phone } from "../helpers/phone";
import styles from "./admin.studio.$orderId.module.css";

export default function StudioPage() {
  const { orderId: raw } = useParams();
  const orderId = Number(raw);
  const valid = Number.isInteger(orderId) && orderId > 0;
  const { data, isFetching, isError, error, refetch } = adminDocumentHooks.useList(valid ? orderId : 0);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const docs = data?.documents ?? [];
  const selected = docs.find((d) => d.id === selectedId) ?? null;

  useEffect(() => {
    if (data && (selectedId === null || !data.documents.some((d) => d.id === selectedId)) && data.documents.length) {
      setSelectedId(data.documents[data.documents.length - 1].id);
    }
  }, [data, selectedId]);

  if (!valid) return <p className={styles.error}>That order link isn't valid.</p>;

  const order = data?.order;
  const sharedCount = docs.filter((d) => d.status !== "draft").length;
  const waMsg = order
    ? `Hi ${order.fullName.split(" ")[0]}, your Sebenza CV documents for order ${order.reference} are ready to check. Open https://sebenzacv.floot.app/track?ref=${order.reference} , enter your cellphone number, then tap "Your documents" to read, download and approve them.`
    : "";
  const wa = order ? phone.whatsappLink(order.phone, waMsg) : null;

  return (
    <div className={styles.page}>
      <Helmet>
        <title>{`${order ? `AI Studio · ${order.fullName}` : "AI Studio"} – Sebenza CV`}</title>
      </Helmet>
      <div className={styles.container}>
        <Link to="/admin" className={styles.back}>
          <ArrowLeft size={16} aria-hidden="true" /> All orders
        </Link>

        {isError && (
          <div className={styles.error} role="alert">
            {error instanceof Error ? error.message : "Couldn't load this order."}
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        )}

        {!data && isFetching && (
          <div className={styles.loading}>
            <Skeleton className={styles.skHead} />
            <Skeleton className={styles.skBody} />
          </div>
        )}

        {order && (
          <>
            <header className={styles.header}>
              <div className={styles.headMain}>
                <h1 className={styles.title}>{order.fullName}</h1>
                <p className={styles.sub}>
                  <span className={styles.ref}>{order.reference}</span> · {pricing.getPackage(order.package).name} · {order.targetJob}
                </p>
                <div className={styles.facts}>
                  <Badge variant={orderStatus.badgeVariant[order.status]}>{orderStatus.labels[order.status]}</Badge>
                  {order.closingDate && (
                    <span className={styles.fact}>
                      <CalendarClock size={14} aria-hidden="true" /> Closes {order.closingDate}
                    </span>
                  )}
                  <span className={styles.fact}>
                    <Paperclip size={14} aria-hidden="true" />
                    {order.hasIntake ? `Details form in · ${order.intakeFiles} file${order.intakeFiles === 1 ? "" : "s"}` : "No details form yet"}
                  </span>
                  <span className={styles.fact} title="Floot credits spent on AI for this order">
                    <Coins size={14} aria-hidden="true" /> {Math.round(data.creditsUsed)} AI credits
                  </span>
                </div>
              </div>
              {wa && sharedCount > 0 && (
                <Button asChild shape="pill" className={styles.wa}>
                  <a href={wa} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={16} aria-hidden="true" /> Tell client on WhatsApp
                  </a>
                </Button>
              )}
            </header>
            {!order.hasIntake && (
              <p className={styles.tip}>
                Tip: the AI writes better once the client fills in their details form. You can still write from the order form and job ad.
              </p>
            )}

            <div className={styles.layout}>
              <aside className={styles.side}>
                <StudioGenerator order={order} existingKinds={docs.map((d) => d.kind)} onCreated={(ids) => ids.length && setSelectedId(ids[0])} />
                <section className={styles.list} aria-label="Documents for this order">
                  <h2 className={styles.listTitle}>Documents ({docs.length})</h2>
                  {docs.length === 0 ? (
                    <p className={styles.empty}>Nothing yet. Pick a document and an AI model above.</p>
                  ) : (
                    <ul>
                      {[...docs].reverse().map((d) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            className={`${styles.item} ${d.id === selectedId ? styles.itemOn : ""}`}
                            onClick={() => setSelectedId(d.id)}
                          >
                            <FileText size={16} aria-hidden="true" className={styles.itemIcon} />
                            <span className={styles.itemMain}>
                              <span className={styles.itemTitle}>{d.title}</span>
                              <span className={styles.itemMeta}>
                                {documentKinds.label(d.kind)} ·{" "}
                                {new Date(d.createdAt).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </span>
                            <Badge variant={documentKinds.statusVariant[d.status]} className={styles.itemBadge}>
                              {documentKinds.statusLabels[d.status]}
                            </Badge>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </aside>

              <main className={styles.main}>
                {selected ? (
                  <StudioEditor key={selected.id} doc={selected} orderId={order.id} onDeleted={() => setSelectedId(null)} />
                ) : (
                  <div className={styles.placeholder}>
                    <FileText size={36} aria-hidden="true" />
                    <p>Your drafts open here. Edit them, improve them with AI, then send them to the client to approve.</p>
                  </div>
                )}
              </main>
            </div>
          </>
        )}
      </div>
    </div>
  );
}