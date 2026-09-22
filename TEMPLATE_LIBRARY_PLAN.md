# CareerDeck 模板库规划

## 目标

- 简历模板：规划 50 种风格，当前以前端数据和预览占位展示。
- 学术 PPT 模板：暂不提供真实模板，仅展示未来分类和上传入口。
- 后续接入后端时，页面结构、筛选字段和模板 ID 保持不变。

## JadeAI 50 模板体系拆解

JadeAI 的公开模板清单可以重新整理为 6 个更适合大学生求职的 CareerDeck 分类。

### 1. ATS / 通用基础（12）

- Classic → 经典单页
- Modern → 现代清晰
- Minimal → 极简留白
- Professional → 专业标准
- ATS → ATS 安全
- Bold → 强调标题
- Clean → 清爽留白
- Corporate → 商务标准
- Formal → 正式公文
- Compact → 紧凑单页
- Euro → 欧式标准
- Swiss → 瑞士网格

### 2. 校招 / 学术申请（4）

- Academic → 学术申请
- Teacher → 教师求职
- Scientist → 科研人员
- Medical → 医疗健康

### 3. 技术 / 产品岗位（7）

- Developer → 开发者
- Startup → 创业团队
- Consultant → 咨询顾问
- Coder → 程序员
- Engineer → 工程技术
- Material → 材质卡片
- Metro → 网格都市

### 4. 商务 / 专业行业（4）

- Executive → 高阶管理
- Finance → 金融求职
- Legal → 法律专业
- Architect → 建筑设计

### 5. 设计 / 创意表达（15）

- Creative → 创意分栏
- Elegant → 优雅排版
- Designer → 设计作品
- Colorful → 活力配色
- Infographic → 信息图表
- Gradient → 渐变视觉
- Nordic → 北欧留白
- Japanese → 日式极简
- Magazine → 杂志排版
- Artistic → 艺术视觉
- Luxe → 高级质感
- Retro → 复古编辑
- Rose → 柔和玫瑰
- Neon → 霓虹创意
- Watercolor → 水彩创意

### 6. 版式结构实验（8）

- Two-Column → 双栏信息
- Timeline → 时间轴
- Sidebar → 侧栏结构
- Card → 卡片布局
- Zigzag → 折线分区
- Blocks → 模块拼接
- Ribbon → 色带结构
- Mosaic → 马赛克布局

## 当前上线六款

Resume.io 模板页公开的使用量显示，Professional（约 660 万）、Corporate（约 510 万）、Clear（约 300 万）、Traditional（约 250 万）、Clean（约 210 万）是使用量最高的一组风格。CareerDeck 将其映射为适合大学生的六款模板：

1. 专业标准：通用实习、校招和管培生。
2. 商务标准：金融、咨询、运营和商科岗位。
3. 现代清晰：产品、互联网和综合岗位。
4. 经典单页：ATS 友好、保守行业和英文投递。
5. 清爽留白：技术、数据和项目经历较多的学生。
6. 双栏信息：将联系方式、技能与证书集中于侧栏，适合需要在一页内清晰呈现经历的学生。

## 学术 PPT 前端分类

当前仅展示规划，不提供真实模板：

- 毕业答辩
- 开题报告
- 科研组会
- 论文精读
- 课程汇报
- 竞赛路演

## 前端数据结构

每个模板使用以下字段，后续可直接替换为 API 数据：

```text
id
name
sourceFamily
category
description
preview
featured
status
```

## 授权与修改边界

JadeAI 项目公开采用 Apache-2.0 许可证。若未来直接引入或修改其模板源代码，应保留许可证和必要的 NOTICE/署名，并明确标注修改内容。

当前 CareerDeck 页面只使用公开模板清单进行分类研究，预览图形和前端实现均为 CareerDeck 自有实现，没有复制 JadeAI 的模板源代码或品牌视觉。

## 调研来源

- JadeAI GitHub：<https://github.com/LingyiChen-AI/JadeAI>
- Resume.io Resume Templates：<https://resume.io/resume-templates>
- University of Rochester Career Center ATS Resume Guide：<https://www.rochester.edu/careercenter/resumes>
