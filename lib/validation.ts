// Form checking rules, shared by the signup, login and profile forms.
// Each function returns an error message, or null when the value is fine.

export function validateFullName(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return "Please enter your full name.";
  if (name.length > 100) return "Name must be 100 characters or fewer.";
  return null;
}

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return "Please enter your email address.";
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(email)) return "Please enter a valid email address.";
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return "Password must include at least one letter and one number.";
  }
  return null;
}

export function validateConfirmPassword(
  password: string,
  confirm: string
): string | null {
  if (!confirm) return "Please re-enter your password.";
  if (password !== confirm) return "The two passwords do not match.";
  return null;
}

// ---------- Added for the profile form ----------

// Removes spaces and dashes so "98765 43210" and "98765-43210" both work.
export function cleanPhone(value: string): string {
  return value.trim().replace(/[\s-]/g, "");
}

// Phone is optional. If given, it must be an Indian mobile number:
// 10 digits starting with 6, 7, 8 or 9, with an optional +91, 91 or 0 in front.
export function validatePhone(value: string): string | null {
  const phone = cleanPhone(value);
  if (!phone) return null;
  if (!/^(\+91|91|0)?[6-9]\d{9}$/.test(phone)) {
    return "Enter a valid 10-digit Indian mobile number.";
  }
  return null;
}

// City is optional, with a sensible length limit.
export function validateCity(value: string): string | null {
  if (value.trim().length > 100) return "City must be 100 characters or fewer.";
  return null;
}