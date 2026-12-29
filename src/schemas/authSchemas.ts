import { z } from 'zod';

/**
 * Shared password rule: at least 8 characters with a mix of upper/lower
 * case and a digit. Kept here so login/register/change-password (Phase 36)
 * all agree on what "strong enough" means.
 */
export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[0-9]/, 'Add a number');

const emailSchema = z
  .string()
  .min(1, 'Enter your email address')
  .email('Enter an email address like name@example.com');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  firstName: z.string().min(1, 'Enter your first name').max(60),
  lastName: z.string().min(1, 'Enter your last name').max(60),
  email: emailSchema,
  // One password field with a show button, rather than typing it twice.
  password: passwordSchema,
});
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const profileSchema = z.object({
  firstName: z.string().min(1, 'Enter your first name').max(60),
  lastName: z.string().min(1, 'Enter your last name').max(60),
  photoURL: z.union([z.literal(''), z.string().url('Enter a full link, starting with https://')]),
  currency: z.string().min(1, 'Choose a currency'),
  country: z.string().min(1, 'Choose a country'),
  timezone: z.string().min(1, 'Choose a time zone'),
});
export type ProfileFormValues = z.infer<typeof profileSchema>;
