/**
 * ai-credits · OpenCode Go 官方额度与单价快照
 * ============================================================================
 * 来源：https://opencode.ai/inference/go/v1/models （**公开端点，不用鉴权**）
 * 文档：https://opencode.ai/docs/console/go
 * 核对日期：2026-11-27
 *
 * 为什么要有这份表 —— 官方文档把「额度池」的口径写得很明确：
 *
 *   「Each model's monthly limit shows how much usage your plan covers if you
 *     use only that model over the month. For example, **$1.50 of usage on a
 *     model with a $15 limit uses 10%** of your monthly allowance. So does $6
 *     on a model with a $60 limit.」
 *
 * 也就是说：**各模型的额度不是各自独立的钱包，而是同一个「月度额度池」的百分比刻度**。
 * 用掉 $1.5 / $15 额度 = 吃掉 10% 的池子；用掉 $6 / $60 额度 = 同样 10%。
 * 所以折算金额 = 基础价 × Σ(该模型用掉的美元 / 该模型的月度额度)，总额封顶在基础价。
 *
 * 三个档位（官方价）：
 *   Go        $10/月
 *   Go Plus   $40/月
 *   Go Teams  $20/人/月（最少 2 人），每个模型的额度比 Go 高 $5
 *
 * ⚠ 单价是**这家的官方标价**（per 1M tokens），不是 DeepSeek/月之暗面等原厂的价。
 *   拿原厂价去折 Go 的用量会算错 —— 这也是 2.7.2 之前的估算偏差来源。
 *
 * ⚠ `multipliers`：部分模型有分时倍率。官方端点原文（2026-11-29 核对）：
 *
 *     deepseek-v4.1-flash / deepseek-v4-pro
 *       when.utc_days.in = [mon,tue,wed,thu,fri]
 *       when.any = [{utc_hours 01:00 ≤ h < 04:00}, {utc_hours 06:00 ≤ h < 10:00}]
 *       factor = 2                     → 北京时间 09:00–12:00 / 14:00–18:00 ×2
 *     gemini-4-argon
 *       when.date.gte = 2026-12-01，factor = 2
 *
 *   2.7.9 之前 **只记「有倍率」、算钱时没乘**，于是额度消耗被少算（实测官方账单
 *   与按平价算出的值差 8%~35%，正是峰时段占比）。现在按每条调用自己的时间戳判峰，
 *   峰时那部分额外补 (factor-1)。精确值仍以响应里的 `opencode.allowance` 为准
 *   （官方每个响应都报这次请求吃掉多少额度），这里给的是可复算的近似。
 */

export const OPENCODE_GO_SNAPSHOT_AT = '2026-11-27'
export const OPENCODE_GO_SOURCE = 'https://opencode.ai/inference/go/v1/models'
export const OPENCODE_GO_DOC = 'https://opencode.ai/docs/console/go'

/** 三个档位的月费（美元）与该档在 monthly_usage 里的键 */
export const OPENCODE_GO_TIERS = [
  { id: 'go', label: 'Go', priceUSD: 10, key: 'go' },
  { id: 'go-plus', label: 'Go Plus', priceUSD: 40, key: 'go-plus' },
  { id: 'go-teams', label: 'Go Teams', priceUSD: 20, key: 'go-teams', note: '每人每月，最少 2 人' },
]

/**
 * 模型 id → { 各档月度额度（美元）, 官方单价（美元 / 1M tokens） }
 * `free: true` 的是限时免费模型（没有月度额度，不占池子）。
 * `peakFactor` 有值表示存在分时倍率（这里记官方给的工作日倍率）。
 */
export const OPENCODE_GO_MODELS = {
  'glm-5.3': { limits: { go: 200, 'go-plus': 400, 'go-teams': 205 }, input: 1.4, output: 4.4 },
  'deepseek-v4.1-flash': {
    limits: { go: 100, 'go-plus': 200, 'go-teams': 105 }, input: 0.15, output: 0.6, cacheRead: 0.003,
    peakFactor: 2,
    peak: { factor: 2, utcDays: [1, 2, 3, 4, 5], ranges: [[1, 4], [6, 10]] },
  },
  'minimax-m3': { limits: { go: 60, 'go-plus': 180, 'go-teams': 65 }, input: 0.3, output: 1.2 },
  'mimo-v2.6-flash': { limits: { go: 60, 'go-plus': 120, 'go-teams': 65 }, input: 0.14, output: 0.28 },
  'qwen3.7-plus': { limits: { go: 60, 'go-plus': 180, 'go-teams': 65 }, input: 0.4, output: 1.6 },
  'kimi-k2.7-code': { limits: { go: 60, 'go-plus': 180, 'go-teams': 65 }, input: 0.95, output: 4 },
  hy3: { limits: { go: 60, 'go-plus': 240, 'go-teams': 65 }, input: 0.14, output: 0.58 },
  'kimi-k3.1-pro': { limits: { go: 60, 'go-plus': 120, 'go-teams': 65 }, input: 2, output: 10 },
  'glm-5.3-flash': { limits: { go: 60, 'go-plus': 180, 'go-teams': 65 }, input: 0.15, output: 0.5 },
  'muse-spark-1.3-contributor': { limits: { go: 60, 'go-plus': 120, 'go-teams': 65 }, input: 0.1, output: 0.2 },
  'muse-spark-1.2-contributor': { limits: { go: 60, 'go-plus': 120, 'go-teams': 65 }, input: 0.1, output: 0.2 },
  'longcat-2.5': { limits: { go: 60, 'go-plus': 240, 'go-teams': 65 }, input: 0.3, output: 1.2 },
  hy4: { limits: { go: 60, 'go-plus': 240, 'go-teams': 65 }, input: 0.834, output: 2.501 },
  'gemini-4-argon': {
    limits: { go: 30, 'go-plus': 120, 'go-teams': 35 }, input: 2, output: 10,
    peakFactor: 2,
    // 官方原文是 when.date.gte = 2026-12-01 ×2 —— 从这天起整天都按峰时价
    peak: { factor: 2, fromDate: '2026-12-01' },
  },
  'hy4-preview': { limits: { go: 30, 'go-plus': 120, 'go-teams': 35 }, input: 0.834, output: 2.501 },
  'qwen3.8-flash': { limits: { go: 30, 'go-plus': 90, 'go-teams': 35 }, input: 0.15, output: 0.47 },
  'minimax-m3.1-flash': { limits: { go: 20, 'go-plus': 80, 'go-teams': 25 }, input: 0.15, output: 0.6 },
  'qwen4-max': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 1.5, output: 4.5 },
  'qwen3.8-max': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 2, output: 6 },
  'step-5-preview': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 1, output: 2.7 },
  'grok-4.7': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 2, output: 6 },
  'mimo-v2.6-pro': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 0.435, output: 0.87 },
  'kimi-k3': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 3, output: 15 },
  'claude-haiku-5-5': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 0.1, output: 0.5 },
  'gpt-6-luna': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 0.1, output: 0.5 },
  'gpt-5.6-luna': { limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 0.2, output: 1.2 },
  'deepseek-v4-pro': {
    limits: { go: 15, 'go-plus': 60, 'go-teams': 20 }, input: 0.66, output: 1.98,
    peakFactor: 2,
    peak: { factor: 2, utcDays: [1, 2, 3, 4, 5], ranges: [[1, 4], [6, 10]] },
  },
  // 决策 / 向量模型：按标价计费、没有 Go 折扣，月度额度就等于你付的钱
  'text-embedding-3-small': { limits: { go: 10, 'go-plus': 40, 'go-teams': 15 }, input: 0.02, output: 0 },
  'gpt-6-luna-decision': { limits: { go: 10, 'go-plus': 40, 'go-teams': 15 }, input: 0.1, output: 0 },
  'gemini-decision-1': { limits: { go: 10, 'go-plus': 40, 'go-teams': 15 }, input: 0.1, output: 0 },
  'jev-1.14': { limits: { go: 10, 'go-plus': 40, 'go-teams': 15 }, input: 0.042, output: 0 },
  'qwen3-embedding-8b': { limits: { go: 10, 'go-plus': 40, 'go-teams': 15 }, input: 0.01, output: 0 },
  'gemini-embedding-2': { limits: { go: 10, 'go-plus': 40, 'go-teams': 15 }, input: 0.2, output: 0 },
  // 限时免费：没有月度额度，不占池子
  'beam-free': { free: true, input: 0, output: 0 },
  'hy4-flash-free': { free: true, input: 0, output: 0 },
  'iceman-contributor-free': { free: true, input: 0, output: 0 },
  'hungerg-free': { free: true, input: 0, output: 0 },
}

/**
 * 模型 id 归一：DSH 侧的 id 可能带日期后缀 / 大小写差异
 * （deepseek-v4.1-flash-261017、DeepSeek-V4.1-Flash）。
 */
export function normalizeGoModel(id) {
  if (typeof id !== 'string' || id === '') return null
  let s = id.trim().toLowerCase()
  const at = s.lastIndexOf('/')
  if (at >= 0) s = s.slice(at + 1) // opencode-go/kimi-k3 → kimi-k3
  const table = currentGoModels()
  if (table[s]) return s
  // 去掉尾部的日期 / 版本后缀再试：-261017 / -1017 / -20261017
  const trimmed = s.replace(/-\d{4,8}$/, '')
  if (table[trimmed]) return trimmed
  return null
}

/* ============================================================================
 * 分时倍率（2.7.9）—— 官方 cost.multipliers 落到可判定的形状
 *
 * 归一成 { factor, utcDays:[0..6]|null, ranges:[[gte,lt),…]|null, fromDate, unknown }
 * 判定不出来的形状（官方换写法了）保留 factor 但标 unknown ——
 * 宁可让界面提示「这模型有倍率但条件认不出」，也不静默按 1× 少算钱。
 * ==========================================================================*/

const UTC_DAY = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }

/** '01:30' → 1.5（UTC 小时，带分钟） */
function hourOfDay(s) {
  const m = typeof s === 'string' ? /^(\d{1,2}):(\d{2})$/.exec(s) : null
  return m === null ? null : Number(m[1]) + Number(m[2]) / 60
}

/**
 * 官方 `cost.multipliers` → 可判定结构。
 * @param {Array} list 官方原文
 * @returns {{factor:number, utcDays:number[]|null, ranges:Array<[number,number]>|null, fromDate:string|null, unknown:boolean}|null}
 */
export function parseGoMultipliers(list) {
  if (!Array.isArray(list) || list.length === 0) return null
  let factor = null
  let utcDays = null
  let ranges = null
  let fromDate = null
  let unknown = false
  for (const m of list) {
    if (!m || typeof m.factor !== 'number' || m.factor <= 1) continue
    factor = factor === null ? m.factor : Math.max(factor, m.factor)
    const when = m.when && typeof m.when === 'object' ? m.when : {}
    if (when.utc_days && Array.isArray(when.utc_days.in)) {
      const days = when.utc_days.in
        .map((d) => UTC_DAY[String(d).trim().toLowerCase()])
        .filter((d) => typeof d === 'number')
      if (days.length > 0) utcDays = [...new Set([...(utcDays || []), ...days])].sort((a, b) => a - b)
    }
    if (Array.isArray(when.any)) {
      for (const group of when.any) {
        const conds = group && Array.isArray(group.all) ? group.all : []
        let gte = null
        let lt = null
        for (const c of conds) {
          if (!c || !c.utc_hours) continue
          if (typeof c.utc_hours.gte === 'string') gte = hourOfDay(c.utc_hours.gte)
          if (typeof c.utc_hours.lt === 'string') lt = hourOfDay(c.utc_hours.lt)
        }
        if (gte !== null && lt !== null && lt > gte) ranges = [...(ranges || []), [gte, lt]]
      }
    }
    if (when.date && typeof when.date.gte === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(when.date.gte)) {
      fromDate = fromDate === null || when.date.gte < fromDate ? when.date.gte : fromDate
    }
    const rest = Object.keys(when).filter((k) => k !== 'utc_days' && k !== 'any' && k !== 'date')
    if (rest.length > 0) unknown = true
  }
  if (factor === null) return null
  if (utcDays === null && ranges === null && fromDate === null) unknown = true
  return { factor, utcDays, ranges, fromDate, unknown }
}

/** 这个模型的分时倍率规则；没有返回 null。实时缓存优先 */
export function goPeakRule(modelId) {
  const key = normalizeGoModel(modelId)
  if (key === null) return null
  const row = currentGoModels()[key]
  if (row === undefined) return null
  if (row.peak && typeof row.peak.factor === 'number' && row.peak.factor > 1) return row.peak
  // 只有倍率大小、没有条件（老快照 / 官方换写法）→ 认不出，标 unknown
  if (typeof row.peakFactor === 'number' && row.peakFactor > 1) {
    return { factor: row.peakFactor, utcDays: null, ranges: null, fromDate: null, unknown: true }
  }
  return null
}

/**
 * 这条调用（按它自己的时间戳）是否落在官方倍率时段里。
 * 星期 / 时段都按 **UTC** 算（官方原文就是 utc_days / utc_hours）。
 */
export function isGoPeakAt(modelId, atMs) {
  const rule = goPeakRule(modelId)
  if (rule === null) return false
  const ms = typeof atMs === 'number' && Number.isFinite(atMs) && atMs > 0 ? atMs : null
  if (ms === null) return false
  const d = new Date(ms)
  if (rule.fromDate !== null) {
    const key =
      String(d.getUTCFullYear()) +
      '-' + String(d.getUTCMonth() + 1).padStart(2, '0') +
      '-' + String(d.getUTCDate()).padStart(2, '0')
    if (key < rule.fromDate) return false
  }
  if (Array.isArray(rule.utcDays) && !rule.utcDays.includes(d.getUTCDay())) return false
  if (Array.isArray(rule.ranges) && rule.ranges.length > 0) {
    const h = d.getUTCHours() + d.getUTCMinutes() / 60
    if (!rule.ranges.some(([a, b]) => h >= a && h < b)) return false
  }
  // 到这里还没被否掉：星期对了、时段也对了（或本来就没有时段条件）
  return true
}

/** 倍率时段的人话（界面用）：『UTC 周一~五 01:00–04:00 / 06:00–10:00（北京时间 09:00–12:00 / 14:00–18:00）」 */
export function goPeakNote(rule) {
  if (rule === null || typeof rule !== 'object') return null
  const dayName = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const hm = (v) => String(Math.floor(v)).padStart(2, '0') + ':' + String(Math.round((v % 1) * 60)).padStart(2, '0')
  const parts = []
  if (Array.isArray(rule.ranges) && rule.ranges.length > 0) {
    const utc = rule.ranges.map(([a, b]) => hm(a) + '–' + hm(b)).join(' / ')
    const loc = rule.ranges.map(([a, b]) => hm((a + 8) % 24) + '–' + hm((b + 8) % 24)).join(' / ')
    parts.push('UTC ' + utc, '北京时间 ' + loc)
  }
  if (rule.fromDate !== null && rule.fromDate !== undefined) parts.push(rule.fromDate + ' 起')
  const days = Array.isArray(rule.utcDays) && rule.utcDays.length > 0 && rule.utcDays.length < 7
    ? rule.utcDays.map((d) => dayName[d]).join('、')
    : null
  if (days !== null && Array.isArray(rule.ranges)) parts.unshift(days)
  return parts.length === 0 ? '×' + rule.factor : '×' + rule.factor + '（' + parts.join(' · ') + '）'
}

/** 这个模型在某个档位的月度额度（美元）；免费模型 / 不认识返回 null。实时缓存优先 */
export function goModelLimit(modelId, tier) {
  const key = normalizeGoModel(modelId)
  if (key === null) return null
  const row = currentGoModels()[key]
  if (row === undefined || row.free === true || !row.limits) return null
  const t = tier === 'go-plus' || tier === 'go-teams' ? tier : 'go'
  const v = row.limits[t]
  return typeof v === 'number' && v > 0 ? v : null
}

/** 这个模型的官方单价（美元 / 1M tokens）；不认识返回 null。实时缓存优先 */
export function goModelPrice(modelId) {
  const key = normalizeGoModel(modelId)
  if (key === null) return null
  const row = currentGoModels()[key]
  if (row === undefined || typeof row.input !== 'number') return null
  return {
    input: row.input,
    output: typeof row.output === 'number' ? row.output : 0,
    cacheRead: typeof row.cacheRead === 'number' ? row.cacheRead : null,
    cacheWrite5m: typeof row.cacheWrite5m === 'number' ? row.cacheWrite5m : null,
    cacheWrite12h: typeof row.cacheWrite12h === 'number' ? row.cacheWrite12h : null,
    overrides: Array.isArray(row.overrides) ? row.overrides : null,
    peakFactor: typeof row.peakFactor === 'number' ? row.peakFactor : null,
    peak: goPeakRule(modelId),
    free: row.free === true,
  }
}

/**
 * 按官方单价把 token 折成美元 —— 这是「用掉多少额度」的口径。
 * 有 cacheRead 单价的按缓存价算命中部分，没有就按输入价（保守，不虚低）。
 *
 * 2.7.9 起支持分时倍率：`peakTokens` 传**落在峰时段里**的那部分 token
 * （跟 tokens 同结构，是子集），这部分额外补 (factor-1) 倍的价钱。
 * 不传就等于按平价算（老口径）。
 */
/**
 * 按上下文长度挑单价档位（2.7.25）。
 *
 * 官方 detail=1 里，超过某个上下文长度会整档换价（gpt-6-luna >272k、haiku >100k 等）。
 * 必须**按每次调用**判档 —— 拿窗口内聚合的 token 套一个价会错得很离谱。
 */
export function goPriceTier(modelId, contextTokens) {
  const price = goModelPrice(modelId)
  if (price === null) return null
  let tier = {
    input: price.input,
    output: price.output,
    cacheRead: price.cacheRead,
    cacheWrite5m: price.cacheWrite5m,
    gt: null,
  }
  const ctx = Number(contextTokens)
  if (Array.isArray(price.overrides) && Number.isFinite(ctx)) {
    for (const o of price.overrides) {
      if (!o || typeof o.gt !== 'number') continue
      if (ctx <= o.gt) continue
      tier = {
        input: typeof o.input === 'number' ? o.input : tier.input,
        output: typeof o.output === 'number' ? o.output : tier.output,
        cacheRead: typeof o.cacheRead === 'number' ? o.cacheRead : tier.cacheRead,
        cacheWrite5m: typeof o.cacheWrite5m === 'number' ? o.cacheWrite5m : tier.cacheWrite5m,
        gt: o.gt,
      }
    }
  }
  return tier
}

/**
 * 按官方单价把 token 折成美元 —— 这是「用掉多少额度」的口径。
 *
 * 2.7.25：四段都算（输入 / 输出 / 缓存命中 / 缓存写入），并按 contextTokens 选长上下文档。
 * 不传 contextTokens 时按基础档（老调用方兼容）。
 * peakTokens 传落在峰时段里的子集，这部分额外补 (factor−1) 倍。
 */
export function goUsageUSD(modelId, tokens, peakTokens, contextTokens) {
  const price = goModelPrice(modelId)
  if (price === null || price.free === true) return null
  if (!tokens || typeof tokens !== 'object') return null
  const tier = goPriceTier(modelId, contextTokens)
  if (tier === null || typeof tier.input !== 'number') return null
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0)
  const cachePrice = tier.cacheRead === null || tier.cacheRead === undefined ? tier.input : tier.cacheRead
  const writePrice = typeof tier.cacheWrite5m === 'number' ? tier.cacheWrite5m : 0
  const cacheRead = num(tokens.cacheReadTokens)
  const cacheWrite = num(tokens.cacheWriteTokens)
  const input = num(tokens.inputTokens)
  const output = num(tokens.outputTokens)
  const usdOf = (i, o, c, w) => (i * tier.input + o * tier.output + c * cachePrice + w * writePrice) / 1e6
  let usd = usdOf(input, output, cacheRead, cacheWrite)
  const factor = price.peak && typeof price.peak.factor === 'number' ? price.peak.factor : null
  if (factor !== null && factor > 1 && peakTokens && typeof peakTokens === 'object') {
    const pIn = Math.min(num(peakTokens.inputTokens), input)
    const pOut = Math.min(num(peakTokens.outputTokens), output)
    const pCache = Math.min(num(peakTokens.cacheReadTokens), cacheRead)
    const pWrite = Math.min(num(peakTokens.cacheWriteTokens), cacheWrite)
    usd += usdOf(pIn, pOut, pCache, pWrite) * (factor - 1)
  }
  return Number(usd.toFixed(6))
}

/**
 * 生成额度池配置（给用户一键填进 quotaPools）：
 * 拿这条线路实际有的模型，逐个对上官方额度表。
 * @returns {{ tier, basePrice, pools:Array<{model,quota}>, unmatched:string[], snapshotAt }|null}
 */
export function buildGoPool(modelIds, tier) {
  if (!Array.isArray(modelIds) || modelIds.length === 0) return null
  const t = OPENCODE_GO_TIERS.find((x) => x.id === tier) || OPENCODE_GO_TIERS[0]
  const pools = []
  const unmatched = []
  for (const id of modelIds) {
    const limit = goModelLimit(id, t.id)
    if (limit === null) {
      const key = normalizeGoModel(id)
      // 免费模型不算「对不上」，它本来就不占额度
      const row = key === null ? null : currentGoModels()[key]
      if (key === null || (row && row.free !== true)) unmatched.push(String(id))
      continue
    }
    pools.push({ model: String(id), quota: limit })
  }
  if (pools.length === 0) return null
  return {
    tier: t.id,
    tierLabel: t.label,
    basePrice: t.priceUSD,
    pools,
    unmatched,
    snapshotAt: OPENCODE_GO_SNAPSHOT_AT,
  }
}

/* ============================================================================
 * 实时检索（2.7.3）—— 直接问官方公开端点，快照只当兜底
 *
 * 主人问「opencode 的各个模型额度检索不到相关信息吗」：能检索，端点公开、
 * 不用鉴权。这里照 pricing-sync.js 的规矩做：拉不到 / 解析不出可信结果 →
 * 返回 ok:false 并保留上次成功值，绝不用半截数据覆盖快照。
 * ==========================================================================*/

const MODELS_URL = 'https://opencode.ai/inference/go/v1/models'
const LIVE_CACHE_MS = 6 * 60 * 60 * 1000 // 6 小时，别每次开页面都打人家端点
const LIVE_TIMEOUT_MS = 15000

let liveCache = null

/**
 * 把端点返回的 data[] 解析成与快照同构的表。
 *  sanity：至少 10 个模型、额度都是正数且 < 100000 —— 越界当解析失败。
 */
/**
 * 解析长上下文档位（2.7.25）。
 *
 * 官方 detail=1 的 cost.text 里，input / output 各自挂 overrides，
 * 形状都是 `{ when: { context: { gt: 272000 } }, price, cache? }`。
 * 两个数组的阈值通常一致，按 gt 合并成「上下文超过 X 时的整套单价」。
 */
function parseGoOverrides(cost) {
  const rows = new Map()
  const eat = (list, kind) => {
    if (!Array.isArray(list)) return
    for (const item of list) {
      if (!item || typeof item !== 'object') continue
      const gt = item.when && item.when.context && typeof item.when.context.gt === 'number' ? item.when.context.gt : null
      if (gt === null) continue
      const row = rows.get(gt) || { gt }
      if (kind === 'input') {
        if (typeof item.price === 'number') row.input = item.price
        if (item.cache && typeof item.cache.read === 'number') row.cacheRead = item.cache.read
        if (item.cache && item.cache.write !== undefined) {
          const w = item.cache.write
          row.cacheWrite5m = typeof w === 'number' ? w : w && typeof w['30m'] === 'number' ? w['30m'] : null
          row.cacheWrite12h = w && typeof w['12h'] === 'number' ? w['12h'] : null
        }
      } else if (typeof item.price === 'number') {
        row.output = item.price
      }
      rows.set(gt, row)
    }
  }
  if (cost && cost.input) eat(cost.input.overrides, 'input')
  if (cost && cost.output) eat(cost.output.overrides, 'output')
  const out = [...rows.values()].sort((a, b) => a.gt - b.gt)
  return out.length === 0 ? null : out
}

function extractLive(json) {
  const list = json && Array.isArray(json.data) ? json.data : null
  if (list === null || list.length < 10) return null
  const models = {}
  let withLimits = 0
  for (const row of list) {
    if (!row || typeof row.id !== 'string' || row.id === '') continue
    const id = row.id.trim().toLowerCase()
    const cost = row.cost && row.cost.text ? row.cost.text : {}
    const input = cost.input && typeof cost.input.price === 'number' ? cost.input.price : null
    const output = cost.output && typeof cost.output.price === 'number' ? cost.output.price : 0
    const cacheRead =
      cost.input && cost.input.cache && typeof cost.input.cache.read === 'number' ? cost.input.cache.read : null
    // 缓存写入价（2.7.25）：有的模型直接给数字，有的给 { 30m, 12h }
    const writeRaw = cost.input && cost.input.cache ? cost.input.cache.write : undefined
    const cacheWrite5m =
      typeof writeRaw === 'number' ? writeRaw : writeRaw && typeof writeRaw['30m'] === 'number' ? writeRaw['30m'] : null
    const cacheWrite12h =
      writeRaw && typeof writeRaw['12h'] === 'number' ? writeRaw['12h'] : null
    // 长上下文价（2.7.25）：cost.text.input.overrides / output.overrides，按上下文阈值切换
    const overrides = parseGoOverrides(cost)
    // 分时倍率（2.7.9）：官方把它挂在 cost.multipliers（cost.text 的兄弟节点，
    // 不是 cost.text 里面）—— 拿错层级就永远解析出 null、静默按 1× 算。
    const peak = parseGoMultipliers(row.cost && row.cost.multipliers)
    const peakFactor = peak === null ? null : peak.factor
    const mu = row.go && row.go.monthly_usage ? row.go.monthly_usage : null
    if (mu && typeof mu.go === 'number') {
      const limits = {}
      for (const key of ['go', 'go-plus', 'go-teams']) {
        const v = mu[key]
        if (typeof v === 'number' && v > 0 && v < 100000) limits[key] = v
      }
      if (limits.go !== undefined) {
        models[id] = { limits, input, output, cacheRead, cacheWrite5m, cacheWrite12h, overrides, peakFactor, peak, name: typeof row.name === 'string' ? row.name : null }
        withLimits += 1
        continue
      }
    }
    // 没有 monthly_usage 的：免费模型（单价 0）或决策/向量以外的新类型
    if (input === 0 && output === 0) {
      models[id] = { free: true, input: 0, output: 0, name: typeof row.name === 'string' ? row.name : null }
    } else if (input !== null) {
      // 有价但没额度信息：只记价，额度当未知（界面标「官方表没给额度」）
      models[id] = { limits: null, input, output, cacheRead, cacheWrite5m, cacheWrite12h, overrides, peakFactor, peak, name: typeof row.name === 'string' ? row.name : null }
    }
  }
  if (withLimits < 10) return null
  return models
}

/**
 * 实时拉官方模型表。失败保留上次成功值（stale），再不行退回快照。
 * @returns {{ ok, at, source:'live'|'snapshot', models, count, error? }}
 */
export async function fetchGoModels({ force = false } = {}) {
  const now = Date.now()
  if (!force && liveCache !== null && now - liveCache.atMs < LIVE_CACHE_MS) {
    return { ...liveCache.value, cached: true }
  }
  let json
  let lastError = null
  // detail=1 才带长上下文档位与缓存写入价（2.7.25）；拿不到再退回基础端点
  for (const url of [MODELS_URL + (MODELS_URL.includes('?') ? '&detail=1' : '?detail=1'), MODELS_URL]) {
    try {
      const response = await fetch(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(LIVE_TIMEOUT_MS),
      })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      json = await response.json()
      if (json) break
    } catch (error) {
      lastError = error
    }
  }
  if (!json) {
    const error = lastError
    const stale = liveCache !== null ? { ...liveCache.value, cached: true, stale: true } : null
    return {
      ok: false,
      at: new Date().toISOString(),
      source: stale ? 'live' : 'snapshot',
      error: '拉官方模型表失败：' + String((error && error.message) || error),
      models: stale ? stale.models : OPENCODE_GO_MODELS,
      count: Object.keys(stale ? stale.models : OPENCODE_GO_MODELS).length,
      snapshotAt: OPENCODE_GO_SNAPSHOT_AT,
    }
  }
  const models = extractLive(json)
  if (models === null) {
    const stale = liveCache !== null ? { ...liveCache.value, cached: true, stale: true } : null
    return {
      ok: false,
      at: new Date().toISOString(),
      source: stale ? 'live' : 'snapshot',
      error: '官方端点结构变了，解析不出可信额度表（没动快照）',
      models: stale ? stale.models : OPENCODE_GO_MODELS,
      count: Object.keys(stale ? stale.models : OPENCODE_GO_MODELS).length,
      snapshotAt: OPENCODE_GO_SNAPSHOT_AT,
    }
  }
  const value = {
    ok: true,
    at: new Date().toISOString(),
    source: 'live',
    url: MODELS_URL,
    models,
    count: Object.keys(models).length,
  }
  liveCache = { atMs: now, value }
  return value
}

/** 同步读「当前最好的表」：有实时缓存用实时，没有用快照。给折算用，不发网络请求 */
export function currentGoModels() {
  return liveCache !== null ? liveCache.value.models : OPENCODE_GO_MODELS
}

/**
 * 全表检索（给界面「各模型额度」可展开表用）。
 * @param {string|null} query 关键词（模型 id / 名称，大小写不敏感）
 * @param {object|null} models 表（默认当前最好的表）
 * @returns {Array<{model,name,limits,free,input,output,cacheRead,peakFactor,inRoute}>}
 */
export function searchGoModels(query, models, routeModelIds) {
  const table = models && typeof models === 'object' ? models : currentGoModels()
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : ''
  const routeSet = new Set(
    (Array.isArray(routeModelIds) ? routeModelIds : []).map((id) => normalizeGoModel(id)).filter(Boolean),
  )
  const rows = []
  for (const [id, row] of Object.entries(table)) {
    const name = typeof row.name === 'string' ? row.name : ''
    if (needle !== '' && !id.includes(needle) && !name.toLowerCase().includes(needle)) continue
    rows.push({
      model: id,
      name: name || null,
      limits: row.limits || null,
      free: row.free === true,
      input: typeof row.input === 'number' ? row.input : null,
      output: typeof row.output === 'number' ? row.output : null,
      cacheRead: typeof row.cacheRead === 'number' ? row.cacheRead : null,
      peakFactor: typeof row.peakFactor === 'number' ? row.peakFactor : null,
      peakNote: typeof row.peakFactor === 'number' ? goPeakNote(row.peak || { factor: row.peakFactor }) : null,
      inRoute: routeSet.has(id),
    })
  }
  // 线路里有的排前面，其余按 Go 额度从大到小
  rows.sort((a, b) => {
    if (a.inRoute !== b.inRoute) return a.inRoute ? -1 : 1
    const la = a.limits ? a.limits.go || 0 : 0
    const lb = b.limits ? b.limits.go || 0 : 0
    if (la !== lb) return lb - la
    return a.model.localeCompare(b.model)
  })
  return rows
}
