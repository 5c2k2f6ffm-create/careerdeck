import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "第三方许可",
};

export default function LicensesPage() {
  return (
    <main className="page-shell route-page legal-page">
      <p className="eyebrow">开源与许可</p>
      <h1>第三方许可</h1>
      <p>
        CareerDeck 保留旧版原型中使用的第三方许可和声明文件。完整原文保存在
        <code>legacy/static-site/</code> 中。
      </p>
      <p>
        后续引入新的运行时依赖时，需要同步更新第三方声明，并确保许可文本可以在项目中追溯。
      </p>
    </main>
  );
}
