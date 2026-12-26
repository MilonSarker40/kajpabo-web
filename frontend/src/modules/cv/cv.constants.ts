import type { CVTemplate } from "./cv.types";

export interface CVTemplateOption {
  value: CVTemplate;
  label: string;
  description: string;
  isFeatured?: boolean;
}

export const CV_TEMPLATES: CVTemplateOption[] = [
  {
    value: "MODERN_PROFESSIONAL",
    label: "Modern Professional",
    description: "A clean and modern CV for professional careers.",
    isFeatured: true,
  },
  {
    value: "CREATIVE",
    label: "Creative",
    description: "A visually expressive CV for creative professionals.",
    isFeatured: true,
  },
  {
    value: "ATS_FRIENDLY",
    label: "ATS Friendly",
    description: "A structured CV optimized for applicant tracking systems.",
    isFeatured: true,
  },
  {
    value: "EXECUTIVE",
    label: "Executive",
    description: "A polished CV for experienced professionals and leaders.",
    isFeatured: false,
  },
  {
    value: "FRESH_GRADUATE",
    label: "Fresh Graduate",
    description: "A suitable CV for students and entry-level candidates.",
    isFeatured: false,
  },
  {
    value: "ELEGANT",
    label: "Elegant",
    description: "A sophisticated and minimal CV design.",
    isFeatured: false,
  },
];

export const DEFAULT_CV_TEMPLATE: CVTemplate = "MODERN_PROFESSIONAL";

export const MAX_CVS = 10;
