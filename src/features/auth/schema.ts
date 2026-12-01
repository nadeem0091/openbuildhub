import { z } from "zod";

export const usernameRule = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/, { error: "3–30 characters: lowercase letters, numbers and dashes, not starting or ending with a dash." });

export const passwordRule = z
  .string()
  .min(8, { error: "Use at least 8 characters." })
  .max(72, { error: "Use 72 characters or fewer." })
  .regex(/[a-zA-Z]/, { error: "Include at least one letter." })
  .regex(/[0-9]/, { error: "Include at least one number." });

const email = z.email({ error: "Enter a valid email address." }).trim().toLowerCase();
const captcha = z.string().optional().default("");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password." }),
  captcha,
  next: z.string().optional(),
});

export const signUpSchema = z.object({
  displayName: z.string().trim().min(1, { error: "Enter your name." }).max(60, { error: "Use 60 characters or fewer." }),
  username: usernameRule,
  email,
  password: passwordRule,
  captcha,
});

export const forgotSchema = z.object({ email, captcha });
export const resetSchema = z.object({ password: passwordRule });

/** Only same-site paths are allowed as a redirect target. */
export function safeNext(next: string | null | undefined, fallback = "/settings/profile") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
