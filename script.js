const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const categoryLabels = {
  core: "ATS / 通用",
  campus: "校招 / 学术",
  tech: "技术 / 产品",
  business: "商务 / 行业",
  creative: "设计 / 创意",
  layout: "版式结构",
};

const resumeTemplateRows = [
  ["classic", "经典单页", "Classic", "core", "传统顺序结构，适合 ATS、英文投递和保守行业。", "traditional", 4],
  ["modern", "现代清晰", "Modern", "core", "信息层级清楚，适合产品、互联网和综合岗位。", "clear", 3],
  ["minimal", "极简留白", "Minimal", "core", "减少装饰，突出教育、实习和项目内容。", "paper"],
  ["creative", "创意分栏", "Creative", "creative", "使用不对称分栏，适合创意和内容岗位。", "warm"],
  ["professional", "专业标准", "Professional", "core", "通用性最高，适合实习、校招和管培生。", "professional", 1],
  ["executive", "高阶管理", "Executive", "business", "强调成果与领导力，适合高年级和管理培训项目。", "dark"],
  ["elegant", "优雅排版", "Elegant", "creative", "克制的标题和留白，适合品牌与内容方向。", "paper"],
  ["developer", "开发者", "Developer", "tech", "突出技术栈、项目链接和工程实践。", "graphite"],
  ["designer", "设计作品", "Designer", "creative", "突出作品链接、设计过程和项目成果。", "warm"],
  ["academic", "学术申请", "Academic", "campus", "适合研究助理、交换申请和升学材料。", "blue"],
  ["ats", "ATS 安全", "ATS", "core", "单栏、标准标题和清晰文本结构。", "paper"],
  ["colorful", "活力配色", "Colorful", "creative", "少量色彩强调，适合校园与运营岗位。", "blue"],
  ["two-column", "双栏信息", "Two-Column", "layout", "左侧技能信息，右侧展示核心经历。", "dark"],
  ["timeline", "时间轴", "Timeline", "layout", "按时间顺序展示教育、实习和项目成长。", "blue"],
  ["infographic", "信息图表", "Infographic", "creative", "用数据和视觉比例强调技能与成果。", "warm"],
  ["bold", "强调标题", "Bold", "core", "大标题和明确分区，适合经历较丰富的学生。", "graphite"],
  ["clean", "清爽留白", "Clean", "core", "高可读性，适合技术、数据和项目型岗位。", "clean", 5],
  ["corporate", "商务标准", "Corporate", "core", "适合金融、咨询、运营和商科岗位。", "corporate", 2],
  ["startup", "创业团队", "Startup", "tech", "强调多角色经历、执行力和快速成长。", "warm"],
  ["gradient", "渐变视觉", "Gradient", "creative", "适合新媒体、品牌和视觉表达岗位。", "blue"],
  ["finance", "金融求职", "Finance", "business", "突出课程、实习、证书和量化成果。", "dark"],
  ["medical", "医疗健康", "Medical", "campus", "适合医学、药学、护理和健康研究方向。", "blue"],
  ["legal", "法律专业", "Legal", "business", "强调教育背景、实务经历和资格证书。", "paper"],
  ["teacher", "教师求职", "Teacher", "campus", "突出教学经历、课程设计和资格证书。", "warm"],
  ["architect", "建筑设计", "Architect", "business", "结合项目经历、软件技能和作品链接。", "graphite"],
  ["formal", "正式公文", "Formal", "core", "严谨稳重，适合公共部门和传统行业。", "paper"],
  ["compact", "紧凑单页", "Compact", "core", "在一页内呈现较多课程、技能和经历。", "dark"],
  ["euro", "欧式标准", "Euro", "core", "标准化信息结构，适合海外交换和申请。", "blue"],
  ["nordic", "北欧留白", "Nordic", "creative", "轻量、清晰，适合设计和品牌岗位。", "paper"],
  ["japanese", "日式极简", "Japanese", "creative", "细线与留白，适合内容、研究和设计方向。", "warm"],
  ["material", "材质卡片", "Material", "tech", "模块化展示技能、项目和成果。", "blue"],
  ["consultant", "咨询顾问", "Consultant", "tech", "突出问题拆解、分析能力和项目影响。", "dark"],
  ["scientist", "科研人员", "Scientist", "campus", "突出论文、实验、方法和研究技能。", "blue"],
  ["sidebar", "侧栏结构", "Sidebar", "layout", "固定侧栏展示联系方式、技能和证书。", "graphite"],
  ["card", "卡片布局", "Card", "layout", "用独立模块组织教育、项目与技能。", "blue"],
  ["zigzag", "折线分区", "Zigzag", "layout", "通过交错版式展示多个代表项目。", "warm"],
  ["blocks", "模块拼接", "Blocks", "layout", "适合经历类型多、信息密度较高的学生。", "dark"],
  ["magazine", "杂志排版", "Magazine", "creative", "强调标题、项目故事和视觉节奏。", "graphite"],
  ["artistic", "艺术视觉", "Artistic", "creative", "适合艺术、摄影、策展和创意方向。", "warm"],
  ["luxe", "高级质感", "Luxe", "creative", "克制的高级感，适合品牌与时尚方向。", "dark"],
  ["retro", "复古编辑", "Retro", "creative", "编辑式风格，适合文化和内容岗位。", "warm"],
  ["ribbon", "色带结构", "Ribbon", "layout", "使用色带组织章节和重点信息。", "blue"],
  ["rose", "柔和玫瑰", "Rose", "creative", "柔和配色，适合教育、内容和品牌岗位。", "warm"],
  ["metro", "网格都市", "Metro", "tech", "规则网格和高信息密度，适合数字岗位。", "graphite"],
  ["coder", "程序员", "Coder", "tech", "突出代码能力、开源项目和技术关键词。", "dark"],
  ["engineer", "工程技术", "Engineer", "tech", "突出工程项目、实验结果和软件工具。", "blue"],
  ["swiss", "瑞士网格", "Swiss", "core", "严格网格和清晰层级，兼顾设计与可读性。", "paper"],
  ["neon", "霓虹创意", "Neon", "creative", "高对比视觉，适合数字创意和游戏方向。", "dark"],
  ["watercolor", "水彩创意", "Watercolor", "creative", "柔和视觉表达，适合艺术和教育方向。", "warm"],
  ["mosaic", "马赛克布局", "Mosaic", "layout", "通过拼接模块展示多种项目与成果。", "blue"],
];

const resumeTemplates = resumeTemplateRows.map(
  ([id, name, sourceFamily, category, description, preview = "", featuredRank = null]) => ({
    id,
    name,
    sourceFamily,
    category,
    description,
    preview,
    featuredRank,
    featured: featuredRank !== null,
    status: featuredRank !== null ? "live" : "planned",
  }),
);

const pulse = (selector) => {
  const target = $(selector);
  if (!target) return;
  target.classList.add("is-highlighted");
  window.setTimeout(() => target.classList.remove("is-highlighted"), 900);
};

const templateGrid = $("#resume-template-grid");
const templateResult = $("[data-template-result]");

const renderTemplateCatalog = (filter = "featured") => {
  if (!templateGrid) return;

  let visibleTemplates = resumeTemplates.filter((template) => {
    if (filter === "featured") return template.featured;
    if (filter === "all") return true;
    return template.category === filter;
  });

  if (filter === "featured") {
    visibleTemplates = visibleTemplates.sort((a, b) => a.featuredRank - b.featuredRank);
  }

  templateGrid.innerHTML = visibleTemplates
    .map(
      (template) => `
        <article class="apple-template-card catalog-template-card${template.featured ? " featured" : ""}" data-template-id="${template.id}">
          <div class="template-card-topline">
            <span class="template-category-label">${categoryLabels[template.category]}</span>
            <span class="template-status">${template.featured ? "首发上线" : "规划中"}</span>
          </div>
          <div class="resume-paper-preview ${template.preview}" aria-hidden="true"></div>
          <strong>${template.name}</strong>
          <p>${template.description}</p>
          <button class="template-select-button" type="button" data-template-select="${template.id}">
            ${template.featured ? "使用模板" : "查看规划"}
          </button>
        </article>
      `,
    )
    .join("");

  if (templateResult) {
    templateResult.textContent =
      filter === "featured"
        ? "当前展示 5 款首发模板"
        : `当前展示 ${visibleTemplates.length} 款模板规划`;
  }
};

renderTemplateCatalog();

$$("[data-template-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    $$("[data-template-filter]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    renderTemplateCatalog(button.dataset.templateFilter);
  });
});

$$("[data-library-view]").forEach((button) => {
  button.addEventListener("click", () => {
    const view = button.dataset.libraryView;
    $$("[data-library-view]").forEach((item) => {
      item.classList.toggle("active", item.dataset.libraryView === view);
    });
    $$("[data-library-panel]").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.libraryPanel === view);
    });
  });
});

templateGrid?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-template-select]");
  if (!button) return;

  templateGrid.querySelectorAll(".catalog-template-card").forEach((card) => {
    card.classList.toggle("selected", card.dataset.templateId === button.dataset.templateSelect);
  });

  templateGrid.querySelectorAll("[data-template-select]").forEach((item) => {
    const template = resumeTemplates.find((entry) => entry.id === item.dataset.templateSelect);
    item.textContent = template?.featured ? "使用模板" : "查看规划";
  });

  button.textContent = "已选择";
});

$$("[data-upload-input]").forEach((input) => {
  input.addEventListener("change", () => {
    const result = $(`[data-upload-result="${input.dataset.uploadInput}"]`);
    if (!result || !input.files?.length) return;
    result.textContent = `已选择：${input.files[0].name}`;
  });
});

$$("[data-workspace-view]").forEach((control) => {
  control.addEventListener("click", () => {
    const view = control.dataset.workspaceView;
    if (!view) return;

    $$("[data-workspace-view]").forEach((item) => {
      item.classList.toggle("active", item.dataset.workspaceView === view);
    });

    $$("[data-view-panel]").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.viewPanel === view);
    });
  });
});

$("[data-new-work]")?.addEventListener("click", () => pulse("[data-resume-card]"));
$("[data-ai-generate]")?.addEventListener("click", () => pulse("[data-resume-card]"));
