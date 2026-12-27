import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  Gift,
} from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Checkbox } from "../components/Checkbox";
import { Switch } from "../components/Switch";
import { Spinner } from "../components/Spinner";
import { Calendar } from "../components/Calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../components/Popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { WhatsAppButton } from "../components/WhatsAppButton";
import {
  Form,
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "../components/Form";
import { PaymentDetails } from "../components/PaymentDetails";
import { pricing, PackageId, AddonSelection } from "../helpers/pricing";
import { phone } from "../helpers/phone";
import { postCreateOrder, OutputType as CreatedOrder } from "../endpoints/orders/create_POST.schema";
import { postQuote } from "../endpoints/orders/quote_POST.schema";
import styles from "./order.module.css";

const detailsSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .max(20, "That number looks too long")
    .refine((v) => !!phone.normalize(v), "Please enter a valid cellphone number, e.g. 082 123 4567"),
  email: z.union([z.literal(""), z.string().trim().email("Please enter a valid email")]),
  targetJob: z.string().trim().min(2, "Tell us what job you're applying for").max(200),
  experienceSummary: z.string().max(4000, "Please keep this under 4000 characters"),
  jobAd: z.string().max(6000, "Please keep this under 6000 characters"),
  closingDate: z.string(),
  postReference: z.string().max(120),
  squadNames: z.string().max(300),
  heardFrom: z.string().max(40),
  referralCode: z.string().max(20),
  popiaConsent: z.boolean().refine((v) => v, "Please agree so we can use your details for your order"),
});

const STEPS = ["Package", "Extras", "Your details", "Review"] as const;

function isPackageId(v: string | null): v is PackageId {
  return !!v && pricing.packages.some((p) => p.id === v);
}

function toIsoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
}

export default function OrderPage() {
  const [params] = useSearchParams();
  const initialPkg = params.get("package");
  const [packageId, setPackageId] = useState<PackageId>(isPackageId(initialPkg) ? initialPkg : "application_pack");
  const [step, setStep] = useState(isPackageId(initialPkg) ? 1 : 0);
  const [addons, setAddons] = useState<AddonSelection>({});
  const [created, setCreated] = useState<CreatedOrder | null>(null);
  const [website, setWebsite] = useState("");

  const form = useForm({
    schema: detailsSchema,
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      targetJob: "",
      experienceSummary: "",
      jobAd: "",
      closingDate: "",
      postReference: "",
      squadNames: "",
      heardFrom: "",
      referralCode: params.get("ref") ?? "",
      popiaConsent: false,
    },
  });

  const effectiveAddons: AddonSelection = useMemo(
    () => ({ ...addons, extra_z83: packageId === "government" ? (addons.extra_z83 ?? 0) : 0 }),
    [addons, packageId],
  );
  const totals = pricing.computeTotals(packageId, effectiveAddons);
  const pkg = pricing.getPackage(packageId);

  const quoteQuery = useQuery({
    queryKey: ["quote", packageId, effectiveAddons, form.values.phone, form.values.referralCode],
    queryFn: () =>
      postQuote({
        packageId,
        addons: effectiveAddons,
        phone: form.values.phone,
        referralCode: form.values.referralCode || undefined,
      }),
    enabled: step === 3,
    staleTime: 0,
  });
  const shown = step === 3 && quoteQuery.data ? quoteQuery.data : totals;

  const mutation = useMutation({
    mutationFn: postCreateOrder,
    onSuccess: (data) => {
      setCreated(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  });

  const go = (n: number) => {
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = () => {
    const v = form.values;
    mutation.mutate({
      packageId,
      addons: effectiveAddons,
      fullName: v.fullName,
      phone: v.phone,
      email: v.email,
      targetJob: v.targetJob,
      experienceSummary: v.experienceSummary,
      jobAd: v.jobAd,
      closingDate: v.closingDate,
      postReference: packageId === "government" ? v.postReference : "",
      squadNames: packageId === "first_job" ? v.squadNames : "",
      heardFrom: v.heardFrom || undefined,
      referralCode: v.referralCode || undefined,
      popiaConsent: true,
      website,
    });
  };

  if (created) {
    const msg = `Hi Sebenza CV! My order number is ${created.reference} (${pkg.name}). Here is my info and proof of payment:`;
    return (
      <div className={styles.page}>
        <Helmet>
          <title>Order placed – Sebenza CV</title>
        </Helmet>
        <div className={styles.successWrap}>
          <div className={styles.successHead}>
            <CheckCircle2 size={48} aria-hidden="true" className={styles.successIcon} />
            <h1>Order placed. Thank you, {form.values.fullName.split(" ")[0]}!</h1>
            <p>Your order number is</p>
            <p className={styles.reference}>{created.reference}</p>
            <p className={styles.muted}>Save it: you'll use it to pay and to track your order.</p>
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Next: pay your 50% deposit</h2>
            <PaymentDetails
              settings={created.settings}
              reference={created.reference}
              amountDue={created.deposit}
              amountLabel="Deposit to pay now"
              whatsappMessage={msg}
            />
            {created.messages.length > 0 && (
              <ul className={styles.noteList}>
                {created.messages.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
            <p className={styles.muted}>
              The balance of {pricing.formatRand(created.balance)} is due when you approve your draft. Total{" "}
              {pricing.formatRand(created.total)}.
            </p>
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Then send us your info</h2>
            <p className={styles.muted}>
              The quickest way: fill in our short form and upload your documents. It takes about 10 minutes.
            </p>
            <Button asChild shape="pill" className={styles.placeButton}>
              <Link to={`/intake?ref=${encodeURIComponent(created.reference)}`}>Fill in my details</Link>
            </Button>
            <p className={styles.muted}>Or send these on WhatsApp:</p>
            <ul className={styles.checklist}>
              <li><Check size={16} aria-hidden="true" /> Your current CV, if you have one</li>
              <li><Check size={16} aria-hidden="true" /> The job ad or a screenshot of it</li>
              <li><Check size={16} aria-hidden="true" /> Qualifications and dates, jobs and volunteering</li>
              <li><Check size={16} aria-hidden="true" /> Two references (name, role, phone)</li>
              {packageId === "government" && (
                <li><Check size={16} aria-hidden="true" /> Your ID number and the post's reference number (for the Z83)</li>
              )}
            </ul>
            <p className={styles.muted}>Voice notes are perfectly fine.</p>
          </div>

          <div className={`${styles.card} ${styles.referCard}`}>
            <h2 className={styles.cardTitle}>
              <Gift size={20} aria-hidden="true" /> Share and earn R25
            </h2>
            <p className={styles.muted}>
              Your order number <strong>{created.reference}</strong> is also your referral code. Friends get R25 off their first order,
              and you earn R25 off your next one once they've paid their deposit.
            </p>
            <Button asChild variant="outline" shape="pill">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `I'm getting my CV done by Sebenza CV. Use my code ${created.reference} for R25 off your first order: https://sebenzacv.floot.app/order?ref=${created.reference}`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Share on WhatsApp
              </a>
            </Button>
          </div>

          <div className={styles.successActions}>
            <Button asChild variant="outline" shape="pill">
              <Link to={`/track?ref=${encodeURIComponent(created.reference)}`}>Track my order</Link>
            </Button>
            <Button asChild variant="ghost" shape="pill">
              <Link to="/">Back to home</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const SummaryCard = (
    <aside className={styles.summary} aria-label="Order summary">
      <p className={styles.summaryLabel}>Your order</p>
      <ul className={styles.summaryLines}>
        {shown.lines.map((l) => (
          <li key={l.label}>
            <span>{l.label}</span>
            <span>{l.amount < 0 ? `−${pricing.formatRand(-l.amount)}` : pricing.formatRand(l.amount)}</span>
          </li>
        ))}
      </ul>
      <div className={styles.summaryTotal}>
        <span>Total</span>
        <strong>{pricing.formatRand(shown.total)}</strong>
      </div>
      <div className={styles.summarySplit}>
        <span>Pay now to start (50%)</span>
        <strong className={styles.depositAmt}>{pricing.formatRand(shown.deposit)}</strong>
      </div>
      <div className={styles.summarySplit}>
        <span>When you approve your draft</span>
        <strong>{pricing.formatRand(shown.balance)}</strong>
      </div>
      <p className={styles.summaryNote}>
        <Clock size={14} aria-hidden="true" /> Ready in less than {pkg.turnaround}
      </p>
      <div className={styles.summaryHelp}>
        <p>Questions before you order?</p>
        <WhatsAppButton size="sm" variant="onDark" label="WhatsApp us" message={`Hi Sebenza CV! I have a question about the ${pkg.name}.`} />
      </div>
    </aside>
  );

  return (
    <div className={styles.page}>
      <Helmet>
        <title>Order – Sebenza CV</title>
      </Helmet>
      <div className={styles.container}>
        <h1 className={styles.title}>Place your order</h1>
        <ol className={styles.stepper} aria-label="Order steps">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={`${styles.stepItem} ${i === step ? styles.stepCurrent : ""} ${i < step ? styles.stepDone : ""}`}
              aria-current={i === step ? "step" : undefined}
            >
              <span className={styles.stepNum}>{i < step ? <Check size={14} /> : i + 1}</span>
              <span className={styles.stepName}>{s}</span>
            </li>
          ))}
        </ol>

        <div className={styles.layout}>
          <div className={styles.main}>
            {step === 0 && (
              <section>
                <h2 className={styles.stepTitle}>Which package do you need?</h2>
                <div className={styles.packageList} role="radiogroup" aria-label="Package">
                  {pricing.packages.map((p) => {
                    const selected = p.id === packageId;
                    const price = pricing.currentPrice(p);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setPackageId(p.id)}
                        className={`${styles.packageOption} ${selected ? styles.packageSelected : ""}`}
                      >
                        <span className={styles.radioDot} aria-hidden="true">
                          {selected && <Check size={14} />}
                        </span>
                        <span className={styles.packageText}>
                          <span className={styles.packageName}>
                            {p.name}
                            {p.popular && <span className={styles.tag}>Most popular</span>}
                            {p.specialist && <span className={styles.tagSoft}>Specialist</span>}
                          </span>
                          <span className={styles.packageTagline}>{p.tagline}</span>
                          <span className={styles.packageMeta}>Ready in less than {p.turnaround}</span>
                        </span>
                        <span className={styles.packagePrice}>
                          {pricing.formatRand(price)}
                          {price < p.regularPrice && (
                            <span className={styles.was}>{pricing.formatRand(p.regularPrice)}</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className={styles.includes}>
                  <p className={styles.includesTitle}>{pkg.name} includes</p>
                  <ul>
                    {pkg.features.map((f) => (
                      <li key={f}>
                        <Check size={16} aria-hidden="true" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {step === 1 && (
              <section>
                <h2 className={styles.stepTitle}>Any extras?</h2>
                <p className={styles.muted}>Optional. You can skip this step.</p>
                <div className={styles.extras}>
                  {pricing.addons
                    .filter((a) => a.id !== "extra_z83" || packageId === "government")
                    .map((a) => {
                      const qty = effectiveAddons[a.id] ?? 0;
                      return (
                        <div key={a.id} className={styles.extraRow}>
                          <div className={styles.extraText}>
                            <span className={styles.extraName}>{a.name}</span>
                            <span className={styles.extraDesc}>
                              {a.description} · {pricing.formatRand(a.price)}
                              {a.allowQuantity ? " each" : ""}
                            </span>
                          </div>
                          {a.allowQuantity ? (
                            <div className={styles.qty}>
                              <Button
                                variant="outline"
                                size="icon"
                                aria-label={`Fewer ${a.name}`}
                                disabled={qty <= 0}
                                onClick={() => setAddons((s) => ({ ...s, [a.id]: Math.max(0, qty - 1) }))}
                              >
                                <Minus size={16} />
                              </Button>
                              <span className={styles.qtyValue} aria-live="polite">{qty}</span>
                              <Button
                                variant="outline"
                                size="icon"
                                aria-label={`More ${a.name}`}
                                disabled={qty >= 10}
                                onClick={() => setAddons((s) => ({ ...s, [a.id]: Math.min(10, qty + 1) }))}
                              >
                                <Plus size={16} />
                              </Button>
                            </div>
                          ) : (
                            <Switch
                              aria-label={a.name}
                              checked={qty > 0}
                              onCheckedChange={(on) => setAddons((s) => ({ ...s, [a.id]: on ? 1 : 0 }))}
                            />
                          )}
                        </div>
                      );
                    })}
                </div>
              </section>
            )}

            {step === 2 && (
              <section>
                <h2 className={styles.stepTitle}>Tell us about you</h2>
                <p className={styles.muted}>
                  Just the basics for now. You'll send your CV, certificates and voice notes on WhatsApp after you order.
                </p>
                <Form {...form}>
                  <form
                    id="details-form"
                    className={styles.form}
                    onSubmit={form.handleSubmit(() => go(3))}
                    noValidate
                  >
                    <FormItem name="fullName">
                      <FormLabel>Full name</FormLabel>
                      <FormControl>
                        <Input
                          autoComplete="name"
                          value={form.values.fullName}
                          onChange={(e) => form.setValues((p) => ({ ...p, fullName: e.target.value }))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                    <div className={styles.twoCol}>
                      <FormItem name="phone">
                        <FormLabel>Cellphone (WhatsApp)</FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="082 123 4567"
                            value={form.values.phone}
                            onChange={(e) => form.setValues((p) => ({ ...p, phone: e.target.value }))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                      <FormItem name="email">
                        <FormLabel>Email (optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            autoComplete="email"
                            value={form.values.email}
                            onChange={(e) => form.setValues((p) => ({ ...p, email: e.target.value }))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    </div>
                    <FormItem name="targetJob">
                      <FormLabel>What job are you applying for?</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={packageId === "first_job" ? "e.g. Retail learnership, admin internship" : "e.g. Admin clerk, sales assistant"}
                          value={form.values.targetJob}
                          onChange={(e) => form.setValues((p) => ({ ...p, targetJob: e.target.value }))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>

                    {packageId === "government" && (
                      <FormItem name="postReference">
                        <FormLabel>Post reference number (optional)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="As shown on the advert"
                            value={form.values.postReference}
                            onChange={(e) => form.setValues((p) => ({ ...p, postReference: e.target.value }))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}

                    <FormItem name="closingDate">
                      <FormLabel>Closing date (optional)</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button variant="outline" className={styles.dateButton}>
                              <CalendarDays size={16} aria-hidden="true" />
                              {form.values.closingDate ? formatDate(form.values.closingDate) : "Pick the closing date"}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent align="start" removeBackgroundAndPadding>
                          <Calendar
                            mode="single"
                            selected={form.values.closingDate ? new Date(form.values.closingDate + "T12:00:00") : undefined}
                            onSelect={(d: Date | undefined) =>
                              form.setValues((p) => ({ ...p, closingDate: d ? toIsoDate(d) : "" }))
                            }
                            disabled={{ before: new Date() }}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormDescription>Closing soon? Tell us the date: your documents are ready in less than 12 hours from your deposit and information.</FormDescription>
                    </FormItem>

                    <FormItem name="jobAd">
                      <FormLabel>Job ad (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={4}
                          placeholder="Paste the job ad or a link to it. You can also send a screenshot on WhatsApp."
                          value={form.values.jobAd}
                          onChange={(e) => form.setValues((p) => ({ ...p, jobAd: e.target.value }))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>

                    <FormItem name="experienceSummary">
                      <FormLabel>
                        {packageId === "first_job"
                          ? "Tell us about your studies, volunteering and any part-time work (optional)"
                          : "Anything we should know about your experience? (optional)"}
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={4}
                          value={form.values.experienceSummary}
                          onChange={(e) => form.setValues((p) => ({ ...p, experienceSummary: e.target.value }))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>

                    {packageId === "first_job" && (
                      <FormItem name="squadNames">
                        <FormLabel>Squad deal: your 2 friends' names (optional)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Names of the friends ordering with you"
                            value={form.values.squadNames}
                            onChange={(e) => form.setValues((p) => ({ ...p, squadNames: e.target.value }))}
                          />
                        </FormControl>
                        <FormDescription>When all three orders are in, we'll adjust each price to R125.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}

                    <div className={styles.honeypot} aria-hidden="true">
                      <label>
                        Website
                        <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                      </label>
                    </div>

                    <div className={styles.twoCol}>
                      <FormItem name="heardFrom">
                        <FormLabel>How did you hear about us? (optional)</FormLabel>
                        <Select
                          value={form.values.heardFrom || "__none"}
                          onValueChange={(v) => form.setValues((p) => ({ ...p, heardFrom: v === "__none" ? "" : v }))}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose one" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="__none">Choose one</SelectItem>
                            {pricing.leadSources.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                      <FormItem name="referralCode">
                        <FormLabel>Friend's referral code (optional)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g. SCV-7K4P2"
                            autoCapitalize="characters"
                            value={form.values.referralCode}
                            onChange={(e) => form.setValues((p) => ({ ...p, referralCode: e.target.value }))}
                          />
                        </FormControl>
                        <FormDescription>A friend's order number gives you R25 off your first order.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    </div>

                    <FormItem name="popiaConsent" className={styles.consent}>
                      <div className={styles.consentRow}>
                        <FormControl>
                          <Checkbox
                            checked={form.values.popiaConsent}
                            onChange={(e) => form.setValues((p) => ({ ...p, popiaConsent: e.target.checked }))}
                          />
                        </FormControl>
                        <FormLabel className={styles.consentLabel}>
                          I agree that Sebenza CV may use my personal information only to complete this order, as explained in the{" "}
                          <a href="/privacy" target="_blank" rel="noopener noreferrer">
                            privacy notice
                          </a>
                          . My documents are deleted 30 days after delivery (POPIA).
                        </FormLabel>
                      </div>
                      <FormMessage />
                    </FormItem>
                  </form>
                </Form>
              </section>
            )}

            {step === 3 && (
              <section>
                <h2 className={styles.stepTitle}>Check and place your order</h2>
                <dl className={styles.review}>
                  <div><dt>Package</dt><dd>{pkg.name}</dd></div>
                  <div><dt>Name</dt><dd>{form.values.fullName}</dd></div>
                  <div><dt>Cellphone</dt><dd>{form.values.phone}</dd></div>
                  {form.values.email && <div><dt>Email</dt><dd>{form.values.email}</dd></div>}
                  <div><dt>Job</dt><dd>{form.values.targetJob}</dd></div>
                  {form.values.closingDate && (
                    <div><dt>Closing date</dt><dd>{formatDate(form.values.closingDate)}</dd></div>
                  )}
                  {packageId === "government" && form.values.postReference && (
                    <div><dt>Post reference</dt><dd>{form.values.postReference}</dd></div>
                  )}
                  {form.values.referralCode && (
                    <div><dt>Referral code</dt><dd>{form.values.referralCode.toUpperCase()}</dd></div>
                  )}
                </dl>
                {quoteQuery.isFetching && !quoteQuery.data && (
                  <p className={styles.muted}>
                    <Spinner size="sm" /> Checking your final price…
                  </p>
                )}
                {quoteQuery.data && quoteQuery.data.messages.length > 0 && (
                  <ul className={styles.noteList}>
                    {quoteQuery.data.messages.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
                <p className={styles.muted}>
                  By placing your order you agree to pay a 50% deposit before we start. One free round of changes is
                  included within 7 days of your draft.
                </p>
                {mutation.isError && (
                  <p className={styles.errorBox} role="alert">
                    {mutation.error instanceof Error ? mutation.error.message : "Something went wrong."}
                  </p>
                )}
              </section>
            )}

            <div className={styles.navRow}>
              {step > 0 ? (
                <Button variant="ghost" shape="pill" onClick={() => go(step - 1)} disabled={mutation.isPending}>
                  <ArrowLeft size={16} aria-hidden="true" /> Back
                </Button>
              ) : (
                <span />
              )}
              {step < 2 && (
                <Button size="lg" shape="pill" onClick={() => go(step + 1)}>
                  {step === 1 && !Object.values(effectiveAddons).some((q) => (q ?? 0) > 0) ? "Skip" : "Next"}{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Button>
              )}
              {step === 2 && (
                <Button size="lg" shape="pill" type="submit" form="details-form">
                  Review order <ArrowRight size={16} aria-hidden="true" />
                </Button>
              )}
              {step === 3 && (
                <Button size="lg" shape="pill" className={styles.placeButton} onClick={submit} disabled={mutation.isPending}>
                  {mutation.isPending ? <Spinner size="sm" /> : <Check size={18} aria-hidden="true" />}
                  Place order · {pricing.formatRand(shown.total)}
                </Button>
              )}
            </div>
          </div>

          {SummaryCard}
        </div>
      </div>
    </div>
  );
}
