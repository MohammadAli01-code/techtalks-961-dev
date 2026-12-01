/** Guided projects actually implemented on the site (not every catalog entry). */
export const guidedProjectTechnology = {
  "quiz-application": "html-css-js",
  "ecommerce-frontend": "html-css-js",
  "counter-app": "react",
  "todo-list": "react",
  "expense-tracker": "react",
} as const;

export type GuidedProjectSlug = keyof typeof guidedProjectTechnology;
export const supportedGuidedProjects = Object.keys(
  guidedProjectTechnology,
) as GuidedProjectSlug[];
