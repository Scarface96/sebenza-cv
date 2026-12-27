import { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./Dialog";
import { PostArt, POSTS } from "./SocialArt";
import { WhatsAppButton } from "./WhatsAppButton";
import styles from "./SocialFeed.module.css";

const SOCIALS = [
  {
    name: "Instagram",
    handle: "@sebenzacv",
    url: "https://www.instagram.com/sebenzacv/",
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    handle: "Sebenza CV",
    url: "https://www.facebook.com/profile.php?id=61596710001247",
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path d="M14 8.5V6.8c0-.8.5-1.3 1.3-1.3H17V2.2h-2.6C11.6 2.2 10 3.9 10 6.6v1.9H7.5v3.3H10V22h4V11.8h2.8l.5-3.3H14z" />
      </svg>
    ),
  },
  {
    name: "TikTok",
    handle: "@sebenzacv0",
    url: "https://www.tiktok.com/@sebenzacv0",
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path d="M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.3 6.3 0 1 0 5.4 6.3V8.6a8 8 0 0 0 4.4 1.4V6.6c-2.4 0-4.4-2-4.4-4.6z" />
      </svg>
    ),
  },
];

/** "Follow us" block: social profile links plus the launch posts as an Instagram-style grid with a full-size viewer. */
export function SocialFeed() {
  const [open, setOpen] = useState<number | null>(null);
  const current = open === null ? null : POSTS[open];

  const step = (d: number) => setOpen((i) => (i === null ? i : (i + d + POSTS.length) % POSTS.length));

  return (
    <div className={styles.wrap}>
      <div className={styles.socials}>
        {SOCIALS.map((s) => (
          <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className={styles.social}>
            <span className={styles.socialIcon}>{s.icon}</span>
            <span className={styles.socialText}>
              <strong>{s.name}</strong>
              <span>{s.handle}</span>
            </span>
          </a>
        ))}
        <WhatsAppButton size="md" label="WhatsApp us" message="Hi Sebenza CV! I saw your posts and I'd like help with my CV." />
      </div>

      <ul className={styles.grid}>
        {POSTS.map((p, i) => (
          <li key={p.n}>
            <button type="button" className={styles.tile} onClick={() => setOpen(i)} aria-label={`View post: ${p.title}`}>
              <PostArt n={p.n} />
              <span className={styles.zoom} aria-hidden="true">
                <Maximize2 size={16} />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent
          className={styles.viewer}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          {current && (
            <>
              <DialogTitle className={styles.viewerTitle}>{current.title}</DialogTitle>
              <DialogDescription className={styles.srOnly}>{current.alt}</DialogDescription>
              <div className={styles.viewerArt}>
                <PostArt n={current.n} />
              </div>
              <div className={styles.viewerNav}>
                <button type="button" className={styles.navBtn} onClick={() => step(-1)} aria-label="Previous post">
                  <ChevronLeft size={22} />
                </button>
                <span className={styles.count}>
                  {(open ?? 0) + 1} / {POSTS.length}
                </span>
                <button type="button" className={styles.navBtn} onClick={() => step(1)} aria-label="Next post">
                  <ChevronRight size={22} />
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default SocialFeed;
