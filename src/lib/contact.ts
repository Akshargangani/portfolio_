import { contactFormSchema, type ContactFormValues } from "@/lib/contact-schema";
import { getClientWeb3FormsAccessKey, submitToWeb3Forms } from "@/lib/web3forms";

export const CONTACT_INBOX =
  import.meta.env.VITE_CONTACT_EMAIL?.trim() || "akshargangani22@gmail.com";

export type { ContactFormValues };

/** Returns true when a valid Web3Forms access key is configured for the client. */
export function isContactConfigured(): boolean {
  return Boolean(getClientWeb3FormsAccessKey());
}

/** Builds a pre-filled mailto: URI as a direct email fallback. */
export function buildMailtoHref(data: Partial<ContactFormValues>): string {
  const name = data.name?.trim() || "Visitor";
  const subject = `Portfolio inquiry from ${name}`;
  const bodyLines = [
    data.name ? `Name: ${data.name.trim()}` : null,
    data.email ? `Email: ${data.email.trim()}` : null,
    data.company ? `Company: ${data.company.trim()}` : null,
    "",
    data.message?.trim() || "",
  ].filter((line): line is string => line !== null);

  return `mailto:${CONTACT_INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
}

async function submitToFormSubmit(data: ContactFormValues): Promise<void> {
  const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(CONTACT_INBOX)}`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      name: data.name,
      email: data.email,
      ...(data.company ? { company: data.company } : {}),
      message: data.message,
      _subject: `Portfolio contact from ${data.name}`,
      _replyto: data.email,
      _template: "table",
    }),
  });

  const result = (await response.json().catch(() => ({}))) as {
    success?: boolean | string;
    message?: string;
  };

  const ok = result.success === true || result.success === "true";
  if (!response.ok || !ok) {
    const msg = result.message ?? "";
    if (msg.toLowerCase().includes("activate")) {
      throw new Error(
        `One-time activation email sent to ${CONTACT_INBOX}. Open your inbox (or Spam) and click "Activate Form" once, then send again.`,
      );
    }
    throw new Error(msg || `Failed to send message (${response.status}). Please try again.`);
  }
}

/** Sends contact form via Web3Forms (when key is set) or FormSubmit fallback. */
export async function submitContactMessage(raw: ContactFormValues): Promise<{ success: true }> {
  const data = contactFormSchema.parse(raw);

  const accessKey = getClientWeb3FormsAccessKey();
  if (accessKey) {
    await submitToWeb3Forms(data, accessKey);
    return { success: true };
  }

  await submitToFormSubmit(data);
  return { success: true };
}

export function formatContactValidationError(error: unknown): string {
  if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: { message: string }[] }).issues;
    return issues[0]?.message ?? "Please check the form fields.";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Failed to send message. Please try again.";
}
