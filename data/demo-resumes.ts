import {
  parseDemoResumes,
  type DemoResume,
} from "@/lib/demo-resume-schema";

const resumes: DemoResume[] = [
  {
    id: "campus-internship",
    title: "校招实习简历",
    templateId: "professional",
    updatedLabel: "公开参考 · AI 医疗大模型产品方向",
    theme: "light",
    summary: "以吴同学本地保存版本整理，可直接点开查看。",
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
