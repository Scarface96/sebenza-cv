import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Landmark, List, ShoppingCart, Star, Tag } from "lucide-react";
import styles from "./QuickLinks.module.css";

type Item = { label: string; icon: ReactNode; href: string; route?: boolean };

const ITEMS: Item[] = [
  { label: "Prices", icon: <Tag />, href: "/#packages" },
  { label: "How it works", icon: <List />, href: "/#how" },
  { label: "Z83 & Gov", icon: <Landmark />, href: "/#government" },
  { label: "First CV", icon: <GraduationCap />, href: "/#matrics" },
  { label: "Before and after", icon: <Star />, href: "/#results" },
  { label: "Start my order", icon: <ShoppingCart />, href: "/order", route: true },
];

/** Slim row of shortcuts to the sections people look for most. */
export function QuickLinks() {
  return (
    <nav className={styles.wrap} aria-label="Jump to a section">
      <ul className={styles.row}>
        {ITEMS.map((it) => {
          const inner = (
            <>
              <span className={styles.icon} aria-hidden="true">
                {it.icon}
              </span>
              {it.label}
            </>
          );
          return (
            <li key={it.label}>
              {it.route ? (
                <Link to={it.href} className={styles.item}>
                  {inner}
                </Link>
              ) : (
                <a href={it.href} className={styles.item}>
                  {inner}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default QuickLinks;
