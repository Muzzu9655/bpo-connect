// Form checking rules, shared by all the forms.
// Each function returns an error message, or null when the value is fine.

// ---------- Signup, login and passwords ----------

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

// ---------- Candidate profile ----------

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

// ---------- Company profile ----------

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

// ---------- Job posting ----------

// Turns "15,000" or "15000" into 15000. Returns null if it is not a whole number.
export function parseWholeNumber(value: string): number | null {
  const cleaned = value.trim().replace(/[,\s]/g, "");
  if (!/^\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function validateJobTitle(value: string): string | null {
  const title = value.trim();
  if (title.length < 3) return "Please enter a job title (at least 3 characters).";
  if (title.length > 150) return "Job title must be 150 characters or fewer.";
  return null;
}

export function validateJobDescription(value: string): string | null {
  const text = value.trim();
  if (text.length < 20) {
    return "Please describe the job in at least 20 characters.";
  }
  if (text.length > 5000) return "Description must be 5000 characters or fewer.";
  return null;
}

export function validateJobLocation(value: string): string | null {
  const location = value.trim();
  if (location.length < 2) return "Please enter the job location.";
  if (location.length > 100) return "Location must be 100 characters or fewer.";
  return null;
}

export function validateSalaryMin(value: string): string | null {
  const amount = parseWholeNumber(value);
  if (amount === null) {
    return "Enter the minimum monthly salary in rupees, using numbers only.";
  }
  if (amount < 5000) return "Minimum salary must be at least 5,000 per month.";
  if (amount > 500000) return "Minimum salary must be 5,00,000 or less per month.";
  return null;
}

export function validateSalaryMax(maxValue: string, minValue: string): string | null {
  const max = parseWholeNumber(maxValue);
  if (max === null) {
    return "Enter the maximum monthly salary in rupees, using numbers only.";
  }
  if (max > 500000) return "Maximum salary must be 5,00,000 or less per month.";
  const min = parseWholeNumber(minValue);
  if (min !== null && max < min) {
    return "Maximum salary cannot be lower than the minimum.";
  }
  return null;
}

export function validateOpenings(value: string): string | null {
  const count = parseWholeNumber(value);
  if (count === null || count < 1 || count > 1000) {
    return "Enter the number of openings, between 1 and 1000.";
  }
  return null;
}

export function validateSalaryNote(value: string): string | null {
  if (value.trim().length > 300) return "Salary note must be 300 characters or fewer.";
  return null;
}

// Used for dropdowns that must have a choice
export function validateRequiredChoice(value: string, message: string): string | null {
  return value ? null : message;
}