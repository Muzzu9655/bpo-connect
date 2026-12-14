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

// ---------- Added for the company form ----------

export function validateCompanyName(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return "Please enter your company name.";
  if (name.length > 150) return "Company name must be 150 characters or fewer.";
  return null;
}

export function validateCompanyLocation(value: string): string | null {
  const location = value.trim();
  if (location.length < 2) return "Please enter your company location.";
  if (location.length > 200) return "Location must be 200 characters or fewer.";
  return null;
}

// Adds https:// when someone types "www.example.com" without it.
export function normalizeWebsite(value: string): string {
  const site = value.trim();
  if (!site) return "";
  return /^https?:\/\//i.test(site) ? site : `https://${site}`;
}

// Website is optional. If given, it must look like a real web address.
export function validateWebsite(value: string): string | null {
  const site = normalizeWebsite(value);
  if (!site) return null;
  if (site.length > 200) {
    return "Website address must be 200 characters or fewer.";
  }
  try {
    const url = new URL(site);
    if (!url.hostname.includes(".")) {
      return "Enter a valid website, like https://www.example.com";
    }
  } catch {
    return "Enter a valid website, like https://www.example.com";
  }
  return null;
}

// Description is optional, with a length limit.
export function validateCompanyDescription(value: string): string | null {
  if (value.trim().length > 2000) {
    return "Description must be 2000 characters or fewer.";
  }
  return null;
}

export function validateHrName(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return "Please enter the HR contact name.";
  if (name.length > 100) return "Name must be 100 characters or fewer.";
  return null;
}

export function validateHrEmail(value: string): string | null {
  if (!value.trim()) return "Please enter the HR contact email.";
  if (value.trim().length > 254) return "Email must be 254 characters or fewer.";
  return validateEmail(value);
}