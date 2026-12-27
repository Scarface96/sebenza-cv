import { Copy, CreditCard, Landmark, MessageCircle, Smartphone } from "lucide-react";
import { Button } from "./Button";
import { toast } from "../helpers/toast";
import { phone } from "../helpers/phone";
import { pricing } from "../helpers/pricing";
import type { PublicSettings } from "../endpoints/settings/public_GET.schema";
import styles from "./PaymentDetails.module.css";

interface Props {
  settings: PublicSettings;
  reference: string;
  amountDue: number;
  amountLabel: string;
  whatsappMessage: string;
  className?: string;
}

function copy(text: string, label: string) {
  navigator.clipboard
    .writeText(text)
    .then(() => toast.success(`${label} copied`))
    .catch(() => toast.error("Couldn't copy. Please copy it by hand."));
}

export function PaymentDetails({ settings, reference, amountDue, amountLabel, whatsappMessage, className }: Props) {
  const hasBank = !!(settings.bankName && settings.accountNumber);
  const wa = settings.whatsappNumber ? phone.whatsappLink(settings.whatsappNumber, whatsappMessage) : null;
  const payLink = settings.paymentLink && settings.paymentLink.startsWith("https://") ? settings.paymentLink : null;

  return (
    <div className={`${styles.wrap} ${className ?? ""}`}>
      <div className={styles.amountRow}>
        <span>{amountLabel}</span>
        <strong>{pricing.formatRand(amountDue)}</strong>
      </div>

      {payLink && (
        <div className={styles.option}>
          <p className={styles.optionTitle}>
            <CreditCard size={17} aria-hidden="true" /> Fastest: pay online now
          </p>
          <Button asChild size="lg" shape="pill" className={styles.payButton}>
            <a href={payLink} target="_blank" rel="noopener noreferrer">
              {settings.paymentLinkLabel || "Pay now with Instant EFT or card"}
            </a>
          </Button>
          <p className={styles.optionNote}>
            Enter <strong>{pricing.formatRand(amountDue)}</strong> and use <strong>{reference}</strong> as the reference if you're asked.
          </p>
        </div>
      )}

      {payLink && hasBank && <p className={styles.optionTitle}>Or pay by EFT from your banking app</p>}
      {hasBank ? (
        <dl className={styles.bank}>
          <div>
            <dt>Bank</dt>
            <dd>{settings.bankName}</dd>
          </div>
          {settings.accountHolder && (
            <div>
              <dt>Account holder</dt>
              <dd>{settings.accountHolder}</dd>
            </div>
          )}
          <div>
            <dt>Account number</dt>
            <dd className={styles.copyable}>
              {settings.accountNumber}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Copy account number"
                onClick={() => copy(settings.accountNumber, "Account number")}
              >
                <Copy size={15} />
              </Button>
            </dd>
          </div>
          {settings.branchCode && (
            <div>
              <dt>Branch code</dt>
              <dd>{settings.branchCode}</dd>
            </div>
          )}
          <div>
            <dt>Reference</dt>
            <dd className={styles.copyable}>
              <strong>{reference}</strong>
              <Button variant="ghost" size="icon-sm" aria-label="Copy reference" onClick={() => copy(reference, "Reference")}>
                <Copy size={15} />
              </Button>
            </dd>
          </div>
        </dl>
      ) : (
        !payLink && (
          <p className={styles.noBank}>
            <Landmark size={18} aria-hidden="true" /> We'll send you our banking details on WhatsApp. Use{" "}
            <strong>{reference}</strong> as your payment reference.
          </p>
        )
      )}

      {settings.cashSendNumber && (
        <div className={styles.option}>
          <p className={styles.optionTitle}>
            <Smartphone size={17} aria-hidden="true" /> No bank app? Send cash
          </p>
          <p className={styles.optionNote}>
            Use your bank's cash-send service (for example eWallet, Instant Money or CashSend) at an ATM or in your banking app, to{" "}
            <strong>+{settings.cashSendNumber}</strong>. Then WhatsApp us the PIN or voucher number with your order number{" "}
            <strong>{reference}</strong>.
          </p>
        </div>
      )}

      {wa && (
        <Button asChild size="lg" shape="pill" className={styles.waButton}>
          <a href={wa} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} aria-hidden="true" /> Send proof of payment &amp; my info on WhatsApp
          </a>
        </Button>
      )}
    </div>
  );
}