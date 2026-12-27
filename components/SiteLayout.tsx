import { ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { FileSearch, Home, Lock, MessageCircle, ShoppingBag, Tag } from "lucide-react";
import { Button } from "./Button";
import { BrandMark } from "./BrandMark";
import { FloatingWhatsApp } from "./FloatingWhatsApp";
import { usePublicSettings } from "../helpers/usePublicSettings";
import { phone } from "../helpers/phone";
import styles from "./SiteLayout.module.css";

export function SiteLayout({ children }: { children: ReactNode }) {
  const { data } = usePublicSettings();
  const { pathname, hash } = useLocation();
  const isOwnerArea = pathname.startsWith("/admin") || pathname.startsWith("/login");
  const wa = data?.settings.whatsappNumber
    ? phone.whatsappLink(data.settings.whatsappNumber, "Hi Sebenza CV! I'd like help with my CV.")
    : null;
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand} aria-label="Sebenza CV home">
            <span className={styles.logoMark}>
              <BrandMark size={26} />
            </span>
            <span className={styles.wordmark}>
              Sebenza<span className={styles.wordmarkAccent}> CV</span>
            </span>
          </Link>
          <nav className={styles.nav} aria-label="Main">
            <a href="/#packages" className={styles.navLink}>
              Prices
            </a>
            <a href="/#who-we-help" className={styles.navLink}>
              Who we help
            </a>
            <NavLink
              to="/track"
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navActive : ""}`}
            >
              Track order
            </NavLink>
          </nav>
          {wa && !isOwnerArea && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className={styles.waHeader} aria-label="WhatsApp us">
              <MessageCircle size={18} aria-hidden="true" />
              <span className={styles.waHeaderText}>WhatsApp</span>
            </a>
          )}
          <Button asChild shape="pill" className={styles.cta}>
            <Link to="/order">Order now</Link>
          </Button>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div>
            <p className={styles.footerBrand}>Sebenza CV</p>
            <p className={styles.footerText}>
              AI-assisted, human-checked CVs and job applications for South African job seekers.
            </p>
          </div>
          <div className={styles.footerLinks}>
            <Link to="/order">Place an order</Link>
            <Link to="/track">Track your order</Link>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer">
                WhatsApp us
              </a>
            )}
            {data?.settings.businessEmail && (
              <a href={`mailto:${data.settings.businessEmail}`}>{data.settings.businessEmail}</a>
            )}
            <a href="/#faq">FAQ</a>
            <Link to="/privacy">Privacy &amp; POPIA</Link>
            <Link to="/admin">Owner login</Link>
          </div>
          <p className={styles.footerSmall}>
            <Lock size={14} aria-hidden="true" /> We handle your information in line with POPIA. See our{" "}
            <Link to="/privacy">privacy notice</Link>.
          </p>
        </div>
      </footer>
      {!isOwnerArea && <FloatingWhatsApp />}
      {!isOwnerArea && (
        <nav className={styles.tabbar} aria-label="App">
          <Link to="/" className={`${styles.tab} ${pathname === "/" && hash !== "#packages" ? styles.tabOn : ""}`}>
            <Home size={21} aria-hidden="true" />
            <span>Home</span>
          </Link>
          <a href="/#packages" className={`${styles.tab} ${pathname === "/" && hash === "#packages" ? styles.tabOn : ""}`}>
            <Tag size={21} aria-hidden="true" />
            <span>Prices</span>
          </a>
          <Link to="/order" className={`${styles.tab} ${pathname.startsWith("/order") ? styles.tabOn : ""}`}>
            <ShoppingBag size={21} aria-hidden="true" />
            <span>Order</span>
          </Link>
          <Link to="/track" className={`${styles.tab} ${pathname.startsWith("/track") || pathname.startsWith("/intake") ? styles.tabOn : ""}`}>
            <FileSearch size={21} aria-hidden="true" />
            <span>My order</span>
          </Link>
        </nav>
      )}
    </div>
  );
}

export default SiteLayout;
