/**
 * ai-credits · 火山方舟 Agent Plan 的 AFP（Agent 燃料值）换算
 * ============================================================================
 * 官方文档（2026-12-03 版）：
 *   https://ark.volcengine.com/region:cn-beijing/docs/agent-plan-personal-afp-credits-billing-rules.md
 *
 * 文本：AFP = (输入 token × 输入系数 + 输出 token × 输出系数) / 10,000
 * 视频：AFP = 消耗 token / 10,000 × 系数（系数按分辨率与「输入是否含视频」分档）
 * 图片：AFP = Σ(计费输入图张数 × 输入系数) + Σ(成功输出图张数 × 输出系数)
 *
 * ⚠ **缓存命中 token 怎么算，文档没写**。实测（用 11-29 控制台三个窗口反解）：
 *   全不计 → 只有 ~500 AFP（控制台 6985，差 13 倍）
 *   全按输入系数计 → ~17,300（是控制台的 2.5 倍）
 *   折算到 ~0.35~0.4 才同时贴近「近一周 6985 / 近一月 14656」两个数。
 * 所以缓存按 `cacheFactor` 比例计入，默认 **0.35**，可在 billing.json 里改或后续标定。
 */

export const AFP_DOC_URL =
  'https://ark.volcengine.com/region:cn-beijing/docs/agent-plan-personal-afp-credits-billing-rules.md'
export const AFP_DOC_AT = '2026-12-03'

/**
 * 缓存命中 token 计入输入的比例（文档没写，只能实测反解）。
 *
 * 2026-12-09 用控制台真值重标：本月（11-09~12-10）官方 19,039.9 AFP，
 * 本地日志按「缓存全计」得 12,649 + 图片 ≈ 16,579（仍偏低 13%，因为官方
 * 的「计划内 token」比本地日志多、图片也比面板账本多）。
 * 原先的 0.35 会低估到 14,604（−23%），所以改成 1.0：
 * **宁可高估一点，也不要让你以为还有额度** —— 真正准的数靠「同步官方读数」。
 */
export const AFP_DEFAULT_CACHE_FACTOR = 1.0

/**
 * 文本生成模型：[输入系数, 输出系数]。
 * 带折扣的按「现价」写，另加 `was` 记原价，界面可以显示「限时折扣」。
 */
export const AFP_TEXT_MODELS = {
  'doubao-seed-2.0-mini': { input: 0.25, output: 0.25 },
  'deepseek-v4-flash': { input: 0.5, output: 0.5 },
  'doubao-seed-2.1-lite': { input: 0.5, output: 0.5 },
  'glm-5.3-flash': { input: 0.5, output: 0.5 },
  'deepseek-v4.1-flash-economy': { input: 1, output: 1, was: 2, promo: true },
  'deepseek-v4.1-flash': { input: 0.75, output: 0.75, was: 2.5, promo: true },
  'doubao-seed-evolving': { input: 2.5, output: 2.5 },
  'doubao-seed-2.1-pro': { input: 2.5, output: 2.5 },
  'glm-5.4': { input: 3.6, output: 3.6, was: 4.5, promo: true },
  'kimi-k3.1-pro': { input: 3.5, output: 3.5, was: 7, promo: true },
  'glm-5.3': { input: 4.5, output: 4.5 },
  'kimi-k2.8-preview': { input: 4.8, output: 4.8, was: 8, promo: true },
  'kimi-k3': { input: 10, output: 10 },
  'deepseek-v4-pro': { input: 5.5, output: 5.5 },
}

/** 向量化模型（同样是「每万 token × 系数」） */
export const AFP_EMBED_MODELS = {
  'doubao-embedding-vision': { input: 0.5, output: 0.5 },
}

/**
 * 图片生成：输出按张计。`tiers` 是像素档（<= 表示「不大于」）。
 * seedream-5-0-pro 还有「输入图」系数：首张免费，第 2 张起 10 AFP/张。
 */
export const AFP_IMAGE_MODELS = {
  'doubao-seedream-5.0-flash': { output: [{ maxPixels: Infinity, afp: 60 }], inputPerExtra: 0 },
  'doubao-seedream-5-0-pro': {
    output: [
      { maxPixels: 2610000, afp: 150 },
      { maxPixels: Infinity, afp: 300 },
    ],
    inputPerExtra: 10,
    // 图层拆分场景另有 75 / 150 档，插件区分不了，暂按单图场景算
  },
  'doubao-seedream-5.5': {
    output: [
      { maxPixels: 2610000, afp: 65 },
      { maxPixels: 4630000, afp: 115 },
    ],
    inputPerImage: 25,
  },
}

/**
 * 视频生成：AFP = token / 10,000 × 系数，系数按「输出分辨率」×「输入是否含视频」分档。
 */
export const AFP_VIDEO_MODELS = {
  'doubao-seedance-2.0': { '480p-720p': [230, 140], '1080p': [255, 155], '4k': [130, 80] },
  'doubao-seedance-2.0-fast': { '480p-720p': [185, 110] },
  'doubao-seedance-2.0-mini': { '480p-720p': [115, 70] },
  'doubao-seedance-2.5': { '480p-720p': [350, 210], '1080p': [385, 230] },
  'doubao-seedance-2.5-flash': { '480p-720p': [230, 140] },
}

/** 模型 id 归一：去掉日期后缀、统一大小写与点划线 */
export function normalizeAfpModel(raw) {
  const s = String(raw || '')
    .toLowerCase()
    .replace(/-\d{6,8}$/, '') // 去掉日期后缀（-261017）
    .trim()
  if (s === '') return null
  // 统一「紧凑形态」再比：deepseek-v4-1-flash / deepseek-v4.1-flash / DeepSeek_V4.1_Flash 都归成一个
  const squash = (x) => x.replace(/[._-]/g, '')
  const want = squash(s)
  for (const table of [AFP_TEXT_MODELS, AFP_EMBED_MODELS, AFP_IMAGE_MODELS, AFP_VIDEO_MODELS]) {
    for (const key of Object.keys(table)) if (squash(key) === want) return key
  }
  return null
}

/** 文本 / 向量：AFP = (输入×ci + 输出×co) / 10000；缓存按 cacheFactor 计入输入 */
export function afpText(modelId, { input = 0, output = 0, cacheRead = 0 } = {}, cacheFactor = AFP_DEFAULT_CACHE_FACTOR) {
  const key = normalizeAfpModel(modelId)
  const row = key === null ? null : AFP_TEXT_MODELS[key] || AFP_EMBED_MODELS[key]
  if (!row) return null
  const cached = Number(cacheRead) || 0
  const inTok = (Number(input) || 0) + cached * cacheFactor
  const outTok = Number(output) || 0
  return ((inTok * row.input + outTok * row.output) / 10000)
}

/** 图片：按张。pixels 给了就按像素档（pro / 5.5 才有），没给按最低档 */
export function afpImage(modelId, count = 1, pixels = null, inputImages = 0) {
  const key = normalizeAfpModel(modelId)
  const row = key === null ? null : AFP_IMAGE_MODELS[key]
  if (!row) return null
  const n = Number(count) || 0
  const px = Number(pixels) || 0
  let unit = row.output[row.output.length - 1].afp
  if (px > 0) {
    const tier = row.output.find((t) => px <= t.maxPixels)
    if (tier) unit = tier.afp
  } else {
    unit = row.output[0].afp
  }
  let afp = n * unit
  if (row.inputPerExtra > 0 && inputImages > 1) afp += (inputImages - 1) * row.inputPerExtra
  if (row.inputPerImage > 0 && inputImages > 0) afp += inputImages * row.inputPerImage
  return afp
}

/** 视频：AFP = token / 10000 × 系数（系数按分辨率 + 是否含视频输入） */
export function afpVideo(modelId, tokens, { resolution = '720p', hasVideoInput = false } = {}) {
  const key = normalizeAfpModel(modelId)
  const row = key === null ? null : AFP_VIDEO_MODELS[key]
  if (!row) return null
  const band = String(resolution).includes('1080') ? '1080p' : String(resolution).includes('4') ? '4k' : '480p-720p'
  const pair = row[band] || row['480p-720p']
  if (!pair) return null
  const coef = hasVideoInput ? pair[1] : pair[0]
  return ((Number(tokens) || 0) / 10000) * coef
}

/**
 * Agent Plan 各档的 AFP 窗口额度（官方页面上那几个分母）。
 * Small = 2000 / 7000 / 20000（5 小时 / 周 / 月）。
 */
export const AFP_PLAN_QUOTAS = {
  small: { fiveHour: 2000, week: 7000, month: 20000 },
  medium: { fiveHour: 6000, week: 21000, month: 60000 },
  large: { fiveHour: 20000, week: 70000, month: 200000 },
}

/** 按档位取窗口额度；不认识的档位退回 small */
export function afpQuotaOf(tier) {
  const key = String(tier || '').toLowerCase()
  if (AFP_PLAN_QUOTAS[key]) return AFP_PLAN_QUOTAS[key]
  for (const k of Object.keys(AFP_PLAN_QUOTAS)) if (key.includes(k)) return AFP_PLAN_QUOTAS[k]
  return AFP_PLAN_QUOTAS.small
}
