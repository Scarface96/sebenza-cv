import { Link } from "react-router-dom";
import { pricing } from "../helpers/pricing";
import { PackageArt, PACKAGE_ART_ORDER } from "./SocialArt";
import styles from "./PackageStrip.module.css";

/** All five packages as swipeable catalogue cards (the same cards as the WhatsApp catalogue). */
export function PackageStrip() {
  return (
    <ul className={styles.strip}>
      {PACKAGE_ART_ORDER.map((id) => (
        <li key={id} className={styles.item}>
          <Link to={`/order?package=${id}`} className={styles.card} aria-label={`Order ${pricing.getPackage(id).name}`}>
            <PackageArt id={id} />
            <span className={styles.cta}>Order now</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default PackageStrip;
