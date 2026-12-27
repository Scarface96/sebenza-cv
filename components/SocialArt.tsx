import { ReactNode } from "react";
import { pricing, PackageId } from "../helpers/pricing";
import { BrandMark } from "./BrandMark";
import { ScaledArt } from "./ScaledArt";
import styles from "./SocialArt.module.css";

/*
 * The Sebenza CV social media designs (Instagram / Facebook / TikTok posts and WhatsApp catalogue cards),
 * drawn in code at their real size (1080px wide) and scaled to fit. Prices come from helpers/pricing,
 * so the artwork switches from launch to regular prices on its own.
 */

const fmt = pricing.formatRand;
const cur = (id: PackageId) => pricing.currentPrice(pricing.getPackage(id));

function Was({ id, className }: { id: PackageId; className?: string }) {
  const launch = pricing.isLaunchActive();
  const p = pricing.getPackage(id);
  if (!launch || p.regularPrice <= p.launchPrice) return null;
  return <s className={className}>{fmt(p.regularPrice)}</s>;
}

function Top({ kicker, withMark }: { kicker: string; withMark?: boolean }) {
  return (
    <div className={styles.top}>
      <div className={styles.brand}>
        {withMark && <BrandMark size={44} />}
        SEBENZA <span className={styles.brandAccent}>CV</span>
      </div>
      <div className={styles.kicker}>{kicker}</div>
    </div>
  );
}

function Tick({ children }: { children: ReactNode }) {
  return (
    <div className={styles.li}>
      <div className={styles.dot}>✓</div>
      <div>{children}</div>
    </div>
  );
}

export type PostNumber = 1 | 2 | 3 | 4 | 5 | 6;

export const POSTS: { n: PostNumber; title: string; alt: string }[] = [
  { n: 6, title: "Meet Sebenza CV", alt: "Make your CV work as hard as you do. Professional CVs, cover letters and Z83 forms." },
  { n: 5, title: "How it works", alt: "Your new CV in 4 easy steps." },
  { n: 4, title: "CV tip: why CVs get ignored", alt: "Applied everywhere, heard nothing? What gets lost and what gets read by screening software." },
  { n: 3, title: "First Job Starter", alt: "No CV yet? No problem. First Job Starter for matrics and graduates." },
  { n: 2, title: "Government Jobs Pack", alt: "Small Z83 mistakes cost you the post. Government Jobs Pack." },
  { n: 1, title: "Our prices", alt: "Sebenza CV package prices." },
];

function PostBody({ n }: { n: PostNumber }) {
  const launch = pricing.isLaunchActive();
  const from = fmt(Math.min(...pricing.packages.map((p) => pricing.currentPrice(p))));
  const extraZ83 = pricing.addons.find((a) => a.id === "extra_z83")?.price ?? 60;

  switch (n) {
    case 6:
      return (
        <div className={`${styles.post} ${styles.green}`}>
          <div className={styles.blob} style={{ width: 760, height: 760, right: -260, top: -260 }} />
          <Top kicker="HELLO, MZANSI" withMark />
          <h1 className={styles.h1}>
            Make your CV
            <br />
            work as hard
            <br />
            <em>as you do.</em>
          </h1>
          <p className={styles.lead}>
            Professional, ATS-friendly CVs, cover letters and Z83 forms for South African job seekers, graduates and matriculants.
          </p>
          <div className={styles.chips}>
            <div className={styles.chip}>
              From <b>{from}</b>
            </div>
            <div className={styles.chip}>
              Ready in <b>less than 12 hours</b>
            </div>
            <div className={styles.chip}>Checked by a real person</div>
            <div className={styles.chip}>POPIA-compliant</div>
          </div>
          <div className={styles.cornerMark}>
            <BrandMark size={190} />
          </div>
          <div className={styles.foot}>
            <span className={styles.cta}>Order: sebenzacv.floot.app</span>
          </div>
        </div>
      );
    case 5:
      return (
        <div className={`${styles.post} ${styles.cream}`}>
          <div className={styles.blob} style={{ width: 600, height: 600, right: -240, bottom: -200 }} />
          <Top kicker="HOW IT WORKS" />
          <h1 className={styles.h1} style={{ fontSize: 84 }}>
            Your new CV in
            <br />
            <em>4 easy steps</em>
          </h1>
          <div className={styles.list} style={{ marginTop: 56, gap: 34 }}>
            {[
              ["Choose a package", `From ${from}. Not sure? WhatsApp us and we'll advise.`],
              ["Order & pay 50% to start", "Takes 3 minutes. Pay by EFT, the rest when you're happy."],
              ["Send us your info", "Old CV, job ad, certificates or WhatsApp voice notes."],
              ["Get your CV in less than 12 hours", "Every package. Human-checked, Word + PDF."],
            ].map(([t, d], i) => (
              <div key={t} className={styles.li}>
                <div className={styles.dot}>{i + 1}</div>
                <div>
                  <b>{t}</b>
                  <br />
                  <span className={styles.soft}>{d}</span>
                </div>
              </div>
            ))}
          </div>
          <div className={styles.foot}>
            <span>sebenzacv.floot.app</span>
            <span>WhatsApp 0XX XXX XXXX</span>
          </div>
        </div>
      );
    case 4:
      return (
        <div className={`${styles.post} ${styles.green}`}>
          <div className={styles.blob} style={{ width: 700, height: 700, left: -330, bottom: -330 }} />
          <Top kicker="CV TIP" />
          <h1 className={styles.h1} style={{ fontSize: 86 }}>
            Applied everywhere,
            <br />
            <em>heard nothing?</em>
          </h1>
          <p className={styles.lead}>
            Many employers use software (an ATS) that sorts CVs <b className={styles.bright}>before a person reads them</b>. Fancy templates often
            confuse it.
          </p>
          <div className={styles.vs}>
            <div className={`${styles.col} ${styles.bad}`}>
              <h3>✕ GETS LOST</h3>
              <div>Two columns &amp; tables</div>
              <div>Text boxes &amp; icons</div>
              <div>Photos &amp; graphics</div>
              <div>Duties, no results</div>
            </div>
            <div className={`${styles.col} ${styles.good}`}>
              <h3>✓ GETS READ</h3>
              <div>Clean single column</div>
              <div>Standard headings</div>
              <div>Keywords from the ad</div>
              <div>Achievements that stand out</div>
            </div>
          </div>
          <div className={styles.foot}>
            <span className={styles.cta}>We fix this from {fmt(cur("makeover"))}</span>
            <span>sebenzacv.floot.app</span>
          </div>
        </div>
      );
    case 3:
      return (
        <div className={`${styles.post} ${styles.cream}`}>
          <div className={styles.blob} style={{ width: 640, height: 640, right: -250, top: -250 }} />
          <Top kicker="MATRICS & GRADS" />
          <h1 className={styles.h1} style={{ fontSize: 88 }}>
            No CV yet?
            <br />
            <em>No problem.</em>
          </h1>
          <p className={styles.lead}>
            <b>First Job Starter:</b> your first CV for learnerships, internships and entry-level jobs.
          </p>
          <div className={styles.list}>
            <Tick>Built from scratch: no old CV needed</Tick>
            <Tick>Tell us your story by WhatsApp chat or voice notes</Tick>
            <Tick>Matric results, studies, volunteering &amp; part-time work shown properly</Tick>
            <Tick>Reusable cover letter template for learnerships</Tick>
          </div>
          <div className={styles.note}>
            <b>Squad deal:</b> order with 2 friends and you each pay R125
          </div>
          <div className={styles.foot}>
            <div className={styles.price}>{fmt(cur("first_job"))}</div>
            <span className={styles.cta}>Order: sebenzacv.floot.app</span>
          </div>
        </div>
      );
    case 2:
      return (
        <div className={`${styles.post} ${styles.green}`}>
          <div className={styles.blob} style={{ width: 640, height: 640, right: -260, bottom: -240 }} />
          <Top kicker="GOVERNMENT JOBS" />
          <h1 className={styles.h1} style={{ fontSize: 84 }}>
            Small Z83 mistakes
            <br />
            <em>cost you the post.</em>
          </h1>
          <p className={styles.lead}>
            <b className={styles.bright}>Government Jobs Pack:</b> your Z83 and CV done right for public service posts.
          </p>
          <div className={styles.list}>
            <Tick>Current Z83 completed in full, ready for you to check &amp; sign</Tick>
            <Tick>Government-style CV matched to the advert</Tick>
            <Tick>Checklist of exactly what to attach</Tick>
            <Tick>Step-by-step guide to submit before closing date</Tick>
          </div>
          <div className={styles.note}>
            Applying for more posts? <b>Each extra Z83 is {fmt(extraZ83)}</b>
          </div>
          <div className={styles.foot}>
            <div className={styles.price}>
              <Was id="government" className={styles.priceWas} />
              {fmt(cur("government"))}
            </div>
            <span className={styles.cta}>{launch ? `New Year price until ${pricing.launchEndsShort}` : "Ready in less than 12 hours"}</span>
          </div>
        </div>
      );
    case 1: {
      const order: PackageId[] = ["first_job", "makeover", "government", "application_pack", "premium"];
      const maxSave = Math.max(...pricing.packages.map((p) => p.regularPrice - p.launchPrice));
      return (
        <div className={`${styles.post} ${styles.cream}`}>
          <div className={styles.blob} style={{ width: 600, height: 600, left: -260, top: -240 }} />
          <Top kicker={launch ? "NEW YEAR PRICES" : "OUR PRICES"} />
          {launch ? (
            <h1 className={styles.h1} style={{ fontSize: 84 }}>
              Save up to <em>{fmt(maxSave)}</em>
              <br />
              until {pricing.launchEndsShort}
            </h1>
          ) : (
            <h1 className={styles.h1} style={{ fontSize: 84 }}>
              Professional CVs
              <br />
              from <em>{from}</em>
            </h1>
          )}
          <div className={styles.rows}>
            {order.map((id) => (
              <div key={id} className={styles.row}>
                <span className={styles.rowName}>{pricing.getPackage(id).name}</span>
                <span className={styles.rowPrice}>
                  <Was id={id} className={styles.rowWas} />
                  {fmt(cur(id))}
                </span>
              </div>
            ))}
          </div>
          <div className={styles.note}>
            <b>Refer a friend:</b> they get {fmt(pricing.referralFriendDiscount)} off, you earn {fmt(pricing.referralReward)} off your next order
          </div>
          <div className={styles.foot}>
            <span>sebenzacv.floot.app</span>
            <span>WhatsApp 0XX XXX XXXX</span>
          </div>
        </div>
      );
    }
  }
}

export function PostArt({ n, className }: { n: PostNumber; className?: string }) {
  const meta = POSTS.find((p) => p.n === n);
  return (
    <ScaledArt width={1080} height={1350} label={meta?.alt ?? "Sebenza CV post"} className={className}>
      <PostBody n={n} />
    </ScaledArt>
  );
}

const PACKAGE_ART: { id: PackageId; tag: string; feats: string[] }[] = [
  { id: "first_job", tag: "For matrics, students & graduates", feats: ["CV built from scratch", "WhatsApp chat or voice notes", "Learnership cover letter template"] },
  { id: "makeover", tag: "Your CV isn't getting replies", feats: ["Full ATS-friendly rewrite", "Duties turned into achievements", "Word + PDF, 1 free revision"] },
  { id: "government", tag: "Z83 + CV for public service posts", feats: ["Z83 completed in full", "Government-style CV", "Attach & submit checklist"] },
  { id: "application_pack", tag: "For a job you really want", feats: ["Everything in CV Makeover", "Cover letter for one job ad", "Reusable cover letter template"] },
  { id: "premium", tag: "Competitive roles & career changes", feats: ["Everything in Application Pack", "LinkedIn profile rewrite", "Interview prep: 12 questions"] },
];

export const PACKAGE_ART_ORDER = PACKAGE_ART.map((p) => p.id);

export function PackageArt({ id, className }: { id: PackageId; className?: string }) {
  const art = PACKAGE_ART.find((p) => p.id === id)!;
  const pkg = pricing.getPackage(id);
  return (
    <ScaledArt width={1080} height={1080} label={`${pkg.name}, ${fmt(cur(id))}. ${art.tag}.`} className={className}>
      <div className={styles.cat}>
        <div className={styles.catBlob} />
        <div className={styles.catHead}>
          <div className={styles.catBrand}>
            SEBENZA <b>CV</b>
          </div>
          {pkg.popular && <div className={styles.catPop}>MOST POPULAR</div>}
        </div>
        <h2 className={styles.catName}>{pkg.name}</h2>
        <div className={styles.catTag}>{art.tag}</div>
        <div className={styles.catFeats}>
          {art.feats.map((f) => (
            <div key={f} className={styles.catFeat}>
              <span>✓</span>
              {f}
            </div>
          ))}
        </div>
        <div className={styles.catBottom}>
          <div className={styles.catPrice}>
            <Was id={id} className={styles.catWas} />
            {fmt(cur(id))}
          </div>
          <div className={styles.catTurn}>
            Ready in less than
            <br />
            <b>{pkg.turnaround}</b>
          </div>
        </div>
      </div>
    </ScaledArt>
  );
}

