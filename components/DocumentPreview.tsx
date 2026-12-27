import { Fragment, type ReactElement } from "react";
import { docMarkdown, type DocRun } from "../helpers/docMarkdown";
import styles from "./DocumentPreview.module.css";

/** Highlights the gaps the writer still has to fill. */
function Runs({ runs }: { runs: DocRun[] }) {
  return (
    <>
      {runs.map((r, i) => {
        const parts = r.text.split(/(\[(?:ASK CLIENT|CLIENT MUST ANSWER)[^\]]*\])/gi);
        return (
          <Fragment key={i}>
            {parts.map((p, j) =>
              /^\[(ASK CLIENT|CLIENT MUST ANSWER)/i.test(p) ? (
                <mark key={j} className={styles.gap}>
                  {p}
                </mark>
              ) : r.bold ? (
                <strong key={j}>{p}</strong>
              ) : (
                <Fragment key={j}>{p}</Fragment>
              ),
            )}
          </Fragment>
        );
      })}
    </>
  );
}

/** Renders a document the way the Word/PDF export lays it out: one clean column on white paper. */
export function DocumentPreview({ body, className }: { body: string; className?: string }) {
  const blocks = docMarkdown.parse(body);
  if (blocks.length === 0) return <div className={`${styles.paper} ${styles.empty} ${className ?? ""}`}>Nothing here yet.</div>;
  const out: ReactElement[] = [];
  let bullets: ReactElement[] = [];
  let afterTitle = false;
  const flush = (k: string) => {
    if (bullets.length) out.push(<ul key={`ul-${k}`} className={styles.ul}>{bullets}</ul>);
    bullets = [];
  };
  blocks.forEach((b, i) => {
    if (b.type === "bullet") {
      bullets.push(<li key={i}><Runs runs={b.runs} /></li>);
      return;
    }
    flush(String(i));
    if (b.type === "gap") return;
    if (b.type === "title") {
      afterTitle = true;
      out.push(<h1 key={i} className={styles.title}><Runs runs={b.runs} /></h1>);
    } else if (b.type === "h2") {
      afterTitle = false;
      out.push(<h2 key={i} className={styles.h2}><Runs runs={b.runs} /></h2>);
    } else if (b.type === "h3") {
      out.push(<h3 key={i} className={styles.h3}><Runs runs={b.runs} /></h3>);
    } else {
      out.push(<p key={i} className={afterTitle ? styles.contact : styles.p}><Runs runs={b.runs} /></p>);
    }
  });
  flush("end");
  return <article className={`${styles.paper} ${className ?? ""}`}>{out}</article>;
}