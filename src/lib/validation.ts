import { AppError } from "./types";

/** Length limits enforced on the server. Forms repeat the relevant ones as hints. */
export const LIMITS = {
  nameMin: 3,
  name: 100,
  email: 254,
  passwordMin: 8,
  password: 200,
  specialty: 100,
  location: 120,
  note: 500,
  cancelReason: 500,
  serviceNameMin: 3,
  serviceName: 100,
  serviceDescription: 500,
  serviceMinutesMin: 10,
  serviceMinutesMax: 240,
  dayOffReason: 200,
} as const;

/**
 * Trims text and refuses it when it is too long. Browsers send a line break as
 * two characters but count it as one, so line breaks are normalised first.
 */
export function limitText(value: string, max: number, label: string): string {
  const text = value.replaceAll("\r\n", "\n").trim();
  if (text.length > max) throw new AppError(`Please keep ${label} to ${max} characters or fewer.`);
  return text;
}

export interface AccountInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export function validateName(value: string): string {
  const name = limitText(value, LIMITS.name, "the full name");
  if (name.length < LIMITS.nameMin) throw new AppError("Please enter the full name.");
  return name;
}

export function validatePassword(value: string): string {
  const password = limitText(value, LIMITS.password, "the password");
  if (password.length < LIMITS.passwordMin) throw new AppError(`Password must be at least ${LIMITS.passwordMin} characters.`);
  return password;
}

/** Checks the details of a new account and returns clean values, or throws a friendly error. */
export function validateAccount(input: AccountInput): AccountInput {
  const fullName = validateName(input.fullName);
  const email = limitText(input.email, LIMITS.email, "the email address").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError("Please enter a valid email address.");
  const phone = input.phone.trim();
  if (phone && !/^[0-9+ ]{7,15}$/.test(phone)) throw new AppError("Please enter a valid phone number.");
  const password = validatePassword(input.password);
  return { fullName, email, phone, password };
}

export interface ServiceInput {
  name: string;
  description: string;
  minutes: number;
}

/** Checks a new or edited service and returns clean values, or throws a friendly error. */
export function validateService(input: ServiceInput): ServiceInput {
  const name = limitText(input.name, LIMITS.serviceName, "the service name");
  if (name.length < LIMITS.serviceNameMin) throw new AppError("Please enter a service name.");
  const description = limitText(input.description, LIMITS.serviceDescription, "the description");
  const { minutes } = input;
  if (!Number.isInteger(minutes) || minutes < LIMITS.serviceMinutesMin || minutes > LIMITS.serviceMinutesMax) {
    throw new AppError(`Duration must be a whole number between ${LIMITS.serviceMinutesMin} and ${LIMITS.serviceMinutesMax} minutes.`);
  }
  return { name, description, minutes };
}
