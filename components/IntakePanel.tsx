import { useQuery } from "@tanstack/react-query";
import { ClipboardCopy, Download, FileText, Link2, MessageCircle } from "lucide-react";
import { Button } from "./Button";
import { Skeleton } from "./Skeleton";
import { getAdminIntake } from "../endpoints/admin/intake_GET.schema";
import type { AdminOrder } from "../endpoints/admin/orders_GET.schema";
import { aiBrief } from "../helpers/aiBrief";
import { phone } from "../helpers/phone";
import { toast } from "../helpers/toast";
import styles from "./IntakePanel.module.css";

function copy(text: string, label: string) {
  navigator.clipboard
    .writeText(text)
    .then(() => toast.success(label))
    .catch(() => toast.error("Couldn't copy. Try again."));
}

/** Shows the client's intake answers and files for one order, with a one-click AI brief. */
export function IntakePanel({ order, className }: { order: AdminOrder; className?: string }) {
  const { data, isFetching, isError } = useQuery({
    queryKey: ["admin", "intake", order.id],
    queryFn: () => getAdminIntake({ orderId: order.id }),
  });
  const intakeLink = `https://sebenzacv.floot.app/intake?ref=${order.reference}`;
  const askMsg = `Hi ${order.fullName.split(" ")[0]}, please fill in your details for order ${order.reference} here (about 10 minutes): ${intakeLink} . You can upload your old CV, certificates and the job ad there. Voice notes here are fine too!`;
  const wa = order.phone ? phone.whatsappLink(order.phone, askMsg) : null;

  if (isFetching && !data) return <Skeleton className={styles.skeleton} />;
  if (isError) return <p className={styles.muted}>Couldn't load the client's details.</p>;

  const intake = data?.intake;
  if (!intake) {
    return (
      <div className={`${styles.wrap} ${className ?? ""}`}>
        <p className={styles.muted}>The client hasn't filled in their details yet.</p>
        <div className={styles.actions}>
          {wa && (
            <Button asChild size="sm" shape="pill" className={styles.wa}>
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={15} aria-hidden="true" /> Send intake link on WhatsApp
              </a>
            </Button>
          )}
          <Button size="sm" shape="pill" variant="outline" onClick={() => copy(intakeLink, "Intake link copied")}>
            <Link2 size={15} aria-hidden="true" /> Copy link
          </Button>
        </div>
      </div>
    );
  }

  const a = intake.answers;
  const brief = aiBrief(order, a);
  return (
    <div className={`${styles.wrap} ${className ?? ""}`}>
      <p className={styles.received}>
        Details received {new Date(intake.updatedAt).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" })}
      </p>
      <div className={styles.actions}>
        <Button size="sm" shape="pill" onClick={() => copy(brief, "AI brief copied: paste it into your AI tool")}>
          <ClipboardCopy size={15} aria-hidden="true" /> Copy AI brief
        </Button>
      </div>
      {intake.files.length > 0 && (
        <ul className={styles.files}>
          {intake.files.map((f) => (
            <li key={f.name + f.sizeBytes}>
              <FileText size={15} aria-hidden="true" />
              <span className={styles.fileName}>{f.name}</span>
              {f.url && (
                <a href={f.url} target="_blank" rel="noopener noreferrer" className={styles.download}>
                  <Download size={14} aria-hidden="true" /> Open
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      <details className={styles.answers}>
        <summary>See all answers</summary>
        <pre>{brief.slice(brief.indexOf("TARGET JOB"))}</pre>
      </details>
    </div>
  );
}