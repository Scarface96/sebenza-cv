import { ReactNode } from "react";
import { AlertCircle, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Input } from "./Input";
import { Button } from "./Button";
import { ToggleGroup, ToggleGroupItem } from "./ToggleGroup";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { z83, type Z83Data, type YesNo } from "../helpers/z83";
import styles from "./Z83Form.module.css";

interface Props {
  value: Z83Data;
  onChange: (next: Z83Data) => void;
  /** "client" puts the questions only the applicant may answer first and explains them. */
  mode: "admin" | "client";
  disabled?: boolean;
  className?: string;
}

type Key = keyof Z83Data;

function Field({
  label,
  hint,
  children,
  wide,
  isMissing,
  only,
  mode,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  wide?: boolean;
  isMissing?: boolean;
  only?: boolean;
  mode: "admin" | "client";
}) {
  return (
    <label className={`${styles.field} ${wide ? styles.wide : ""} ${isMissing ? styles.missing : ""}`}>
      <span className={styles.label}>
        {label}
        {only && (
          <span className={styles.only} title="Only the applicant may answer this">
            <ShieldCheck size={12} aria-hidden="true" /> {mode === "client" ? "Your answer" : "Client answers"}
          </span>
        )}
      </span>
      {children}
      {hint && <span className={styles.hint}>{hint}</span>}
    </label>
  );
}

export function Z83Form({ value: d, onChange, mode, disabled, className }: Props) {
  const set = <K extends Key>(k: K, v: Z83Data[K]) => onChange({ ...d, [k]: v });
  const missing = new Set(z83.missing(d).map((m) => m.key));
  const clientOnly = new Set<string>(z83.clientOnly);
  const fieldProps = (k: string) => ({ isMissing: missing.has(k), only: clientOnly.has(k), mode });

  const text = (k: Key, label: string, opts: { hint?: string; placeholder?: string; wide?: boolean; inputMode?: "numeric" | "text" | "tel" | "email" } = {}) => (
    <Field {...fieldProps(k)} label={label} hint={opts.hint} wide={opts.wide}>
      <Input
        value={d[k] as string}
        placeholder={opts.placeholder}
        inputMode={opts.inputMode}
        disabled={disabled}
        onChange={(e) => set(k, e.target.value as never)}
      />
    </Field>
  );

  const choice = <K extends Key>(k: K, label: string, options: { v: string; l: string }[], hint?: string, wide = true) => (
    <Field {...fieldProps(k)} label={label} hint={hint} wide={wide}>
      <ToggleGroup
        type="single"
        size="sm"
        value={(d[k] as string) || ""}
        disabled={disabled}
        onValueChange={(v) => set(k, (v ?? "") as Z83Data[K])}
        aria-label={label}
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.v} value={o.v}>
            {o.l}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );

  const yesNo = (k: Key, label: string, opts: { na?: boolean; hint?: string } = {}) =>
    choice(
      k,
      label,
      [
        { v: "yes", l: "Yes" },
        { v: "no", l: "No" },
        ...(opts.na ? [{ v: "na", l: "N/A" }] : []),
      ],
      opts.hint,
    );

  const details = (yn: Key, k: Key, label: string) =>
    (d[yn] as YesNo) === "yes" ? text(k, label, { wide: true, placeholder: "Give the details" }) : null;

  const declarations = (
    <section className={styles.section}>
      <h3 className={styles.h}>
        <ShieldCheck size={18} aria-hidden="true" /> Declarations
      </h3>
      {mode === "client" && (
        <p className={styles.note}>
          Only you can answer these. Answer honestly: the department checks, and false answers disqualify you or lead to disciplinary
          action. A "yes" does not automatically rule you out.
        </p>
      )}
      <div className={styles.grid}>
        {yesNo("criminalOffence", "Have you been convicted or found guilty of a criminal offence (including an admission of guilt)?")}
        {details("criminalOffence", "criminalDetails", "Details of the offence")}
        {yesNo("pendingCriminal", "Do you have any pending criminal case against you?")}
        {details("pendingCriminal", "pendingCriminalDetails", "Details of the pending case")}
        {yesNo("dismissedMisconduct", "Have you ever been dismissed for misconduct from the Public Service?")}
        {details("dismissedMisconduct", "dismissedDetails", "Details of the dismissal")}
        {yesNo("pendingDisciplinary", "Do you have any pending disciplinary case against you?")}
        {details("pendingDisciplinary", "pendingDisciplinaryDetails", "Details of the disciplinary case")}
        {yesNo("resignedPendingDisciplinary", "Have you resigned from a recent job pending any disciplinary proceeding against you?")}
        {yesNo("dischargedIllHealth", "Have you been discharged or retired from the Public Service on grounds of ill-health, or on condition that you cannot be re-employed?")}
        {yesNo("businessWithState", "Are you conducting business with the State, or are you a director of a company that does?")}
        {details("businessWithState", "businessDetails", "Details of the business")}
        {yesNo("relinquishBusiness", "If employed in the Public Service, will you immediately give up such business interests?", { na: true })}
        {yesNo("reappointmentCondition", "If you worked in the Public Service before, is there any condition that prevents your re-appointment?", { na: true })}
        {details("reappointmentCondition", "reappointmentDetails", "Previous department and the condition")}
      </div>
    </section>
  );

  const equity = (
    <div className={styles.grid}>
      {choice("race", "Race", ["African", "White", "Coloured", "Indian", "Other"].map((v) => ({ v, l: v })), "For Employment Equity reporting only.")}
      {choice("gender", "Gender", [{ v: "Female", l: "Female" }, { v: "Male", l: "Male" }], undefined, false)}
      {yesNo("disability", "Do you have a disability?")}
    </div>
  );

  const rowList = <T,>(
    items: T[],
    max: number,
    blank: T,
    k: "languages" | "qualifications" | "work" | "references",
    render: (item: T, update: (patch: Partial<T>) => void) => ReactNode,
    addLabel: string,
  ) => (
    <div className={`${styles.rows} ${missing.has(k) ? styles.missingBlock : ""}`}>
      {items.map((item, i) => (
        <div key={i} className={styles.row}>
          {render(item, (patch) => {
            const next = [...items];
            next[i] = { ...item, ...patch };
            set(k, next as never);
          })}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Remove"
            disabled={disabled}
            className={styles.remove}
            onClick={() => set(k, items.filter((_, j) => j !== i) as never)}
          >
            <Trash2 size={15} />
          </Button>
        </div>
      ))}
      {items.length < max && (
        <Button variant="outline" size="sm" shape="pill" disabled={disabled} onClick={() => set(k, [...items, blank] as never)} className={styles.add}>
          <Plus size={15} aria-hidden="true" /> {addLabel}
        </Button>
      )}
    </div>
  );

  const gaps = z83.missing(d);
  const level = (v: string, onV: (v: "" | "good" | "fair" | "poor") => void, label: string) => (
    <Select value={v || "__empty"} onValueChange={(x) => onV(x === "__empty" ? "" : (x as "good" | "fair" | "poor"))} disabled={disabled}>
      <SelectTrigger aria-label={label} className={styles.levelTrigger}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__empty">{label}…</SelectItem>
        <SelectItem value="good">Good</SelectItem>
        <SelectItem value="fair">Fair</SelectItem>
        <SelectItem value="poor">Poor</SelectItem>
      </SelectContent>
    </Select>
  );

  return (
    <div className={`${styles.form} ${className ?? ""}`}>
      {gaps.length > 0 ? (
        <div className={styles.gaps} role="status">
          <AlertCircle size={18} aria-hidden="true" />
          <div>
            <strong>{gaps.length} {gaps.length === 1 ? "answer" : "answers"} still needed.</strong> Every Z83 question must be answered
            (write N/A where it doesn't apply) or the application can be disqualified.
            <ul>
              {gaps.slice(0, 8).map((g) => (
                <li key={g.key + g.label}>
                  {g.label}
                  {g.clientOnly && mode === "admin" ? " (client answers)" : ""}
                </li>
              ))}
              {gaps.length > 8 && <li>…and {gaps.length - 8} more</li>}
            </ul>
          </div>
        </div>
      ) : (
        <div className={styles.done} role="status">
          <ShieldCheck size={18} aria-hidden="true" /> Every question is answered.
        </div>
      )}

      {mode === "client" && declarations}
      {mode === "client" && (
        <section className={styles.section}>
          <h3 className={styles.h}>About you</h3>
          {equity}
        </section>
      )}

      <section className={styles.section}>
        <h3 className={styles.h}>A. The advertised post</h3>
        <div className={styles.grid}>
          {text("position", "Position (as advertised)", { wide: true })}
          {text("department", "Department", { wide: true })}
          {text("reference", "Reference number", { hint: "Exactly as in the advert, slashes and all." })}
          {text("availability", "When can you start / notice period", { placeholder: "e.g. Immediately, or 1 month notice" })}
        </div>
      </section>

      <section className={styles.section}>
        <h3 className={styles.h}>B. Personal information</h3>
        <div className={styles.grid}>
          {text("fullName", "Surname and full names", { wide: true, placeholder: "SURNAME, First Names" })}
          {text("dateOfBirth", "Date of birth", { placeholder: "DD/MM/YY" })}
          {text("idNumber", "ID number", { inputMode: "numeric" })}
          {text("passportNumber", "Passport number", { hint: "Only for non-South Africans." })}
          {yesNo("saCitizen", "South African citizen?")}
          {d.saCitizen === "no" && text("nationality", "Nationality")}
          {d.saCitizen === "no" && yesNo("workPermit", "Valid work permit?")}
          {text("yearsPrivate", "Years of experience: private sector", { inputMode: "numeric" })}
          {text("yearsPublic", "Years of experience: public sector", { inputMode: "numeric" })}
          {text("registrationDate", "Professional registration date", { placeholder: "N/A if not needed" })}
          {text("registrationNumber", "Registration number", { placeholder: "N/A if not needed" })}
        </div>
        {mode === "admin" && equity}
      </section>

      {mode === "admin" && declarations}

      <section className={styles.section}>
        <h3 className={styles.h}>C. Contact details</h3>
        <div className={styles.grid}>
          {text("preferredLanguage", "Preferred language for correspondence")}
          {choice("contactMethod", "Method for correspondence", ["Post", "E-mail", "Fax", "Telephone"].map((v) => ({ v, l: v })))}
          {text("contactDetails", "Contact details", { wide: true })}
        </div>
      </section>

      <section className={styles.section}>
        <h3 className={styles.h}>D. Language proficiency</h3>
        {rowList(
          d.languages,
          5,
          { language: "", speak: "", writeRead: "" },
          "languages",
          (l, u) => (
            <>
              <Input aria-label="Language" placeholder="Language" value={l.language} disabled={disabled} onChange={(e) => u({ language: e.target.value })} />
              {level(l.speak, (v) => u({ speak: v }), "Speak")}
              {level(l.writeRead, (v) => u({ writeRead: v }), "Read/write")}
            </>
          ),
          "Add language",
        )}
      </section>

      <section className={styles.section}>
        <h3 className={styles.h}>E. Qualifications (highest first)</h3>
        {rowList(
          d.qualifications,
          4,
          { institution: "", qualification: "", year: "" },
          "qualifications",
          (q, u) => (
            <>
              <Input aria-label="School or college" placeholder="School / college / university" value={q.institution} disabled={disabled} onChange={(e) => u({ institution: e.target.value })} />
              <Input aria-label="Qualification" placeholder="Qualification" value={q.qualification} disabled={disabled} onChange={(e) => u({ qualification: e.target.value })} />
              <Input aria-label="Year" placeholder="Year" inputMode="numeric" className={styles.short} value={q.year} disabled={disabled} onChange={(e) => u({ year: e.target.value })} />
            </>
          ),
          "Add qualification",
        )}
        <div className={styles.grid}>{text("currentStudy", "Current study (institution and qualification)", { wide: true, placeholder: "N/A if none" })}</div>
      </section>

      <section className={styles.section}>
        <h3 className={styles.h}>F. Work experience (most recent first)</h3>
        {rowList(
          d.work,
          3,
          { employer: "", post: "", fromMonth: "", fromYear: "", toMonth: "", toYear: "", reason: "" },
          "work",
          (w, u) => (
            <>
              <Input aria-label="Employer" placeholder="Employer" value={w.employer} disabled={disabled} onChange={(e) => u({ employer: e.target.value })} />
              <Input aria-label="Post held" placeholder="Post held" value={w.post} disabled={disabled} onChange={(e) => u({ post: e.target.value })} />
              <span className={styles.dates}>
                <Input aria-label="From month" placeholder="MM" inputMode="numeric" maxLength={2} value={w.fromMonth} disabled={disabled} onChange={(e) => u({ fromMonth: e.target.value })} />
                <Input aria-label="From year" placeholder="YYYY" inputMode="numeric" maxLength={4} value={w.fromYear} disabled={disabled} onChange={(e) => u({ fromYear: e.target.value })} />
                <span aria-hidden="true">to</span>
                <Input aria-label="To month" placeholder="MM" inputMode="numeric" maxLength={2} value={w.toMonth} disabled={disabled} onChange={(e) => u({ toMonth: e.target.value })} />
                <Input aria-label="To year" placeholder="YYYY" inputMode="numeric" maxLength={4} value={w.toYear} disabled={disabled} onChange={(e) => u({ toYear: e.target.value })} />
              </span>
              <Input aria-label="Reason for leaving" placeholder="Reason for leaving" value={w.reason} disabled={disabled} onChange={(e) => u({ reason: e.target.value })} />
            </>
          ),
          "Add job",
        )}
      </section>

      <section className={styles.section}>
        <h3 className={styles.h}>G. References</h3>
        {rowList(
          d.references,
          3,
          { name: "", relationship: "", phone: "" },
          "references",
          (r, u) => (
            <>
              <Input aria-label="Name" placeholder="Name" value={r.name} disabled={disabled} onChange={(e) => u({ name: e.target.value })} />
              <Input aria-label="Relationship" placeholder="Relationship to you" value={r.relationship} disabled={disabled} onChange={(e) => u({ relationship: e.target.value })} />
              <Input aria-label="Telephone" placeholder="Tel. (office hours)" type="tel" value={r.phone} disabled={disabled} onChange={(e) => u({ phone: e.target.value })} />
            </>
          ),
          "Add reference",
        )}
      </section>
    </div>
  );
}
