import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { playerKey } from '@/lib/players/keys'
import { dayKey } from '@/lib/utils/localDay'
import { followOtherTabs, pullSaved, safeJSONStorage } from './safeStorage'
import { listOf, mergeSaved, orNull, recordOf, shape, text, type Clean } from './savedState'

export interface SessionRecord {
  id: string
  date: string
  startTime: number
  endTime: number | null
  duration: number
  modulesCompleted: number
  questionsAnswered: number
  correctAnswers: number
  worldsVisited: string[]
}

export interface ModuleAttempt {
  levelId: number
  moduleId: number
  worldId: string
  timestamp: number
  score: number
  timeSpent: number
  operation: string
}

export interface WorldStats {
  worldId: string
  timeSpent: number
  modulesCompleted: number
  starsEarned: number
  lastPlayed: number | null
}

export interface OperationStats {
  operation: string
  totalAttempts: number
  correctAnswers: number
  averageTime: number
}

export interface AnalyticsState {
  sessions: SessionRecord[]
  currentSession: SessionRecord | null
  moduleAttempts: ModuleAttempt[]
  worldStats: Record<string, WorldStats>
  operationStats: Record<string, OperationStats>
  totalTimePlayedMs: number
  totalSessions: number
  startSession: () => void
  endSession: () => void
  recordModuleAttempt: (attempt: Omit<ModuleAttempt, 'timestamp'>) => void
  updateWorldTime: (worldId: string, timeMs: number) => void
  recordWorldStar: (worldId: string, stars: number) => void
  /** The play records below as JSON, field by field: whatever else a save holds is never in the file. */
  exportData: () => string
  resetAllAnalytics: () => void
  getWeeklyPlayTime: () => number
  getRecentSessions: (days: number) => SessionRecord[]
  getStrengths: () => string[]
  getAreasForPractice: () => string[]
  getAccuracyTrend: () => { date: string; accuracy: number }[]
}

const genId = () => `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
const getDate = (ts: number) => dayKey(new Date(ts))
// getStrengths() / getAreasForPractice() return raw operation IDs (e.g. 'addition').
// The UI layer maps these to localized labels via t(`operationLabels.${id}`).
// Keeps the store locale-agnostic — see app/parent/page.tsx render sites.

/** Any real number, kept exactly: times and averages here have decimals. */
const num: Clean<number> = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

const cleanSession: Clean<SessionRecord> = (v, key) => {
  const s = shape<SessionRecord>((x) => ({
    id: text(x.id, key) ?? '',
    date: text(x.date, key) ?? '',
    startTime: num(x.startTime, key) ?? 0,
    endTime: orNull(num)(x.endTime, key) ?? null,
    duration: num(x.duration, key) ?? 0,
    modulesCompleted: num(x.modulesCompleted, key) ?? 0,
    questionsAnswered: num(x.questionsAnswered, key) ?? 0,
    correctAnswers: num(x.correctAnswers, key) ?? 0,
    worldsVisited: listOf(text)(x.worldsVisited, key) ?? [],
  }))(v, key)
  return s?.date && s.startTime ? s : undefined // without a day it fits nowhere in the report
}

/** How each saved field is checked on load. Fields not listed are kept as saved. */
const CLEAN: { [K in keyof AnalyticsState]?: Clean<AnalyticsState[K]> } = {
  sessions: listOf(cleanSession),
  currentSession: orNull(cleanSession),
  moduleAttempts: listOf(shape<ModuleAttempt>((v, key) => ({
    levelId: num(v.levelId, key) ?? 0,
    moduleId: num(v.moduleId, key) ?? 0,
    worldId: text(v.worldId, key) ?? '',
    timestamp: num(v.timestamp, key) ?? 0,
    score: num(v.score, key) ?? 0,
    timeSpent: num(v.timeSpent, key) ?? 0,
    operation: text(v.operation, key) ?? '',
  }))),
  worldStats: recordOf(shape<WorldStats>((v, key) => ({
    worldId: text(v.worldId, key) ?? key,
    timeSpent: num(v.timeSpent, key) ?? 0,
    modulesCompleted: num(v.modulesCompleted, key) ?? 0,
    starsEarned: num(v.starsEarned, key) ?? 0,
    lastPlayed: orNull(num)(v.lastPlayed, key) ?? null,
  }))),
  operationStats: recordOf(shape<OperationStats>((v, key) => ({
    operation: text(v.operation, key) ?? key,
    totalAttempts: num(v.totalAttempts, key) ?? 0,
    correctAnswers: num(v.correctAnswers, key) ?? 0,
    averageTime: num(v.averageTime, key) ?? 0,
  }))),
  totalTimePlayedMs: num,
  totalSessions: num,
}

// A save from before 2026-12 also holds the old grown-up PIN. It is kept as it is, so a rollback still
// works, and nothing here uses it: the only PIN is lib/grownups/pin.ts, one per iPad.
/** First line of every action that writes: start from what another tab may have saved. */
const latest = () => pullSaved(useAnalyticsStore)

export const useAnalyticsStore = create<AnalyticsState>()(persist((set, get) => ({ sessions: [], currentSession: null, moduleAttempts: [], worldStats: {}, operationStats: {}, totalTimePlayedMs: 0, totalSessions: 0, startSession: () => { latest(); const now = Date.now(); set({ currentSession: { id: genId(), date: getDate(now), startTime: now, endTime: null, duration: 0, modulesCompleted: 0, questionsAnswered: 0, correctAnswers: 0, worldsVisited: [] } }) }, endSession: () => { latest(); const st = get(); if (!st.currentSession) return; const now = Date.now(); const dur = now - st.currentSession.startTime; set({ sessions: [...st.sessions, { ...st.currentSession, endTime: now, duration: dur }], currentSession: null, totalTimePlayedMs: st.totalTimePlayedMs + dur, totalSessions: st.totalSessions + 1 }) }, recordModuleAttempt: (att) => { latest(); const st = get(); const ts = Date.now(); const op = st.operationStats[att.operation] || { operation: att.operation, totalAttempts: 0, correctAnswers: 0, averageTime: 0 }; const nT = op.totalAttempts + 1; const nC = op.correctAnswers + (att.score >= 60 ? 1 : 0); const nA = (op.averageTime * op.totalAttempts + att.timeSpent) / nT; const ws = st.worldStats[att.worldId] || { worldId: att.worldId, timeSpent: 0, modulesCompleted: 0, starsEarned: 0, lastPlayed: null }; let uS = st.currentSession; if (st.currentSession) { const wv = st.currentSession.worldsVisited.includes(att.worldId) ? st.currentSession.worldsVisited : [...st.currentSession.worldsVisited, att.worldId]; uS = { ...st.currentSession, modulesCompleted: st.currentSession.modulesCompleted + 1, questionsAnswered: st.currentSession.questionsAnswered + 3, correctAnswers: st.currentSession.correctAnswers + Math.round(att.score / 100 * 3), worldsVisited: wv } } set({ moduleAttempts: [...st.moduleAttempts, { ...att, timestamp: ts }], operationStats: { ...st.operationStats, [att.operation]: { ...op, totalAttempts: nT, correctAnswers: nC, averageTime: nA } }, worldStats: { ...st.worldStats, [att.worldId]: { ...ws, timeSpent: ws.timeSpent + att.timeSpent, modulesCompleted: ws.modulesCompleted + 1, lastPlayed: ts } }, currentSession: uS }) }, updateWorldTime: (wId, tMs) => { latest(); const st = get(); const ws = st.worldStats[wId] || { worldId: wId, timeSpent: 0, modulesCompleted: 0, starsEarned: 0, lastPlayed: null }; set({ worldStats: { ...st.worldStats, [wId]: { ...ws, timeSpent: ws.timeSpent + tMs, lastPlayed: Date.now() } } }) }, recordWorldStar: (wId, stars) => { latest(); const st = get(); const ws = st.worldStats[wId] || { worldId: wId, timeSpent: 0, modulesCompleted: 0, starsEarned: 0, lastPlayed: null }; set({ worldStats: { ...st.worldStats, [wId]: { ...ws, starsEarned: ws.starsEarned + stars } } }) }, exportData: () => { const { sessions, currentSession, moduleAttempts, worldStats, operationStats, totalTimePlayedMs, totalSessions } = get(); return JSON.stringify({ exportDate: new Date().toISOString(), sessions, currentSession, moduleAttempts, worldStats, operationStats, totalTimePlayedMs, totalSessions }, null, 2) }, resetAllAnalytics: () => { latest(); set({ sessions: [], currentSession: null, moduleAttempts: [], worldStats: {}, operationStats: {}, totalTimePlayedMs: 0, totalSessions: 0 }) }, getWeeklyPlayTime: () => get().sessions.filter(r => r.startTime >= Date.now() - 604800000).reduce((x, r) => x + r.duration, 0), getRecentSessions: (n) => get().sessions.filter(r => r.startTime >= Date.now() - n * 86400000), getStrengths: () => Object.values(get().operationStats).filter(o => o.totalAttempts >= 3 && o.correctAnswers / o.totalAttempts >= 0.8).map(o => o.operation), getAreasForPractice: () => Object.values(get().operationStats).filter(o => o.totalAttempts >= 3 && o.correctAnswers / o.totalAttempts < 0.6).map(o => o.operation), getAccuracyTrend: () => { const m = get().sessions.filter(r => r.startTime >= Date.now() - 604800000).reduce((acc, r) => { if (!acc[r.date]) acc[r.date] = { c: 0, t: 0 }; acc[r.date].c += r.correctAnswers; acc[r.date].t += r.questionsAnswered; return acc }, {} as Record<string, { c: number; t: number }>); return Object.entries(m).map(([k, v]) => ({ date: k, accuracy: v.t > 0 ? Math.round(v.c / v.t * 100) : 0 })).sort((first, second) => first.date.localeCompare(second.date)) } }), { name: playerKey('mathquest-analytics-v1'), storage: safeJSONStorage<AnalyticsState>(), migrate: (saved) => saved as AnalyticsState, merge: (saved, live) => mergeSaved(saved, live, CLEAN) }))

followOtherTabs(useAnalyticsStore)
