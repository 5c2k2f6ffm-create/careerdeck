import { z } from "zod";

export const templateCategories = [
  "core",
  "campus",
  "tech",
  "business",
  "creative",
  "layout",
] as const;

export const templateCategorySchema = z.enum(templateCategories);

export const resumeTemplateSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sourceFamily: z.string().min(1),
    category: templateCategorySchema,
    description: z.string().min(1),
    preview: z.string(),
    featured: z.boolean(),
    featuredRank: z.number().int().positive().nullable(),
    status: z.enum(["live", "planned"]),
  })
  .superRefine((template, context) => {
    if (template.featured && template.featuredRank === null) {
      context.addIssue({
        code: "custom",
        message: "Featured templates require a featuredRank.",
        path: ["featuredRank"],
      });
    }

    if (!template.featured && template.featuredRank !== null) {
      context.addIssue({
        code: "custom",
        message: "Planned templates cannot have a featuredRank.",
        path: ["featuredRank"],
      });
    }
  });

export const resumeTemplateListSchema = z.array(resumeTemplateSchema);

export type ResumeTemplate = z.infer<typeof resumeTemplateSchema>;
export type TemplateCategory = z.infer<typeof templateCategorySchema>;

export function parseResumeTemplates(input: unknown) {
  return resumeTemplateListSchema.parse(input);
}
