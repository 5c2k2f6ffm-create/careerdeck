import {
  parseDemoResumes,
  type DemoResume,
} from "@/lib/demo-resume-schema";

const resumes: DemoResume[] = [
  {
    id: "campus-internship",
    title: "校招实习简历",
    templateId: "professional",
    updatedLabel: "演示内容 · 专业标准模板",
    theme: "light",
    summary: "教育经历、实习经历与项目经历的单页结构。",
  },
  {
    id: "product-portfolio",
    title: "产品项目简历",
    templateId: "clean",
    updatedLabel: "演示内容 · 清爽留白模板",
    theme: "graphite",
    summary: "突出项目目标、个人职责、行动与结果。",
  },
];

export const demoResumes = parseDemoResumes(resumes);

export function findDemoResume(id: string) {
  return demoResumes.find((resume) => resume.id === id);
}
