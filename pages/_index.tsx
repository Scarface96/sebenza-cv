import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import {
  ArrowRight,
  Bot,
  Check,
  ClipboardCheck,
  Clock,
  FileCheck2,
  GraduationCap,
  Landmark,
  Lock,
  MapPin,
  MessageCircle,
  Repeat,
  School,
  ShieldCheck,
  Star,
  UserCheck,
  X,
} from "lucide-react";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/Accordion";
import { QuickLinks } from "../components/QuickLinks";
import { SocialFeed } from "../components/SocialFeed";
import { pricing, PackageInfo } from "../helpers/pricing";
import { useScrollReveal } from "../helpers/useScrollReveal";
import { usePublicContent } from "../helpers/usePublicContent";
import styles from "./_index.module.css";

function Reveal({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  const ref = useScrollReveal({ threshold: 0, rootMargin: "0px 0px 160px 0px" });
  return (
    <section id={id} ref={ref} className={`${styles.reveal} ${className ?? ""}`}>
      {children}
    </section>
  );
}

function Price({ pkg, onDark }: { pkg: PackageInfo; onDark?: boolean }) {
  const launch = pricing.isLaunchActive();
  return (
    <div className={styles.priceRow}>
      <span className={styles.price}>{pricing.formatRand(pricing.currentPrice(pkg))}</span>
      {launch && pkg.regularPrice > pkg.launchPrice && (
        <span className={onDark ? styles.wasOnDark : styles.was}>
          <span className={styles.srOnly}>Regular price </span>
          {pricing.formatRand(pkg.regularPrice)}
        </span>
      )}
    </div>
  );
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} aria-hidden="true" className={i <= Math.round(value) ? styles.starOn : styles.starOff} />
      ))}
    </span>
  );
}

const steps = [
  { title: "Choose a package", text: "Prices start at R150. Not sure which one? WhatsApp us and we'll advise." },
  { title: "Order and pay 50%", text: "Ordering takes about 3 minutes. Pay half by EFT to start." },
  { title: "Send your information", text: "Your old CV, the job ad, certificates or a few WhatsApp voice notes." },
  { title: "Get your CV and apply", text: "Your checked draft in less than 12 hours, one free round of changes, then Word and PDF." },
];

const audiences = [
  {
    id: "graduates",
    icon: <GraduationCap size={28} />,
    title: "Unemployed graduates",
    pain: "You have a qualification but no experience, and your applications disappear without a reply.",
    help: [
      "Your degree or diploma, projects and key modules written for employers",
      "Vac work, tutoring, part-time jobs and leadership roles turned into experience",
      "CV and cover letter matched to graduate programmes and entry-level ads",
    ],
    pkg: "application_pack" as const,
    pkgNote: "Recommended for graduates: a tailored cover letter makes a big difference",
    wa: "Hi Sebenza CV! I'm a graduate looking for work and need help with my CV.",
  },
  {
    id: "matrics",
    icon: <School size={28} />,
    title: "Matriculants",
    pain: "Matric is done and you need a first CV for learnerships, internships and entry-level jobs.",
    help: [
      "A CV built from scratch from a short WhatsApp chat or voice notes",
      "Your subjects and results, school leadership, sport, church and volunteer work",
      "Reusable cover letter template for learnership and internship applications",
    ],
    pkg: "first_job" as const,
    pkgNote: "Squad deal: order with 2 friends and you each pay R125",
    wa: "Hi Sebenza CV! I finished matric and need my first CV.",
  },
  {
    id: "government",
    icon: <Landmark size={28} />,
    title: "Government job applicants",
    pain: "Public service posts need a correct Z83 plus a CV, and small mistakes get applications disqualified.",
    help: [
      "The current Z83 completed in full for the post, ready for you to check and sign",
      "A CV matched to the advert's requirements and duties",
      "A checklist of what to attach and how to submit before the closing time",
    ],
    pkg: "government" as const,
    pkgNote: "Applying for more than one post? Each extra Z83 is R60",
    wa: "Hi Sebenza CV! I need help with a government job application and the Z83.",
  },
];

const qualitySteps = [
  { icon: <MessageCircle size={20} />, title: "You send your information", text: "Old CV, job ad, certificates or voice notes. We only use what you give us." },
  { icon: <Bot size={20} />, title: "AI prepares a first draft", text: "This keeps prices low and turnaround fast. It is never sent to you as-is." },
  { icon: <UserCheck size={20} />, title: "A person checks every line", text: "Our editor compares each line with what you sent and removes anything that isn't true or can't be backed up." },
  { icon: <ClipboardCheck size={20} />, title: "Quality checklist", text: "Spelling and grammar, dates that add up, contact details, keywords from the job ad, and a layout screening software can read." },
  { icon: <Check size={20} />, title: "You approve it", text: "You check the draft and ask for changes. One round is free within 7 days." },
];

const faqs = [
  { q: 'What does "ATS-friendly" mean?', a: "Many employers and recruitment agencies use applicant tracking software to sort CVs before a person reads them. It struggles with tables, text boxes, columns and pictures. We use a clean single-column layout with standard headings, so the software reads every word and you still look professional to a human." },
  { q: "Do you use AI to write my CV?", a: "AI prepares a first draft, which keeps prices low and turnaround fast. A person then checks every line against the information you sent, fixes anything that's wrong, and makes sure it sounds like you. Nothing is invented and no draft goes out unchecked." },
  { q: "Are your reviews and examples real?", a: "Yes. Reviews can only be left by clients whose order is completed, or added with the client's permission from a message they sent us. Before-and-after examples are only published with the client's permission and with their personal details removed. Where we show an illustrative example, we label it clearly." },
  { q: "What happens to my personal information?", a: "We use it only to complete your order and to contact you about it. We never sell or share it. Your CV files and the documents you send are deleted 30 days after delivery. You can ask us at any time to show, correct or delete your information. See our privacy notice for the details." },
  { q: "I don't have a CV at all. Can you still help?", a: "Yes. Matriculants can choose the First Job Starter. If you've worked before but never had a CV, any package works: we build it from a short WhatsApp chat or voice notes at the same price." },
  { q: "Will you sign or submit my Z83 for me?", a: "No. You must check and sign it yourself. We fill it in completely and correctly, then send you clear steps for signing and submitting it the way the advert asks." },
  { q: "How quickly will I get my CV?", a: "Fast, because we know you're applying now. The clock starts once we have your deposit and your information. Every package is ready in less than 12 hours, including the Premium Pack with your LinkedIn profile rewrite and interview prep. If the job closes soon, tell us the closing date when you order." },
  { q: "How do I pay?", a: "By EFT or instant payment. You pay 50% to start and the rest once you're happy with your draft. You'll see our bank details as soon as you place your order. Use your order number as the payment reference." },
  { q: "How does the referral reward work?", a: "After you order, your order number is your referral code. When a friend uses it on their first order they get R25 off, and once they've paid their deposit you earn R25 off your next order with us." },
];

export default function HomePage() {
  const main = pricing.packages.filter((p) => !p.specialist);
  const specialist = pricing.packages.filter((p) => p.specialist);
  const launch = pricing.isLaunchActive();
  const fromPrice = pricing.formatRand(Math.min(...pricing.packages.map((p) => pricing.currentPrice(p))));
  const { data: content, isFetching: contentLoading } = usePublicContent();
  const reviews = content?.reviews ?? [];
  const showcase = content?.showcase ?? [];
  const hasResults = reviews.length > 0 || showcase.length > 0;

  return (
    <>
      <Helmet>
        <title>Sebenza CV – Professional CVs, Z83 help and cover letters in South Africa</title>
        <meta name="description" content="ATS-ready CVs, cover letters, Z83 forms and interview prep for South African job seekers, graduates and matriculants. Human-checked, POPIA-compliant. From R150, ready in less than 12 hours." />
        <meta property="og:title" content="Sebenza CV – Make your CV work as hard as you do" />
        <meta property="og:description" content="Human-checked CVs for South African job seekers. From R150, ready in less than 12 hours. Order online or on WhatsApp." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://sebenzacv.floot.app/" />
        <link rel="canonical" href="https://sebenzacv.floot.app/" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ProfessionalService",
            name: "Sebenza CV",
            url: "https://sebenzacv.floot.app/",
            description: "AI-assisted, human-checked CV writing, cover letters, Z83 forms and interview preparation for South African job seekers.",
            areaServed: { "@type": "Country", name: "South Africa" },
            priceRange: "R150–R700",
          })}
        </script>
      </Helmet>

      {/* HERO */}
      <section className={styles.hero}>
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrowPill}>
              <UserCheck size={16} aria-hidden="true" /> Every CV checked by a real person
            </p>
            <h1 className={styles.heroTitle}>
              Make your CV work as hard <em>as you do.</em>
            </h1>
            <p className={styles.heroLead}>
              Professional CVs, cover letters and Z83 forms for South African job seekers, graduates and matriculants.
            </p>
            <div className={styles.heroActions}>
              <Button asChild size="lg" shape="pill" className={styles.ctaAccent}>
                <Link to="/order">
                  Order from {fromPrice} <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </Button>
              <WhatsAppButton variant="onDark" label="Ask on WhatsApp" />
            </div>
            <ul className={styles.trustRow}>
              {["Ready in less than 12 hours", "Pay 50% to start", "1 free revision"].map((x) => (
                <li key={x}>
                  <Check size={17} aria-hidden="true" /> {x}
                </li>
              ))}
            </ul>
            <p className={styles.trackHint}>
              Already ordered? <Link to="/track">Track your order</Link>
            </p>
          </div>

          <div className={styles.beforeAfter} role="group" aria-label="Illustrative example of a CV before and after">
            <div className={styles.beforeCard}>
              <p className={styles.baLabelBefore}>Before</p>
              <p className={styles.beforeTitle}>CURRICULUM VITAE OF THABO</p>
              <p className={styles.beforeText}>Shop assistant. Responsible for duties at the store. Hard worker, honest and reliable.</p>
            </div>
            <div className={styles.afterCard}>
              <p className={styles.baLabelAfter}>After</p>
              <p className={styles.afterTitle}>Thabo M.</p>
              <p className={styles.afterSub}>Sales Assistant · Soweto, Gauteng</p>
              <p className={styles.afterHeading}>Experience</p>
              <ul className={styles.afterList}>
                <li>Served 150+ customers per shift at a busy till point</li>
                <li>Balanced daily cash-ups with no shortfalls for 8 months</li>
                <li>Trained 3 new staff on stock counts and returns</li>
              </ul>
              <p className={styles.afterHeading}>Skills</p>
              <p className={styles.afterSkills}>Cash handling, stock control, customer service, till systems</p>
            </div>
            <p className={styles.baNote}>Illustrative example. We only use facts you give us.</p>
          </div>
        </div>
      </section>

      {launch && (
        <div className={styles.launchStrip}>
          <div className={styles.container}>
            <strong>New Year special</strong>
            <span>Every package at its lowest price until {pricing.launchEndsLabel}.</span>
          </div>
        </div>
      )}

      <QuickLinks />

      {/* PACKAGES */}
      <Reveal id="packages" className={styles.sectionFirst}>
        <div className={styles.container}>
          <h2 className={styles.h2}>Pick your package. No hidden costs.</h2>
          <p className={styles.lead}>Every package is checked line by line by a real person, comes in Word and PDF, and includes one free round of changes.</p>
          <div className={styles.packageGrid}>
            {main.map((pkg) => (
              <div key={pkg.id} className={`${styles.packageCard} ${pkg.popular ? styles.packagePopular : ""}`}>
                {pkg.popular && <span className={styles.popularTag}>Most popular</span>}
                <div>
                  <h3 className={styles.packageName}>{pkg.name}</h3>
                  <p className={styles.packageTagline}>{pkg.tagline}</p>
                </div>
                <Price pkg={pkg} onDark={pkg.popular} />
                <p className={styles.turnaround}>
                  <Clock size={15} aria-hidden="true" /> Ready in less than {pkg.turnaround}
                </p>
                <ul className={styles.featureList}>
                  {pkg.features.map((f) => (
                    <li key={f}>
                      <Check size={17} aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild shape="pill" size="lg" variant={pkg.popular ? "primary" : "outline"} className={pkg.popular ? styles.ctaAccent : undefined}>
                  <Link to={`/order?package=${pkg.id}`}>Choose {pkg.name}</Link>
                </Button>
              </div>
            ))}
          </div>
          <div className={styles.specialistGrid}>
            {specialist.map((pkg) => (
              <div key={pkg.id} className={styles.specialistCard}>
                <div className={styles.specialistTop}>
                  <div>
                    <h3 className={styles.packageName}>{pkg.name}</h3>
                    <p className={styles.packageTagline}>{pkg.tagline}</p>
                  </div>
                  <Price pkg={pkg} />
                </div>
                <p className={styles.turnaround}>
                  <Clock size={15} aria-hidden="true" /> Ready in less than {pkg.turnaround}
                </p>
                <ul className={styles.featureList}>
                  {pkg.features.map((f) => (
                    <li key={f}>
                      <Check size={17} aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild shape="pill" size="lg" variant="outline">
                  <Link to={`/order?package=${pkg.id}`}>Choose {pkg.name}</Link>
                </Button>
              </div>
            ))}
          </div>
          <div className={styles.addonRow}>
            <span className={styles.addonLabel}>Add to any order:</span>
            {pricing.addons.map((a) => (
              <span key={a.id} className={styles.addonChip}>
                {a.name} <strong>{pricing.formatRand(a.price)}</strong>
              </span>
            ))}
          </div>
          {launch && (
            <p className={styles.smallNote}>Crossed-out prices are our regular prices. New Year prices apply to orders placed by {pricing.launchEndsLabel}.</p>
          )}
          <div className={styles.helpBar}>
            <div>
              <p className={styles.helpBarTitle}>Not sure which package you need?</p>
              <p className={styles.helpBarText}>WhatsApp us the job you're applying for and we'll recommend one. No obligation.</p>
            </div>
            <WhatsAppButton label="Get advice on WhatsApp" message="Hi Sebenza CV! Which package should I choose? I'm applying for: " />
          </div>
        </div>
      </Reveal>

      {/* HOW IT WORKS */}
      <Reveal id="how" className={styles.howSection}>
        <div className={styles.container}>
          <h2 className={styles.h2}>From order to job-ready in 4 steps</h2>
          <ol className={styles.steps}>
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className={styles.stepNum} aria-hidden="true">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <p className={styles.smallNote}>The 12 hours start once we have your deposit and your information.</p>
        </div>
      </Reveal>

      {/* WHO WE HELP */}
      <Reveal id="who-we-help" className={styles.section}>
        <div className={styles.container}>
          <h2 className={styles.h2}>Made for graduates, matriculants and government job applicants</h2>
          <p className={styles.lead}>
            Job hunting is hardest when you're starting out or facing government paperwork, so we built a service for each.
          </p>
          <div className={styles.audienceGrid}>
            {audiences.map((a) => {
              const pkg = pricing.getPackage(a.pkg);
              return (
                <article key={a.id} id={a.id} className={styles.audienceCard}>
                  <span className={styles.audienceIcon} aria-hidden="true">{a.icon}</span>
                  <h3>{a.title}</h3>
                  <p className={styles.audiencePain}>{a.pain}</p>
                  <ul className={styles.featureList}>
                    {a.help.map((h) => (
                      <li key={h}>
                        <Check size={17} aria-hidden="true" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <p className={styles.audienceNote}>{a.pkgNote}</p>
                  <div className={styles.audienceActions}>
                    <Button asChild shape="pill">
                      <Link to={`/order?package=${pkg.id}`}>
                        {pkg.name}, {pricing.formatRand(pricing.currentPrice(pkg))}
                      </Link>
                    </Button>
                    <WhatsAppButton size="md" variant="outline" label="Ask us" message={a.wa} />
                  </div>
                </article>
              );
            })}
          </div>
          <div className={styles.rejectBox}>
            <p className={styles.rejectTitle}>Why Z83 applications get thrown out</p>
            <ul>
              {["Old version of the form", "No signature", "Blank sections", "Wrong post reference number", "Late submission"].map((r) => (
                <li key={r}>
                  <X size={16} aria-hidden="true" /> {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Reveal>

      {/* WHY SEBENZA CV */}
      <Reveal id="why" className={styles.section}>
        <div className={styles.container}>
          <h2 className={styles.h2}>Every job ad is flooded with applications. We help yours get read.</h2>
          <div className={styles.bento}>
            <article className={`${styles.bentoCard} ${styles.bentoWide}`}>
              <h3>Get past the screening software</h3>
              <p>
                Many employers use applicant tracking systems (ATS) to sort CVs. Colourful, multi-column templates are often misread, so your
                experience goes missing before anyone sees it.
              </p>
              <ul className={styles.whyCompare}>
                <li>
                  <X size={18} aria-hidden="true" className={styles.whyBad} />
                  <span>Columns, tables, icons and photos</span>
                </li>
                <li>
                  <Check size={18} aria-hidden="true" className={styles.whyGood} />
                  <span>Clean single column, standard headings, keywords from the job ad</span>
                </li>
              </ul>
            </article>
            <article className={`${styles.bentoCard} ${styles.bentoWide} ${styles.bentoPrice}`}>
              <h3>Professional help you can afford</h3>
              <p>
                Many professional CV writers in South Africa charge R500 or more for an entry-level CV. Ours are human-checked and delivered
                quickly.
              </p>
              <div className={styles.diffCompare}>
                <span className={styles.diffOurs}>From {fromPrice}</span>
                <span className={styles.diffTheirs}>vs R500+ elsewhere</span>
              </div>
            </article>
            <article className={styles.bentoCard}>
              <MapPin size={26} aria-hidden="true" />
              <h3>Made for South Africa</h3>
              <p>We include what local employers look for: your NQF level, your driver's licence code and the format public service posts expect.</p>
            </article>
            <article className={styles.bentoCard}>
              <ClipboardCheck size={26} aria-hidden="true" />
              <h3>Z83 typed, not handwritten</h3>
              <p>We complete the current DPSA Z83 neatly and in full, ready for you to check and sign.</p>
            </article>
            <article className={styles.bentoCard}>
              <School size={26} aria-hidden="true" />
              <h3>Skills first, for first-timers</h3>
              <p>No experience yet? We lead with your skills, projects, volunteering and leadership instead.</p>
            </article>
          </div>
        </div>
      </Reveal>

      {/* QUALITY CHECK */}
      <Reveal id="quality" className={styles.qualitySection}>
        <div className={styles.container}>
          <div className={styles.splitGrid}>
            <div>
              <h2 className={styles.h2}>AI does the first draft. A person makes it right.</h2>
              <p className={styles.lead}>
                No CV leaves Sebenza CV without a human editor checking it. That's how we keep it accurate, honest and in your voice.
              </p>
              <div className={styles.promiseBox}>
                <ShieldCheck size={26} aria-hidden="true" />
                <p>
                  <strong>Our honesty rule:</strong> we never invent jobs, qualifications or skills. Every line on your CV is something
                  you told us and can talk about confidently in an interview.
                </p>
              </div>
            </div>
            <ol className={styles.qualitySteps}>
              {qualitySteps.map((s, i) => (
                <li key={s.title} className={`${styles.qualityStep} ${i === 2 ? styles.qualityKey : ""}`}>
                  <span className={styles.qualityIcon} aria-hidden="true">{s.icon}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Reveal>

      {/* RESULTS: TRANSFORMATIONS + REVIEWS */}
      <Reveal id="results" className={styles.section}>
        <div className={styles.container}>
          <h2 className={styles.h2}>{hasResults ? "CV transformations and client reviews" : "The same facts, in words that get you noticed"}</h2>
          <p className={styles.lead}>
            {hasResults
              ? "Every review comes from a client with a completed order, and every transformation is shared with the client's permission and their personal details removed."
              : "You tell us what you did. We write it the way employers want to read it."}
          </p>

          {showcase.length > 0 && <h3 className={styles.h3}>Before and after</h3>}
          {contentLoading && !content ? (
            <div className={styles.showcaseGrid}>
              <Skeleton className={styles.showcaseSkeleton} />
              <Skeleton className={styles.showcaseSkeleton} />
            </div>
          ) : showcase.length > 0 ? (
            <div className={styles.showcaseGrid}>
              {showcase.map((s) => (
                <article key={s.id} className={styles.showcaseCard}>
                  <p className={styles.showcaseTitle}>{s.title}</p>
                  {s.package && <p className={styles.showcasePkg}>{pricing.getPackage(s.package).name}</p>}
                  <div className={styles.showcaseCols}>
                    <div className={styles.showcaseBefore}>
                      <span className={styles.baLabelBefore}>Before</span>
                      <p>{s.beforeText}</p>
                    </div>
                    <div className={styles.showcaseAfter}>
                      <span className={styles.baLabelAfter}>After</span>
                      <p>{s.afterText}</p>
                    </div>
                  </div>
                  <p className={styles.showcaseNote}>Shared with the client's permission. Personal details removed.</p>
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.exampleGrid}>
              {[
                ["I helped at my aunt's spaza shop", "Handled cash sales and weekly stock counts in a family retail business"],
                ["I was class rep", "Elected class representative; raised concerns from 40 learners with school management"],
                ["Did admin at church", "Managed the attendance register and weekly announcements for a 200-member congregation"],
              ].map(([from, to]) => (
                <div key={from} className={styles.transformRow}>
                  <span className={styles.transformFrom}>"{from}"</span>
                  <ArrowRight size={20} aria-hidden="true" className={styles.transformArrow} />
                  <span className={styles.transformTo}>{to}</span>
                </div>
              ))}
              <p className={styles.smallNote}>
                Illustrative examples of how we rewrite experience. Our clients' real before-and-afters will appear here as they give
                permission.
              </p>
            </div>
          )}

          <div className={styles.reviewsHead}>
            {reviews.length > 0 && <h3 className={styles.h3}>What clients say</h3>}
            {content?.ratingAverage != null && (
              <span className={styles.ratingSummary}>
                <Stars value={content.ratingAverage} size={18} /> {content.ratingAverage.toFixed(1)} from {content.ratingCount}{" "}
                {content.ratingCount === 1 ? "review" : "reviews"}
              </span>
            )}
          </div>
          {contentLoading && !content ? (
            <div className={styles.reviewGrid}>
              <Skeleton className={styles.reviewSkeleton} />
              <Skeleton className={styles.reviewSkeleton} />
              <Skeleton className={styles.reviewSkeleton} />
            </div>
          ) : reviews.length > 0 ? (
            <div className={styles.reviewGrid}>
              {reviews.slice(0, 9).map((r) => (
                <figure key={r.id} className={styles.reviewCard}>
                  <Stars value={r.rating} />
                  <blockquote className={styles.reviewBody}>"{r.body}"</blockquote>
                  <figcaption className={styles.reviewMeta}>
                    <strong>{r.displayName}</strong>
                    {r.location ? `, ${r.location}` : ""}
                    {r.package && <span> · {pricing.getPackage(r.package).name}</span>}
                    {r.verified && (
                      <span className={styles.verified}>
                        <Check size={13} aria-hidden="true" /> Verified order
                      </span>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className={styles.emptyReviews}>
              <Star size={28} aria-hidden="true" />
              <div>
                <p className={styles.emptyTitle}>We're new, and our first reviews are on their way.</p>
                <p>
                  Reviews appear here once clients' orders are completed. We'll never post made-up testimonials. Want to be one of our first
                  clients? New Year prices end {pricing.launchEndsLabel}.
                </p>
              </div>
            </div>
          )}
        </div>
      </Reveal>

      {/* FOLLOW US */}
      <Reveal id="follow" className={styles.sectionTight}>
        <div className={styles.container}>
          <h2 className={styles.h2}>CV tips, prices and offers on your feed</h2>
          <p className={styles.lead}>
            Follow Sebenza CV on Instagram, Facebook and TikTok for job-hunting tips, Z83 help and launch specials. Tap a post to see it full size.
          </p>
          <SocialFeed />
        </div>
      </Reveal>

      {/* REFER & RETURN */}
      <Reveal id="refer" className={styles.sectionTight}>
        <div className={styles.container}>
          <div className={styles.referGrid}>
            <div className={styles.referCard}>
              <Repeat size={26} aria-hidden="true" />
              <h3>Refer a friend: they save R25, you earn R25</h3>
              <p>
                Your order number is your referral code. When a friend uses it on their first order they get R25 off. Once they've paid their
                deposit, you get R25 off your next order. There's no limit.
              </p>
            </div>
            <div className={styles.referCard}>
              <FileCheck2 size={26} aria-hidden="true" />
              <h3>Come back any time</h3>
              <p>
                New job, new course, new skill? Past clients can update their CV for R80, or order a tailored cover letter for another job ad
                for R80.
              </p>
              <WhatsAppButton size="md" variant="outline" label="Update my CV" message="Hi Sebenza CV! I'm a past client and want to update my CV. My old order number is: " />
            </div>
          </div>
        </div>
      </Reveal>

      {/* POPIA */}
      <Reveal id="privacy" className={styles.popiaSection}>
        <div className={styles.container}>
          <div className={styles.splitGrid}>
            <div>
              <p className={styles.eyebrowOnDark}>
                <Lock size={15} aria-hidden="true" /> Your privacy
              </p>
              <h2 className={styles.h2OnDark}>Your personal information is protected under POPIA</h2>
              <p className={styles.leadOnDark}>
                A CV holds a lot about you. We follow the Protection of Personal Information Act (POPIA) and keep things simple and clear.
              </p>
              <Button asChild variant="outline" shape="pill" className={styles.onDarkBtn}>
                <Link to="/privacy">Read our privacy notice</Link>
              </Button>
            </div>
            <ul className={styles.popiaList}>
              {[
                ["We only collect what we need", "Your contact details and the career information needed for your CV and application."],
                ["We only use it for your order", "Never sold and never shared for marketing. Only the people working on your CV see it."],
                ["Your files are deleted after 30 days", "CV files and documents you send are deleted 30 days after delivery."],
                ["You stay in control", "Ask us at any time to see, correct or delete your information, free of charge."],
                ["You can complain", "If you're unhappy with how we handle your information, you can contact the Information Regulator."],
              ].map(([t, d]) => (
                <li key={t}>
                  <Check size={18} aria-hidden="true" />
                  <div>
                    <strong>{t}</strong>
                    <span>{d}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Reveal>

      {/* FAQ */}
      <Reveal id="faq" className={styles.section}>
        <div className={styles.containerNarrow}>
          <h2 className={styles.h2}>Questions people ask</h2>
          <Accordion type="single" collapsible className={styles.faq}>
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`q${i}`}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className={styles.faqCta}>
            <p>Still have a question?</p>
            <WhatsAppButton size="md" label="Ask us on WhatsApp" message="Hi Sebenza CV! I have a question: " />
          </div>
        </div>
      </Reveal>

      {/* FINAL CTA */}
      <section className={styles.finalWrap}>
        <div className={styles.container}>
          <div className={styles.finalCta}>
            <h2>Your next job starts with a CV that gets read.</h2>
            <p>Order online in 3 minutes, or chat to us first on WhatsApp. {launch ? `New Year prices end ${pricing.launchEndsLabel}.` : ""}</p>
            <div className={styles.finalActions}>
              <Button asChild size="lg" shape="pill" className={styles.ctaAccent}>
                <Link to="/order">
                  Start my order <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </Button>
              <WhatsAppButton variant="onDark" label="Chat on WhatsApp" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
