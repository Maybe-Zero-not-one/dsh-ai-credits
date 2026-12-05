/**
 * ai-credits · 实时汇率（2.7.11）
 * ============================================================================
 * 之前 `USD_TO_CNY = 6.66` 是个写死的快照常数 —— 美元套餐折人民币、等价金额对比、
 * 额度池基础价全靠它。汇率一变（8% 那种），所有「值不值」的结论都跟着偏。
 *
 * 这里做一件最小的事：**拿一次实时中间价，缓存 12 小时**，拿不到就退回常数。
 *
 *   - 主源 api.frankfurter.app（ECB 数据，无需 key，返回 JSON）
 *   - 备源 open.er-api.com（免费额度够用）
 *   - 都失败：用 `FALLBACK`（跟 usage.js 里那个常数保持一致）
 *
 * 落盘 `<home>/ai-credits/fx.json`，重启不用重新拉；文件里记着来源和时间，
 * 界面会显示「$1≈¥6.68（实时 · 12-05 12:40）」这种口径。
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

/** 兜底汇率：跟 usage.js 的默认值保持一致，两个文件改动要同步 */
export const FALLBACK_USD_CNY = 6.66

/** 缓存有效期：12 小时。汇率一天动不了几个点，刷太勤没意义还惹人 */
const TTL_MS = 12 * 3600 * 1000

const SOURCES = [
  {
    key: 'frankfurter',
    label: 'ECB（frankfurter.app）',
    url: 'https://api.frankfurter.app/latest?from=USD&to=CNY',
    pick: (json) => (json && json.rates && typeof json.rates.CNY === 'number' ? json.rates.CNY : null),
    dateOf: (json) => (json && typeof json.date === 'string' ? json.date : null),
  },
  {
    key: 'er-api',
    label: 'open.er-api.com',
    url: 'https://open.er-api.com/v6/latest/USD',
    pick: (json) => (json && json.rates && typeof json.rates.CNY === 'number' ? json.rates.CNY : null),
    dateOf: (json) => (json && typeof json.time_last_update_utc === 'string' ? json.time_last_update_utc : null),
  },
]

const fxFile = (home) => join(home, 'ai-credits', 'fx.json')

const plausible = (rate) => Number.isFinite(rate) && rate > 1 && rate < 30

/** 读落盘缓存（不判过期，交给调用方看 age） */
export async function readFxCache(home) {
  const file = fxFile(home)
  if (!existsSync(file)) return null
  try {
    const json = JSON.parse(await readFile(file, 'utf8'))
    if (!json || !plausible(Number(json.usdCny))) return null
    return {
      usdCny: Number(json.usdCny),
      source: String(json.source || ''),
      label: String(json.label || ''),
      at: Number(json.at) || 0,
      sourceDate: json.sourceDate ? String(json.sourceDate) : null,
      ageMs: Date.now() - (Number(json.at) || 0),
    }
  } catch (error) {
    return null
  }
}

async function writeFxCache(home, value) {
  const file = fxFile(home)
  try {
    await mkdir(join(home, 'ai-credits'), { recursive: true })
    await writeFile(file, JSON.stringify(value, null, 2), 'utf8')
  } catch (error) {}
}

/** 联网拿一次（依次试两个源）。全失败返回 null，调用方退回缓存/常数 */
export async function fetchFxNow(home, timeoutMs = 8000) {
  for (const source of SOURCES) {
    try {
      const response = await fetch(source.url, {
        headers: { accept: 'application/json', 'user-agent': 'dsh-ai-credits/2.7.11' },
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) continue
      const json = await response.json()
      const rate = source.pick(json)
      if (!plausible(rate)) continue
      const value = {
        usdCny: rate,
        source: source.key,
        label: source.label,
        at: Date.now(),
        sourceDate: source.dateOf(json),
      }
      await writeFxCache(home, value)
      return { ...value, ageMs: 0 }
    } catch (error) {}
  }
  return null
}

/**
 * 拿当前汇率：缓存新鲜就直接用，过期就试着刷一次，刷不到继续用旧值。
 *
 * 返回 `{ usdCny, source, label, at, ageMs, live }`，`live=false` 表示这是常数兜底。
 */
export async function resolveFx(home, options = {}) {
  const cached = await readFxCache(home)
  const stale = cached === null || cached.ageMs > TTL_MS
  if (!stale && options.force !== true) return { ...cached, live: true }
  const fresh = await fetchFxNow(home)
  if (fresh !== null) return { ...fresh, live: true }
  if (cached !== null) return { ...cached, live: true, stale: true }
  return { usdCny: FALLBACK_USD_CNY, source: 'fallback', label: '内置常数', at: 0, ageMs: 0, live: false }
}
