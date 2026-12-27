import { Navigate } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Lock } from "lucide-react";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import { useAuth } from "../helpers/useAuth";
import styles from "./login.module.css";

export default function LoginPage() {
  const { authState } = useAuth();
  if (authState.type === "authenticated" && authState.user.role === "admin") {
    return <Navigate to="/admin" replace />;
  }
  return (
    <div className={styles.page}>
      <Helmet>
        <title>Owner login – Sebenza CV</title>
      </Helmet>
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true">
          <Lock size={22} />
        </span>
        <h1 className={styles.title}>Owner login</h1>
        <p className={styles.muted}>
          For the business owner only. Clients don't need an account: they can{" "}
          <a href="/track">track their order</a> with their order number.
        </p>
        <PasswordLoginForm />
        <p className={styles.hint}>
          First time? Click <strong>Forgot password?</strong> and enter your email to set your password.
        </p>
      </div>
    </div>
  );
}