import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, FileText, Lock, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Spinner } from "../components/Spinner";
import { FileDropzone } from "../components/FileDropzone";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { postIntakeGet, OutputType as IntakeData } from "../endpoints/intake/get_POST.schema";
import { postIntakeSubmit, IntakeAnswers, IntakeFile } from "../endpoints/intake/submit_POST.schema";
import { postIntakeUploadUrl, ALLOWED_TYPES } from "../endpoints/intake/upload_url_POST.schema";
import { pricing } from "../helpers/pricing";
import styles from "./intake.module.css";

type Edu = IntakeAnswers["education"][number];
type Work = IntakeAnswers["work"][number];
type Ref = IntakeAnswers["references"][number];

const emptyEdu: Edu = { institution: "", qualification: "", year: "", status: "" };
const emptyWork: Work = { title: "", employer: "", place: "", start: "", end: "", details: "" };
const emptyRef: Ref = { name: "", role: "", organisation: "", phone: "" };

const blank: IntakeAnswers = {
  location: "",
  languages: "",
  driversLicence: "",
  idNumber: "",
  targetRoles: "",
  govDepartment: "",
  govPostName: "",
  education: [{ ...emptyEdu }],
  work: [{ ...emptyWork }],
  extras: "",
  skills: "",
  references: [{ ...emptyRef }, { ...emptyRef }],
  linkedin: "",
  goals: "",
  notes: "",
};

const EXT_TYPES: Record<string, (typeof ALLOWED_TYPES)[number]> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  heic: "image/heic",
  webp: "image/webp",
};

function typeOf(file: File) {
  if ((ALLOWED_TYPES as readonly string[]).includes(file.type)) return file.type as (typeof ALLOWED_TYPES)[number];
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TYPES[ext];
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint && <span className={styles.hint}>{hint}</span>}
    </label>
  );
}

export default function IntakePage() {
  const [params] = useSearchParams();
  const [reference, setReference] = useState(params.get("ref") ?? "");
  const [cell, setCell] = useState("");
  const [data, setData] = useState<IntakeData | null>(null);
  const [a, setA] = useState<IntakeAnswers>(blank);
  const [files, setFiles] = useState<IntakeFile[]>([]);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const load = useMutation({
    mutationFn: postIntakeGet,
    onSuccess: (d) => {
      setData(d);
      if (d.intake) {
        setA({
          ...blank,
          ...d.intake.answers,
          education: d.intake.answers.education.length ? d.intake.answers.education : [{ ...emptyEdu }],
          work: d.intake.answers.work.length ? d.intake.answers.work : [{ ...emptyWork }],
          references: d.intake.answers.references.length ? d.intake.answers.references : [{ ...emptyRef }],
        });
        setFiles(d.intake.files);
      }
    },
  });
  const submit = useMutation({
    mutationFn: postIntakeSubmit,
    onSuccess: () => {
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  });

  const set = <K extends keyof IntakeAnswers>(k: K, v: IntakeAnswers[K]) => setA((p) => ({ ...p, [k]: v }));
  const setRow = <K extends "education" | "work" | "references">(k: K, i: number, patch: Partial<IntakeAnswers[K][number]>) =>
    setA((p) => ({ ...p, [k]: (p[k] as IntakeAnswers[K][number][]).map((row, j) => (j === i ? { ...row, ...patch } : row)) }));
  const addRow = <K extends "education" | "work" | "references">(k: K, row: IntakeAnswers[K][number]) =>
    setA((p) => ({ ...p, [k]: [...(p[k] as IntakeAnswers[K][number][]), row] }));
  const removeRow = (k: "education" | "work" | "references", i: number) =>
    setA((p) => ({ ...p, [k]: (p[k] as unknown[]).filter((_, j) => j !== i) }));

  const onFiles = async (picked: File[]) => {
    setUploadError(null);
    for (const file of picked) {
      if (files.length + uploading >= 8) {
        setUploadError("You can upload up to 8 files. Send any others on WhatsApp.");
        break;
      }
      const contentType = typeOf(file);
      if (!contentType) {
        setUploadError(`"${file.name}" isn't a PDF, Word document or photo.`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const up = await postIntakeUploadUrl({ reference: data!.order.reference, phone: cell, filename: file.name, contentType, sizeBytes: file.size });
        const put = await fetch(up.presignedUrl, { method: "PUT", headers: up.headers, body: file });
        if (!put.ok) throw new Error("Upload failed");
        setFiles((f) => [...f, { key: up.key, name: file.name, sizeBytes: file.size, contentType }]);
      } catch (e) {
        setUploadError(e instanceof Error && e.message !== "Upload failed" ? e.message : `"${file.name}" didn't upload. Please try again.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const isGov = data?.order.package === "government";
  const isFirst = data?.order.package === "first_job";
  const isPremium = data?.order.package === "premium";

  if (done && data) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.doneCard}>
            <CheckCircle2 size={48} aria-hidden="true" className={styles.doneIcon} />
            <h1>Thank you, {data.order.fullName.split(" ")[0]}!</h1>
            <p>
              We've got your details. A person will check them and start your documents. If anything is missing, we'll ask you on WhatsApp.
            </p>
            <div className={styles.actions}>
              <Button asChild shape="pill" variant="outline">
                <Link to={`/track?ref=${encodeURIComponent(data.order.reference)}`}>Track my order</Link>
              </Button>
              <WhatsAppButton size="md" label="Send voice notes on WhatsApp" message={`Hi Sebenza CV! Order ${data.order.reference}: I've filled in my details. Here's some extra info:`} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Helmet>
        <title>Your details – Sebenza CV</title>
      </Helmet>
      <div className={styles.container}>
        <h1 className={styles.title}>Tell us about you</h1>
        <p className={styles.lead}>
          This takes about 10 minutes and helps us write a CV that's accurate and strong. Skip anything you don't have. Voice notes on
          WhatsApp are fine too.
        </p>

        {!data && (
          <form
            className={styles.card}
            onSubmit={(e) => {
              e.preventDefault();
              load.mutate({ reference, phone: cell });
            }}
          >
            <h2 className={styles.cardTitle}>Find your order</h2>
            <div className={styles.row}>
              <Field label="Order number">
                <Input value={reference} placeholder="SCV-7K4P2" autoCapitalize="characters" onChange={(e) => setReference(e.target.value)} />
              </Field>
              <Field label="Cellphone number you ordered with">
                <Input value={cell} type="tel" inputMode="tel" placeholder="082 123 4567" onChange={(e) => setCell(e.target.value)} />
              </Field>
            </div>
            {load.isError && (
              <p className={styles.error} role="alert">
                {load.error instanceof Error ? load.error.message : "Something went wrong."}
              </p>
            )}
            <Button type="submit" shape="pill" size="lg" disabled={load.isPending || !reference || cell.length < 9} className={styles.submit}>
              {load.isPending && <Spinner size="sm" />} Continue
            </Button>
          </form>
        )}

        {data && (
          <form
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault();
              submit.mutate({
                reference: data.order.reference,
                phone: cell,
                answers: {
                  ...a,
                  education: a.education.filter((x) => x.institution || x.qualification),
                  work: a.work.filter((x) => x.title || x.employer),
                  references: a.references.filter((x) => x.name),
                },
                files,
              });
            }}
          >
            <div className={styles.orderBar}>
              <span>
                <strong>{data.order.reference}</strong> · {pricing.getPackage(data.order.package).name}
              </span>
              <span>For: {data.order.targetJob}</span>
            </div>
            {data.intake && <p className={styles.notice}>You've sent your details before. Update anything below and submit again.</p>}

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>1. About you</h2>
              <div className={styles.row}>
                <Field label="Town and province">
                  <Input value={a.location} placeholder="e.g. Soweto, Gauteng" onChange={(e) => set("location", e.target.value)} />
                </Field>
                <Field label="Languages you speak">
                  <Input value={a.languages} placeholder="e.g. English, isiZulu, Sesotho" onChange={(e) => set("languages", e.target.value)} />
                </Field>
              </div>
              <div className={styles.row}>
                <Field label="Driver's licence (if any)">
                  <Input value={a.driversLicence} placeholder="e.g. Code 8 (B)" onChange={(e) => set("driversLicence", e.target.value)} />
                </Field>
                {(isPremium || a.linkedin) && (
                  <Field label="LinkedIn profile link (if any)">
                    <Input value={a.linkedin} onChange={(e) => set("linkedin", e.target.value)} />
                  </Field>
                )}
              </div>
              {isGov && (
                <Field label="SA ID number (for your Z83 only)" hint="Only used to fill in your Z83. It won't appear on your CV.">
                  <Input value={a.idNumber} inputMode="numeric" maxLength={13} onChange={(e) => set("idNumber", e.target.value.replace(/\D/g, ""))} />
                </Field>
              )}
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>2. The job</h2>
              {isGov && (
                <div className={styles.row}>
                  <Field label="Department">
                    <Input value={a.govDepartment} placeholder="e.g. Department of Health, Gauteng" onChange={(e) => set("govDepartment", e.target.value)} />
                  </Field>
                  <Field label="Post name">
                    <Input value={a.govPostName} placeholder="As written on the advert" onChange={(e) => set("govPostName", e.target.value)} />
                  </Field>
                </div>
              )}
              <Field label="Other jobs you'd like to apply for (optional)">
                <Input value={a.targetRoles} placeholder="e.g. Admin clerk, receptionist" onChange={(e) => set("targetRoles", e.target.value)} />
              </Field>
              <p className={styles.hint}>Upload the job ad below, or paste it on WhatsApp.</p>
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>3. Education</h2>
              {a.education.map((e, i) => (
                <div key={i} className={styles.repeat}>
                  <div className={styles.row}>
                    <Field label="Qualification">
                      <Input value={e.qualification} placeholder={isFirst ? "e.g. National Senior Certificate (Matric)" : "e.g. Diploma in Office Management"} onChange={(ev) => setRow("education", i, { qualification: ev.target.value })} />
                    </Field>
                    <Field label="School / college / university">
                      <Input value={e.institution} onChange={(ev) => setRow("education", i, { institution: ev.target.value })} />
                    </Field>
                  </div>
                  <div className={styles.row}>
                    <Field label="Year">
                      <Input value={e.year} placeholder="e.g. 2025" onChange={(ev) => setRow("education", i, { year: ev.target.value })} />
                    </Field>
                    <Field label="Status or results">
                      <Input value={e.status} placeholder="e.g. Completed, Bachelor pass, In progress" onChange={(ev) => setRow("education", i, { status: ev.target.value })} />
                    </Field>
                  </div>
                  {a.education.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeRow("education", i)}>
                      <Trash2 size={15} aria-hidden="true" /> Remove
                    </Button>
                  )}
                </div>
              ))}
              {a.education.length < 8 && (
                <Button type="button" variant="outline" size="sm" shape="pill" onClick={() => addRow("education", { ...emptyEdu })}>
                  <Plus size={15} aria-hidden="true" /> Add another qualification
                </Button>
              )}
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>4. Work experience {isFirst && <span className={styles.optional}>(part-time and holiday jobs count)</span>}</h2>
              {a.work.map((w, i) => (
                <div key={i} className={styles.repeat}>
                  <div className={styles.row}>
                    <Field label="Job title">
                      <Input value={w.title} onChange={(ev) => setRow("work", i, { title: ev.target.value })} />
                    </Field>
                    <Field label="Employer">
                      <Input value={w.employer} onChange={(ev) => setRow("work", i, { employer: ev.target.value })} />
                    </Field>
                  </div>
                  <div className={styles.row3}>
                    <Field label="Town">
                      <Input value={w.place} onChange={(ev) => setRow("work", i, { place: ev.target.value })} />
                    </Field>
                    <Field label="From">
                      <Input value={w.start} placeholder="e.g. Mar 2023" onChange={(ev) => setRow("work", i, { start: ev.target.value })} />
                    </Field>
                    <Field label="To">
                      <Input value={w.end} placeholder="e.g. Now" onChange={(ev) => setRow("work", i, { end: ev.target.value })} />
                    </Field>
                  </div>
                  <Field label="What did you do, and what are you proud of?" hint="Numbers help: customers served, money handled, people trained, targets met.">
                    <Textarea rows={3} value={w.details} onChange={(ev) => setRow("work", i, { details: ev.target.value })} />
                  </Field>
                  {a.work.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeRow("work", i)}>
                      <Trash2 size={15} aria-hidden="true" /> Remove
                    </Button>
                  )}
                </div>
              ))}
              {a.work.length < 10 && (
                <Button type="button" variant="outline" size="sm" shape="pill" onClick={() => addRow("work", { ...emptyWork })}>
                  <Plus size={15} aria-hidden="true" /> Add another job
                </Button>
              )}
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>5. Everything else that counts</h2>
              <Field label="Volunteering, leadership, sport, church, projects" hint="e.g. class rep, soup kitchen volunteer, soccer captain, tutoring, helping at the family shop">
                <Textarea rows={3} value={a.extras} onChange={(e) => set("extras", e.target.value)} />
              </Field>
              <Field label="Skills" hint="Computer programs, machines, languages, customer service, cash handling…">
                <Textarea rows={2} value={a.skills} onChange={(e) => set("skills", e.target.value)} />
              </Field>
              <Field label="Where do you want your career to go? (optional)">
                <Textarea rows={2} value={a.goals} onChange={(e) => set("goals", e.target.value)} />
              </Field>
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>6. References</h2>
              <p className={styles.hint}>Ask your references first if they're happy to be contacted.</p>
              {a.references.map((r, i) => (
                <div key={i} className={styles.repeat}>
                  <div className={styles.row}>
                    <Field label="Name">
                      <Input value={r.name} onChange={(ev) => setRow("references", i, { name: ev.target.value })} />
                    </Field>
                    <Field label="Their role">
                      <Input value={r.role} placeholder="e.g. Store manager, teacher" onChange={(ev) => setRow("references", i, { role: ev.target.value })} />
                    </Field>
                  </div>
                  <div className={styles.row}>
                    <Field label="Organisation">
                      <Input value={r.organisation} onChange={(ev) => setRow("references", i, { organisation: ev.target.value })} />
                    </Field>
                    <Field label="Phone">
                      <Input value={r.phone} type="tel" onChange={(ev) => setRow("references", i, { phone: ev.target.value })} />
                    </Field>
                  </div>
                </div>
              ))}
              {a.references.length < 3 && (
                <Button type="button" variant="outline" size="sm" shape="pill" onClick={() => addRow("references", { ...emptyRef })}>
                  <Plus size={15} aria-hidden="true" /> Add a reference
                </Button>
              )}
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>7. Upload documents</h2>
              <p className={styles.hint}>
                Your old CV, certificates, matric results and the job ad. PDF, Word or photos, up to 10 MB each, 8 files in total.
              </p>
              <FileDropzone
                maxFiles={8}
                maxSize={10 * 1024 * 1024}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.heic,.webp"
                onFilesSelected={onFiles}
                disabled={uploading > 0 || files.length >= 8}
                icon={<Upload size={36} />}
                title="Tap to choose files or take a photo"
                subtitle="PDF, Word or photos"
              />
              {uploading > 0 && (
                <p className={styles.hint}>
                  <Spinner size="sm" /> Uploading…
                </p>
              )}
              {uploadError && (
                <p className={styles.error} role="alert">
                  {uploadError}
                </p>
              )}
              {files.length > 0 && (
                <ul className={styles.fileList}>
                  {files.map((f) => (
                    <li key={f.key}>
                      <FileText size={16} aria-hidden="true" />
                      <span className={styles.fileName}>{f.name}</span>
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${f.name}`} onClick={() => setFiles((all) => all.filter((x) => x.key !== f.key))}>
                        <Trash2 size={15} />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={styles.card}>
              <Field label="Anything else we should know? (optional)">
                <Textarea rows={2} value={a.notes} onChange={(e) => set("notes", e.target.value)} />
              </Field>
              <p className={styles.privacy}>
                <Lock size={15} aria-hidden="true" /> Your information is only used for your order and is protected under POPIA. Your files are
                deleted 30 days after we deliver your documents. <Link to="/privacy">Privacy notice</Link>
              </p>
              {submit.isError && (
                <p className={styles.error} role="alert">
                  {submit.error instanceof Error ? submit.error.message : "Something went wrong."}
                </p>
              )}
              <Button type="submit" shape="pill" size="lg" disabled={submit.isPending || uploading > 0} className={styles.submit}>
                {submit.isPending && <Spinner size="sm" />} Send my details
              </Button>
            </section>
          </form>
        )}
      </div>
    </div>
  );
}