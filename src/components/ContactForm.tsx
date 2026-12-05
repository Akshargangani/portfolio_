import { Reveal } from "./Reveal";
import { useState } from "react";
import { Send, Check, Loader2, AlertCircle, Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  submitContactMessage,
  formatContactValidationError,
  buildMailtoHref,
  CONTACT_INBOX,
} from "@/lib/contact";
import { contactFormSchema, type ContactFormValues } from "@/lib/contact-schema";

type FieldErrors = Partial<Record<keyof ContactFormValues, string>>;

const INITIAL_VALUES: ContactFormValues = {
  name: "",
  email: "",
  company: "",
  message: "",
};

export function ContactForm() {
  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [botcheck, setBotcheck] = useState("");
  const [sent, setSent] = useState(false);
  const [lastEmail, setLastEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const updateField = (field: keyof ContactFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (sent) setSent(false);
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    // Honeypot trap for bots
    if (botcheck.trim()) {
      setSent(true);
      setValues(INITIAL_VALUES);
      return;
    }

    const payload = {
      name: values.name,
      email: values.email,
      company: values.company?.trim() || undefined,
      message: values.message,
    };

    const parsed = contactFormSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContactFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form fields.");
      return;
    }

    setErrors({});
    setSubmitError(null);
    setLoading(true);

    try {
      await submitContactMessage(parsed.data);
      setLastEmail(parsed.data.email);
      setSent(true);
      setValues(INITIAL_VALUES);
      toast.success("Message sent!", {
        description: `Thanks — I'll reply to ${parsed.data.email} within 24 hours.`,
      });
    } catch (err) {
      const msg = formatContactValidationError(err);
      setSent(false);
      setSubmitError(msg);
      toast.error("Could not send message", {
        description: msg,
      });
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const mailtoFallback = buildMailtoHref(values);

  return (
    <section id="contact" className="relative mx-auto max-w-4xl px-6 py-24">
      <Reveal>
        <div className="mb-10 text-center">
          <div className="text-xs uppercase tracking-[0.4em] text-primary">Get in touch</div>
          <h2 className="mt-3 font-display text-4xl font-semibold md:text-6xl">
            Let&apos;s build something <span className="text-gradient">unforgettable</span>
          </h2>
          <p className="mt-4 text-muted-foreground">
            Tell me about your project. Messages go straight to my inbox — replies within 24 hours.
          </p>
        </div>
      </Reveal>

      <Reveal>
        <form
          onSubmit={handleSubmit}
          noValidate
          className="relative rounded-3xl glass-strong p-8 md:p-10 neon-border"
        >
          {/* Hidden honeypot for spam protection */}
          <input
            type="checkbox"
            name="botcheck"
            checked={Boolean(botcheck)}
            onChange={(e) => setBotcheck(e.target.checked ? "1" : "")}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          {sent && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 className="shrink-0" size={18} />
              <span>
                Message sent! Thanks for reaching out — I&apos;ll reply to{" "}
                <strong className="font-medium text-emerald-100">{lastEmail}</strong> within 24
                hours.
              </span>
            </div>
          )}

          {submitError && (
            <div className="mb-6 flex flex-col gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 shrink-0" size={18} />
                <span>{submitError}</span>
              </div>
              <a
                href={mailtoFallback}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-white/20"
              >
                <Mail size={14} /> Open in Email App
              </a>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <Field
              label="Your name"
              id="name"
              name="name"
              placeholder="Your name"
              value={values.name}
              onChange={(v) => updateField("name", v)}
              error={errors.name}
              disabled={loading}
              minLength={2}
            />
            <Field
              label="Email"
              id="email"
              name="email"
              type="email"
              placeholder="you@email.com"
              value={values.email}
              onChange={(v) => updateField("email", v)}
              error={errors.email}
              disabled={loading}
            />
          </div>
          <div className="mt-5">
            <Field
              label="Company (optional)"
              id="company"
              name="company"
              placeholder="Company name"
              value={values.company ?? ""}
              onChange={(v) => updateField("company", v)}
              error={errors.company}
              required={false}
              disabled={loading}
            />
          </div>
          <div className="mt-5">
            <label
              htmlFor="message"
              className="mb-2 block text-xs uppercase tracking-[0.3em] text-muted-foreground"
            >
              Project details
            </label>
            <textarea
              id="message"
              name="message"
              rows={5}
              required
              minLength={10}
              disabled={loading}
              value={values.message}
              onChange={(e) => updateField("message", e.target.value)}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? "message-error" : undefined}
              placeholder="Tell me about timeline, scope, and goals…"
              className={`w-full resize-none rounded-2xl bg-white/5 px-4 py-3 text-sm outline-none ring-1 transition-all placeholder:text-muted-foreground/70 focus:bg-white/10 disabled:opacity-60 ${
                errors.message
                  ? "ring-red-500/60 focus:ring-red-400"
                  : "ring-transparent focus:ring-primary/60"
              }`}
            />
            {errors.message && (
              <p id="message-error" className="mt-1.5 text-xs text-red-400">
                {errors.message}
              </p>
            )}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              Or email directly:{" "}
              <a href={`mailto:${CONTACT_INBOX}`} className="text-primary hover:underline">
                {CONTACT_INBOX}
              </a>
            </p>
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground glow transition-all hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Sending...
                </>
              ) : sent ? (
                <>
                  <Check size={16} /> Message sent
                </>
              ) : (
                <>
                  Send message{" "}
                  <Send size={14} className="transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </div>
        </form>
      </Reveal>
    </section>
  );
}

function Field({
  label,
  id,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  required = true,
  disabled = false,
  minLength,
}: {
  label: string;
  id: string;
  name: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  minLength?: number;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-xs uppercase tracking-[0.3em] text-muted-foreground"
      >
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        disabled={disabled}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        placeholder={placeholder}
        className={`w-full rounded-2xl bg-white/5 px-4 py-3 text-sm outline-none ring-1 transition-all placeholder:text-muted-foreground/70 focus:bg-white/10 disabled:opacity-60 ${
          error ? "ring-red-500/60 focus:ring-red-400" : "ring-transparent focus:ring-primary/60"
        }`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
