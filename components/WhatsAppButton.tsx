import { MessageCircle } from "lucide-react";
import { Button } from "./Button";
import { usePublicSettings } from "../helpers/usePublicSettings";
import { phone } from "../helpers/phone";
import styles from "./WhatsAppButton.module.css";

interface Props {
  message?: string;
  label?: string;
  size?: "sm" | "md" | "lg";
  variant?: "solid" | "outline" | "onDark";
  className?: string;
}

/** Opens a WhatsApp chat with the business, with a pre-written message. Renders nothing until a number is set. */
export function WhatsAppButton({
  message = "Hi Sebenza CV! I'd like help with my CV.",
  label = "WhatsApp us",
  size = "lg",
  variant = "solid",
  className,
}: Props) {
  const { data } = usePublicSettings();
  const href = data?.settings.whatsappNumber ? phone.whatsappLink(data.settings.whatsappNumber, message) : null;
  if (!href) return null;
  return (
    <Button asChild size={size} shape="pill" variant={variant === "solid" ? "primary" : "outline"} className={`${styles[variant]} ${className ?? ""}`}>
      <a href={href} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={size === "sm" ? 16 : 19} aria-hidden="true" /> {label}
      </a>
    </Button>
  );
}

export default WhatsAppButton;