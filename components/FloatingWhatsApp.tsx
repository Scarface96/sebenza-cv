import { MessageCircle } from "lucide-react";
import { usePublicSettings } from "../helpers/usePublicSettings";
import { phone } from "../helpers/phone";
import styles from "./FloatingWhatsApp.module.css";

/** Always-visible WhatsApp bubble in the bottom-right corner of public pages. */
export function FloatingWhatsApp({ className }: { className?: string }) {
  const { data } = usePublicSettings();
  const href = data?.settings.whatsappNumber
    ? phone.whatsappLink(data.settings.whatsappNumber, "Hi Sebenza CV! I have a question about your CV services.")
    : null;
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${styles.fab} ${className ?? ""}`}
      aria-label="Chat to Sebenza CV on WhatsApp"
    >
      <MessageCircle size={26} aria-hidden="true" />
      <span className={styles.label}>Chat on WhatsApp</span>
    </a>
  );
}