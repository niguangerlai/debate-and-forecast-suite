export type Stage = "opening" | "challenge" | "rebuttal" | "convergence";

export type Role = {
  id: string;
  title: string;
  mandate: string;
  lens: string;
  signal: string;
  portrait: string;
  mark: string;
  selectionReason: string;
};

export type Turn = {
  id: string;
  stage: Stage;
  roleId: string;
  replyTo?: string;
  text: string;
  concession?: string;
};

export type TopicProfile = {
  tags: string[];
  axes: string[];
  panelReason: string;
  evidenceItems: Array<[string, string, string]>;
  verdict: string;
  commonGround: string[];
  disputes: string[];
  nextTests: string[];
  scenarios: Record<"base" | "upside" | "downside", {
    title: string;
    summary: string;
    trigger: string;
    invalid: string;
  }>;
};

type CatalogRole = Omit<Role, "selectionReason">;

const catalog: Record<string, CatalogRole> = {
  macro: {
    id: "macro",
    title: "宏观经济学家",
    mandate: "区分政策目标、委员会约束、增长与通胀的时间差。",
    lens: "政策反应函数与金融条件",
    signal: "实际利率、期限溢价、通胀预期、信用利差",
    portrait: "/agents/macro.jpg",
    mark: "M",
  },
  rates_trader: {
    id: "rates_trader",
    title: "美债与跨资产交易员",
    mandate: "把公开表态翻译成曲线、美元、波动率与风险偏好。",
    lens: "价格、期限结构与仓位",
    signal: "2Y／10Y 美债、美元、互换曲线、市场广度",
    portrait: "/agents/rates-trader.jpg",
    mark: "T",
  },
  quant: {
    id: "quant",
    title: "CTA／波动控制量化",
    mandate: "判断价格变化何时跨过趋势与波动率模型的仓位阈值。",
    lens: "机械资金的反馈速度",
    signal: "实现波动率、多窗口趋势、跨资产相关性",
    portrait: "/agents/quant.jpg",
    mark: "Σ",
  },
  cfo: {
    id: "cfo",
    title: "企业 CFO／资本开支决策者",
    mandate: "把叙事还原为订单、资本成本、回报率与自由现金流。",
    lens: "投入回报与融资约束",
    signal: "订单、利用率、资本开支、自由现金流、融资成本",
    portrait: "/agents/cfo.jpg",
    mark: "C",
  },
  data_operator: {
    id: "data_operator",
    title: "数据中心运营负责人",
    mandate: "检验预算能否穿过设备、场地、施工与交付瓶颈。",
    lens: "建设节奏与现实摩擦",
    signal: "上架周期、设备交期、机柜利用率、并网进度",
    portrait: "/agents/data-operator.jpg",
    mark: "O",
  },
  grid: {
    id: "grid",
    title: "电网与能源采购负责人",
    mandate: "区分负荷申请、签约电力与真正可交付容量。",
    lens: "电力容量、并网与区域约束",
    signal: "接入排队、变压器交期、PPA、节点电价",
    portrait: "/agents/grid-engineer.jpg",
    mark: "G",
  },
  farmer: {
    id: "farmer",
    title: "农场经营者",
    mandate: "从经营贷、土地、能源、化肥与农产品价差检验政策后果。",
    lens: "实体融资与投入品成本",
    signal: "农业贷款利率、柴油与化肥、作物价格、土地现金流",
    portrait: "/agents/farmer.jpg",
    mark: "农",
  },
  worker: {
    id: "worker",
    title: "劳动者／消费者代表",
    mandate: "追踪政策与行情的成本最终由谁承担。",
    lens: "就业、实际收入与生活成本",
    signal: "实际工资、招聘、住房、食品与信贷可得性",
    portrait: "/agents/worker.jpg",
    mark: "民",
  },
  political: {
    id: "political",
    title: "政治战略与任命观察员",
    mandate: "区分个人偏好、政治联盟、制度权限与委员会票数。",
    lens: "人事、授权与政策联盟",
    signal: "提名程序、公开讲话、委员票型、国会与白宫约束",
    portrait: "/agents/political-strategist.jpg",
    mark: "策",
  },
  regulator: {
    id: "regulator",
    title: "监管与法律执行者",
    mandate: "检验政策意图是否拥有法定权限、细则与执行容量。",
    lens: "法律边界与实施时间线",
    signal: "规则文本、诉讼、细则、执法资源、先例",
    portrait: "/agents/regulator.jpg",
    mark: "法",
  },
  systems: {
    id: "systems",
    title: "系统工程师",
    mandate: "把目标拆成接口、边界条件与可测量要求。",
    lens: "系统耦合与性能预算",
    signal: "需求、接口、工况覆盖、性能与资源预算",
    portrait: "/agents/systems-engineer.jpg",
    mark: "S",
  },
  reliability: {
    id: "reliability",
    title: "可靠性与安全工程师",
    mandate: "优先寻找平均值掩盖的失效模式与安全余量。",
    lens: "退化、极端工况与冗余",
    signal: "失效模式、寿命数据、异常点、冗余与恢复时间",
    portrait: "/agents/reliability-engineer.jpg",
    mark: "R",
  },
  test: {
    id: "test",
    title: "试验与证据负责人",
    mandate: "判断证据能否重复、隔离变量并覆盖边界样本。",
    lens: "测量、实验设计与误差",
    signal: "重复性、误差带、样本覆盖、对照与复现实验",
    portrait: "/agents/test-lead.jpg",
    mark: "E",
  },
  procurement: {
    id: "procurement",
    title: "采购与财务负责人",
    mandate: "约束全生命周期成本、供应风险与交付条件。",
    lens: "成本、供应与回收期",
    signal: "单价、交期、维护成本、供应集中度、退出成本",
    portrait: "/agents/procurement.jpg",
    mark: "F",
  },
  skeptic: {
    id: "skeptic",
    title: "反方研究员",
    mandate: "寻找不可证伪陈述、基准率遗漏与替代解释。",
    lens: "反证、估值与证据质量",
    signal: "预期差、反例、缺失数据、替代模型、基准率",
    portrait: "/agents/skeptic.jpg",
    mark: "?",
  },
  integrator: {
    id: "integrator",
    title: "会议决策主席",
    mandate: "统一事实口径，把分歧转成条件情景与复审点。",
    lens: "概率、赔率与失效条件",
    signal: "情景权重、相关风险、触发器、下一验证事件",
    portrait: "/agents/integrator.jpg",
    mark: "I",
  },
};

function detectTopic(topic: string) {
  const text = topic.toLowerCase();
  return {
    fed: /美联储|fomc|fed|降息|加息|利率|通胀|货币政策/.test(text),
    fedPolitics: /沃什|warsh|鲍威尔|powell|特朗普|trump|主席|提名|任命/.test(text),
    market: /市场|股票|指数|美股|债券|收益率|美元|行情|估值|交易|反弹|下跌/.test(text),
    mechanical: /cta|量化|熔断|机械抛售|波动控制|止损/.test(text),
    ai: /ai|人工智能|算力|芯片|数据中心|电力|微软|meta|云|服务器|散热/.test(text),
    company: /财报|电话会议|公司|订单|营收|利润|资本开支|capex/.test(text),
    agriculture: /农业|农场|粮食|作物|化肥|农产品|农民/.test(text),
    policy: /政策|监管|法律|税|关税|补贴|就业|消费者|公共/.test(text),
    engineering: /工程|试验|仿真|效率|温度|压损|产品|可靠性|故障|设计/.test(text),
  };
}

export function selectPanel(topic: string): { roles: Role[]; profile: TopicProfile } {
  const flags = detectTopic(topic);
  const candidates: Role[] = [];
  const seen = new Set<string>();
  const add = (id: keyof typeof catalog, reason: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    candidates.push({ ...catalog[id], selectionReason: reason });
  };

  if (flags.engineering) {
    add("systems", "议题涉及工程边界、系统耦合或性能目标");
    add("reliability", "需要覆盖失效模式、极端工况和安全余量");
    add("data_operator", "需要一线执行者检验方案能否落地");
    add("test", "需要用可重复试验区分机制与偶然结果");
    add("procurement", "成本、供应和生命周期约束会改变最优方案");
  }

  if (flags.fed || flags.market) {
    add("macro", flags.fed ? "议题涉及央行反应函数与金融条件" : "需要解释增长、通胀与风险资产的共同定价");
    add("rates_trader", "需要把叙事翻译成利率曲线、美元和跨资产价格");
  }

  if (flags.fedPolitics) {
    add("political", "议题涉及主席人选、政治联盟和制度权限");
  }

  if (flags.mechanical) {
    add("quant", "议题明确涉及 CTA、趋势、波动率或机械仓位反馈");
  }

  if (flags.ai || flags.company) {
    add("cfo", "需要检验需求叙事能否变成资本回报与自由现金流");
  }

  if (flags.ai) {
    add("data_operator", "AI 基建需要穿过设备、建设和交付约束");
    add("grid", "算力扩张受并网、电力容量和能源采购约束");
  }

  if (flags.fed || flags.agriculture) {
    add("farmer", flags.agriculture ? "农业是议题的直接经营主体" : "需要用实体经营贷和投入品成本检验货币政策传导");
  }

  if (flags.policy) {
    add("regulator", "政策效果取决于法定权限、细则和执行容量");
    add("worker", "需要追踪成本、就业和生活价格的最终承担者");
  }

  if (!candidates.length) {
    add("systems", "作为领域专家先固定问题边界和可观察事实");
    add("quant", "作为机制专家拆解因果链与替代模型");
    add("data_operator", "作为一线操作者检验现实摩擦");
    add("worker", "作为直接受影响者说明成本和激励分布");
    add("test", "把观点转换为可复核的证据要求");
  }

  add("skeptic", "每轮必须保留独立反方，寻找反例与不可证伪陈述");
  add("integrator", "每轮必须有人统一事实口径并形成条件决策");

  const core = candidates.filter((role) => !["skeptic", "integrator"].includes(role.id));
  const roles = [
    ...core.slice(0, 6),
    { ...catalog.skeptic, selectionReason: "负责攻击最脆弱的假设与证据链" },
    { ...catalog.integrator, selectionReason: "负责把争议转成情景、触发器与失效条件" },
  ];

  const tags = [
    flags.fed && "央行政策",
    flags.fedPolitics && "政治任命",
    flags.market && "市场定价",
    flags.mechanical && "机械仓位",
    flags.ai && "AI 基建",
    flags.company && "公司基本面",
    flags.agriculture && "农业实体",
    flags.policy && "公共政策",
    flags.engineering && "工程系统",
  ].filter(Boolean) as string[];

  const axes = [
    flags.fed && "短期金融条件 vs 长期通胀信誉",
    flags.fedPolitics && "个人偏好 vs FOMC 制度约束",
    flags.market && "基本面兑现 vs 仓位与流动性",
    flags.ai && "资本开支需求 vs 电力与交付瓶颈",
    flags.policy && "政策目标 vs 执行与分配后果",
    flags.engineering && "平均性能 vs 边界失效与生命周期成本",
  ].filter(Boolean).slice(0, 4) as string[];

  if (!axes.length) {
    axes.push("理论机制 vs 现实执行", "短期结果 vs 长期可持续性", "共同收益 vs 成本分配");
  }

  const evidenceItems: Array<[string, string, string]> = [];
  if (flags.fed) evidenceItems.push(["决议、点阵图与委员讲话", "一级来源", "区分个人表态、委员会共识和实际政策路径"]);
  if (flags.market) evidenceItems.push(["利率、美元、指数与市场广度", "直接数据", "统一交易时段，分开价格冲击与持续趋势"]);
  if (flags.ai || flags.company) evidenceItems.push(["财报、电话会议与资本开支", "一级来源", "核对订单、利用率、现金流和融资成本"]);
  if (flags.ai) evidenceItems.push(["设备交付、并网与能源合同", "运营证据", "预算只有穿过建设瓶颈才成为收入"]);
  if (flags.fed || flags.agriculture) evidenceItems.push(["经营贷与农业投入品价差", "实体数据", "检验货币政策是否真正传导到生产端"]);
  if (flags.policy) evidenceItems.push(["法规文本、预算与执行细则", "一级来源", "区分政策口号、授权边界和落地节奏"]);
  if (flags.engineering) evidenceItems.push(["原始试验、误差带与边界样本", "直接证据", "平均值不能替代失效区域和重复性"]);
  evidenceItems.push(["反例与缺失证据登记", "审计项", "没有数据的角色观点不得升级为事实"]);

  const verdict = flags.fedPolitics
    ? "主席候选人的商业偏好或政治站队不能直接推出 FOMC 决议；真正的路径要同时经过委员会票数、通胀与就业数据、金融条件以及市场的提前定价。"
    : flags.ai && flags.market
      ? "AI 基建行情必须拆成四段验证：仓位修复、订单上修、交付兑现和电力容量。价格先行可以成立，但不能自动证明中期基本面已经确认。"
      : flags.engineering
        ? "工程结论只有在边界条件、重复性、失效模式和生命周期成本同时可接受时才成立；单一平均指标不能直接支持方案定型。"
        : "本轮不追求表面一致，而是把方向、幅度、时点和承担者拆开，并为每条判断绑定可观察的证伪条件。";

  const commonGround = [
    "任何结论都必须先固定时间窗口，不能把单日冲击当成中期确认。",
    flags.ai ? "需求、供给容量与价格受益必须分开；不是所有环节同步兑现。" : "机制成立不等于执行已经发生，必须找到中间变量。",
    "角色可以保留方向判断，但必须公开什么结果会迫使自己降级或撤回。",
  ];

  const disputes = [
    flags.market ? "当前变化主要来自预期与仓位，还是已经得到盈利和现金流支持。" : "当前证据能否从相关性升级为因果判断。",
    flags.fed ? "政策信誉的长期收益是否值得承受短期融资与就业压力。" : "短期优化是否会把风险推迟到系统边界。",
    flags.ai ? "电力和交付瓶颈究竟限制总量，还是反而提高稀缺环节的议价权。" : "成本由谁承担，以及是否存在被忽略的替代路径。",
  ];

  const nextTests = [
    evidenceItems[0]?.[0] ?? "一级资料",
    evidenceItems[1]?.[0] ?? "直接结果数据",
    roles.find((role) => ["farmer", "worker", "data_operator"].includes(role.id))?.signal ?? "一线执行指标",
    "反方提出的失效条件是否被触发",
  ];

  const scenarios = flags.fedPolitics
    ? {
        base: {
          title: "制度约束下渐进偏移",
          summary: "公开立场先改变预期，但实际决议仍受委员会票数、数据与金融条件约束。",
          trigger: "委员表态、点阵图与短端利率出现同向但有限的变化",
          invalid: "个人讲话没有获得票型和数据支持，市场预期随后回撤",
        },
        upside: {
          title: "政策联盟快速成形",
          summary: "任命、数据与委员联盟同向，使市场提前定价更明确的政策路径。",
          trigger: "确认程序、核心委员和通胀就业数据同时支持同一方向",
          invalid: "委员会公开分裂，长端期限溢价抵消短端宽松预期",
        },
        downside: {
          title: "政治信号反噬信誉",
          summary: "市场把站队理解为央行独立性或通胀信誉受损，风险资产与长债同时承压。",
          trigger: "长端利率、通胀预期与美元出现不利共振",
          invalid: "金融条件稳定，决议文本重新锚定数据依赖与委员会共识",
        },
      }
    : flags.ai && flags.market
      ? {
          base: {
            title: "扩散延续，但兑现分化",
            summary: "价格广度改善，订单、交付与电力容量仅在部分环节同步。",
            trigger: "广度、订单、交付三者至少两项确认",
            invalid: "领涨重新收缩且融资条件恶化",
          },
          upside: {
            title: "盈利接棒仓位修复",
            summary: "资本开支与现金流口径共同上修，行情由估值转向兑现。",
            trigger: "盈利修正扩散至电力、网络、散热等配套环节",
            invalid: "只有价格加速，经营指标和交付节奏没有变化",
          },
          downside: {
            title: "流动性反弹失败",
            summary: "利率和波动率重新压制高久期资产，机械卖出放大回撤。",
            trigger: "跨资产风险同时恶化，板块广度收缩",
            invalid: "回撤中相对强度、订单与交付信号仍然稳定",
          },
        }
      : flags.engineering
        ? {
            base: {
              title: "边界内达到验收线",
              summary: "方案在主要工况改善，但极端工况与生命周期成本仍需补证。",
              trigger: "重复试验通过且误差带不跨越验收边界",
              invalid: "换工况、换样本或重复测试后收益消失",
            },
            upside: {
              title: "性能与可靠性同时改善",
              summary: "优化没有转移风险，并获得成本、交付和维护侧确认。",
              trigger: "性能、失效模式与全生命周期成本同步改善",
              invalid: "收益依赖单一边界条件或不可交付的部件与工艺",
            },
            downside: {
              title: "平均值掩盖局部失效",
              summary: "总体指标变好，但边界区域、退化或供应约束导致方案不可用。",
              trigger: "极端样本、寿命测试或交付条件暴露单点失败",
              invalid: "失效可稳定复现地被冗余、控制或维护策略覆盖",
            },
          }
        : {
            base: {
              title: "主机制部分成立",
              summary: "方向得到部分证据支持，但幅度、时间与承担者仍有分歧。",
              trigger: nextTests.slice(0, 2).join("；"),
              invalid: disputes[0],
            },
            upside: {
              title: "证据链向结果端扩散",
              summary: "中间变量与直接结果连续确认，原判断可以提高置信度。",
              trigger: commonGround[1],
              invalid: "只有叙事或单点结果变化，执行指标没有跟随",
            },
            downside: {
              title: "替代解释占优",
              summary: "反例或执行摩擦破坏原因果链，结论需要降级或撤回。",
              trigger: disputes[1],
              invalid: "反方条件未触发，且多个独立证据源持续确认",
            },
          };

  return {
    roles,
    profile: {
      tags: tags.length ? tags : ["通用系统议题"],
      axes,
      panelReason: `识别到 ${tags.length ? tags.join("、") : "通用系统"}；从 ${Object.keys(catalog).length} 个候选角色中命中 ${core.length} 个主题视角，去重并保留至多 6 个主题席，另设独立反方与会议主席，共 ${roles.length} 席。`,
      evidenceItems: evidenceItems.slice(0, 5),
      verdict,
      commonGround,
      disputes,
      nextTests,
      scenarios,
    },
  };
}

function openingStatement(role: Role, topic: string) {
  const prefix = `针对“${topic}”`;
  const statements: Record<string, string> = {
    macro: `${prefix}，我先区分政策目标、工具和期限。个人偏好只有在通胀、就业与金融条件允许时才会进入委员会决议；我会用${role.signal}判断口号是否真的改变反应函数。`,
    rates_trader: `${prefix}，交易层不等待叙事完整才行动。我要观察曲线与美元是否同向确认，并区分一次预期重定价、空头回补和能够持续数周的风险预算扩张。`,
    quant: `${prefix}，不存在全市场统一的“CTA 强平点”。不同窗口的趋势、波动率目标和相关性会分批改变仓位；只有${role.signal}共同恶化，机械卖盘才可能自我强化。`,
    cfo: `${prefix}，需求只有在订单转成收入、利用率提高且资本回报持续高于融资成本时才算兑现。价格上涨不能替代${role.signal}。`,
    data_operator: `${prefix}，预算不是已交付机架。设备、场地、施工、网络和并网任一环节延迟，资本开支都会停留在计划表而不是收入表。`,
    grid: `${prefix}，负荷申请、签署意向与可交付电力是三件事。我更看重${role.signal}，因为电力节点约束会决定项目落在哪、何时上线以及谁拥有议价权。`,
    farmer: `${prefix}，我不会从纳指涨跌判断政策好坏。农场现金流经过经营贷、土地租金、柴油、化肥和作物售价传导；如果融资成本下降却投入品价差恶化，实体端未必受益。`,
    worker: `${prefix}，我要问收益和成本最后落到谁身上。就业数量、实际工资、住房与食品价格可能给出互相矛盾的答案，不能只用总量增长代表家庭处境。`,
    political: `${prefix}，公开站队不等于制度控制。候选人的联盟、确认程序、委员票型和声誉成本共同约束行动；我会区分“想做什么”“能做什么”和“何时敢做”。`,
    regulator: `${prefix}，政策意图必须穿过授权、细则、预算和执法。若缺少可执行文本，市场反应只能算预期，不能算已经发生的制度变化。`,
    systems: `${prefix}，先固定输入、边界和验收目标。若问题没有统一工况和单位，后面的优化、比较与平均值都可能是在回答不同问题。`,
    reliability: `${prefix}，平均结果最容易掩盖风险。我优先寻找极端工况、退化路径和单点失效，并要求方案说明失败后如何恢复。`,
    test: `${prefix}，我只接受能重复、能隔离变量、能给出误差带的证据。漂亮曲线若没有对照和边界样本，只能支持假设，不能支持定论。`,
    procurement: `${prefix}，技术上可行不等于商业上可交付。单价、交期、供应集中度、维护与退出成本会决定方案能否规模化。`,
    skeptic: `${prefix}，我先登记三个常见误判：把相关性当因果、把方向正确当幅度正确、把未触发条件当预测命中。任何角色都要给出会推翻自己的结果。`,
    integrator: `${prefix}，我不会用多数投票制造共识。本轮将分别判断方向、幅度、时点和承担者，并把分歧写成可监控的条件分支。`,
  };
  return statements[role.id] ?? `${prefix}，我从${role.lens}出发，要求用${role.signal}验证判断，而不是用角色头衔替代证据。`;
}

function challengeStatement(challenger: Role, target: Role) {
  if (challenger.id === "skeptic") {
    return `我质询${target.title}：你的因果链中，哪一个中间变量目前仍没有直接证据？请明确区分方向、幅度与时间，并给出一个会推翻原判断的观测结果。`;
  }
  if (["farmer", "worker", "data_operator"].includes(challenger.id)) {
    return `我质询${target.title}：你的结论停留在政策或价格层，但真实传导必须经过${challenger.lens}。如果${challenger.signal}没有改善，谁来承担这段缺口？`;
  }
  return `我质询${target.title}：你使用的证据能否排除替代解释？若${challenger.signal}与结论背离，你会先修改机制、幅度还是时间窗口？`;
}

function concessionFor(role: Role) {
  const concessions: Record<string, string> = {
    macro: "让步：政策反应函数可以解释方向，但不能单独确定交易时点和市场幅度。",
    rates_trader: "让步：价格领先于基本面，并不意味着价格最终一定正确。",
    quant: "让步：模型阈值是分布而不是单点，不能包装成全市场统一强平线。",
    cfo: "修订：预算和订单不等于现金流，必须加入交付与融资成本的过滤。",
    data_operator: "修订：供给瓶颈既可能延后收入，也可能提高稀缺资产的议价权。",
    grid: "让步：电力约束限制总量，但不同区域和合同结构下受益者并不相同。",
    farmer: "让步：实体端承压不必然立即压低资产价格，两条时间线可以暂时分叉。",
    worker: "让步：分配结果不能只靠总量数据判断，需要区分收入组和地区。",
    political: "让步：政治意图能够改变预期，但不能绕过票数、法律和信誉约束。",
    regulator: "让步：正式规则落地前，预期本身也可能先改变企业行为和资产价格。",
    systems: "修订：统一边界条件后，仍需允许不同目标函数得出不同最优解。",
    reliability: "让步：极端失效不能无限压倒成本，需要和发生概率及恢复能力共同评估。",
    test: "让步：证据不完美时仍可做条件决策，但必须降低置信度并保留复审点。",
    procurement: "修订：最低采购价不等于最低生命周期成本，也不等于最低交付风险。",
  };
  return concessions[role.id] ?? "让步：原结论需要降级为条件判断，不能继续使用无边界的确定语气。";
}

export function buildTurns(topic: string, roles: Role[], profile: TopicProfile): Turn[] {
  const turns: Turn[] = roles.map((role, index) => ({
    id: `O${index + 1}`,
    stage: "opening",
    roleId: role.id,
    text: openingStatement(role, topic),
  }));

  const skeptic = roles.find((role) => role.id === "skeptic") ?? roles[roles.length - 2];
  const integrator = roles.find((role) => role.id === "integrator") ?? roles[roles.length - 1];
  const affected = roles.find((role) => ["farmer", "worker", "data_operator"].includes(role.id));
  const mechanism = roles.find((role) => ["quant", "rates_trader", "systems", "test"].includes(role.id));
  const targets = roles.filter((role) => !["skeptic", "integrator"].includes(role.id));
  const challengePairs = [
    [skeptic, targets[0]],
    [affected ?? targets[2] ?? skeptic, targets[1] ?? targets[0]],
    [mechanism ?? targets[1] ?? skeptic, targets[3] ?? targets[0]],
  ].filter(([challenger, target]) => challenger && target && challenger.id !== target.id) as Array<[Role, Role]>;

  challengePairs.forEach(([challenger, target], index) => {
    turns.push({
      id: `C${index + 1}`,
      stage: "challenge",
      roleId: challenger.id,
      replyTo: target.id,
      text: challengeStatement(challenger, target),
    });
  });

  challengePairs.forEach(([, target], index) => {
    turns.push({
      id: `R${index + 1}`,
      stage: "rebuttal",
      roleId: target.id,
      replyTo: challengePairs[index][0].id,
      text: `回应质询：我保留从${target.lens}出发的核心机制，但把原判断降级为条件结论。下一步必须等待${target.signal}与议题方向同时确认，否则只算解释，不算验证。`,
      concession: concessionFor(target),
    });
  });

  turns.push({
    id: "S1",
    stage: "convergence",
    roleId: integrator.id,
    text: `${profile.verdict} 当前共识有三项：${profile.commonGround.join("；")} 这不是投票结果，而是所有席位都必须接受的证据门槛。`,
  });
  turns.push({
    id: "S2",
    stage: "convergence",
    roleId: skeptic.id,
    replyTo: integrator.id,
    text: `我保留未决意见：${profile.disputes.join("；")} 在${profile.nextTests.join("、")}出现前，基准情景可以提高权重，但不能伪装成已经证实的单一路径。`,
  });

  return turns;
}
