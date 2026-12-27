import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Lock } from "lucide-react";
import { WhatsAppButton } from "../components/WhatsAppButton";
import { usePublicSettings } from "../helpers/usePublicSettings";
import styles from "./privacy.module.css";

export default function PrivacyPage() {
  const { data } = usePublicSettings();
  const email = data?.settings.businessEmail;
  const wa = data?.settings.whatsappNumber;

  return (
    <div className={styles.page}>
      <Helmet>
        <title>Privacy notice (POPIA) – Sebenza CV</title>
        <meta name="description" content="How Sebenza CV collects, uses, protects and deletes your personal information under POPIA." />
      </Helmet>
      <article className={styles.container}>
        <span className={styles.icon} aria-hidden="true">
          <Lock size={24} />
        </span>
        <h1 className={styles.title}>Privacy notice</h1>
        <p className={styles.updated}>Last updated: 11 November 2026</p>
        <p className={styles.lead}>
          Sebenza CV follows the Protection of Personal Information Act, 2013 (POPIA). This notice explains, in plain language, what we
          collect, why, who sees it, how long we keep it and what your rights are.
        </p>

        <h2>Who we are</h2>
        <p>
          Sebenza CV is responsible for your personal information. The business owner is our Information Officer. Contact us
          {wa ? <> on WhatsApp at <strong>+{wa}</strong></> : null}
          {wa && email ? " or" : ""}
          {email ? <> by email at <a href={`mailto:${email}`}>{email}</a></> : null}
          {!wa && !email ? " through the contact details on our website" : ""}.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li>Your name, cellphone number and (if you give it) email address.</li>
          <li>The career information you choose to send us: your CV, qualifications, work history, the job ad and anything else you share.</li>
          <li>For government applications: the details the Z83 form asks for, such as your ID number. We only ask for what the form needs.</li>
          <li>Payment records (amounts and dates), and how you heard about us if you tell us.</li>
        </ul>

        <h2>Why we use it</h2>
        <p>
          Only to prepare your CV and application documents, to contact you about your order, and to keep basic business and tax records.
          We do not sell your information and we do not share it for marketing.
        </p>

        <h2>How your CV is prepared</h2>
        <p>
          We use AI writing tools to prepare a first draft. A person then checks every line against what you sent. Only the details needed for
          your documents are used, and only the people working on your order can see them.
        </p>

        <h2>How long we keep it</h2>
        <ul>
          <li>Your CV files and the documents you send us are deleted 30 days after we deliver your final documents.</li>
          <li>A basic order record (name, phone number, package, payments) is kept for our business and tax records.</li>
          <li>Reviews and before-and-after examples are only published with your permission, without your contact details, and are removed if you ask.</li>
        </ul>

        <h2>Your rights</h2>
        <p>You can, free of charge and at any time:</p>
        <ul>
          <li>ask what personal information we hold about you;</li>
          <li>ask us to correct or delete it;</li>
          <li>object to us using it, or withdraw your consent (we may then be unable to finish your order).</li>
        </ul>
        <p>
          Send your request on WhatsApp or by email, with your order number. We will tell you what we did within 30 days.
        </p>

        <h2>Keeping it safe</h2>
        <p>
          Order information is stored in a password-protected system that only the business owner can open. Order tracking needs both your
          order number and your cellphone number.
        </p>

        <h2>Complaints</h2>
        <p>
          If you are unhappy with how we handled your information, please tell us first so we can fix it. You also have the right to lodge
          a complaint with the Information Regulator of South Africa at{" "}
          <a href="https://inforegulator.org.za/" target="_blank" rel="noopener noreferrer">
            inforegulator.org.za
          </a>
          .
        </p>

        <div className={styles.actions}>
          <WhatsAppButton size="md" label="Make a privacy request" message="Hi Sebenza CV, I'd like to make a privacy request about my information. My order number is: " />
          <Link to="/" className={styles.back}>
            Back to home
          </Link>
        </div>
      </article>
    </div>
  );
}