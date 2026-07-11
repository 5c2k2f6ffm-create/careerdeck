import { z } from "zod";

export const demoResumeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  templateId: z.string().min(1),
  updatedLabel: z.string().min(1),
  theme: z.enum(["light", "graphite"]),
  summary: z.string().min(1),
});

export const demoResumeListSchema = z.array(demoResumeSchema);

export type DemoResume = z.infer<typeof demoResumeSchema>;

export function parseDemoResumes(input: unknown) {
  return demoResumeListSchema.parse(input);
}
