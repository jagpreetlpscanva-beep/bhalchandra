/** One client per mobile number (digits only); else per name + birth date. Shared by the list, the profile and the API. */
export function clientKeyOf(r: { mobile?: string; patientName: string; dob?: string }): string {
  return (r.mobile || "").replace(/\D/g, "") || `${r.patientName.trim().toLowerCase()}|${r.dob || ""}`;
}
