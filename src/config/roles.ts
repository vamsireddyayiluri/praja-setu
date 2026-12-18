import type { AppRole } from "@/types/database";

/**
 * Display metadata for the four configurable PrajaSetu roles (see
 * prajasetu-project-docs/docs/PRODUCT_REQUIREMENTS.md section 3). An
 * officer's profile may hold more than one of these roles at once.
 */
export const ROLE_LABELS: Record<AppRole, { en: string; te: string }> = {
  mpdo: {
    en: "MPDO / Mandal Nodal Officer",
    te: "MPDO / మండల నోడల్ అధికారి",
  },
  departmental_gro: {
    en: "Departmental GRO",
    te: "డిపార్ట్‌మెంటల్ GRO",
  },
  panchayat_secretary: {
    en: "Panchayat Secretary",
    te: "పంచాయతీ కార్యదర్శి",
  },
  reviewer: {
    en: "Monitoring / Reviewing Officer",
    te: "పర్యవేక్షణ అధికారి",
  },
};

export const ALL_ROLES: AppRole[] = ["mpdo", "departmental_gro", "panchayat_secretary", "reviewer"];
