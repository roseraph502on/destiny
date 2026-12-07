import { useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type Pillars = { year: string; month: string; day: string; hour: string }
type Luck = { korean: string; stem: string; branch: string }
type Interpretation = {
  summary: string
  personality: string
  career: string
  wealth: string
  love: string
  health: string
  yearly: string
  monthly: string
  daily: string
  luck_pillars: string
  daily_score: { total: number; work: number; wealth: number; relationship: number; health: number; reason: string }
  action_items: string[]
}
type Result = {
  pillars: Pillars
  element_counts: Record<string, number>
  strength: string
  gyeokguk: string
  yongsin: string[]
  luck_pillars: { age: number; korean: string }[]
  yearly_luck: Luck
  monthly_luck: Luck[]
  daily_luck: Luck
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function pillarLabel(key: keyof Pillars) {
  return { year: '연주', month: '월주', day: '일주', hour: '시주' }[key]
}

function App() {
  const [calendar, setCalendar] = useState<'solar' | 'lunar'>('solar')
  const [gender, setGender] = useState<'male' | 'female'>('male')
  const [year, setYear] = useState('1990')
  const [month, setMonth] = useState('1')
  const [day, setDay] = useState('1')
  const [hour, setHour] = useState('12')
  const [minute, setMinute] = useState('0')
  const [result, setResult] = useState<Result | null>(null)
  const [interpretation, setInterpretation] = useState<Interpretation | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [interpreting, setInterpreting] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)
    setInterpretation(null)

    try {
      const response = await fetch(`${API_URL}/api/saju`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calendar, gender, year: Number(year), month: Number(month), day: Number(day), hour: Number(hour), minute: Number(minute) }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || '사주 계산에 실패했습니다.')
      setResult(data)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '알 수 없는 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  async function interpret() {
    setInterpreting(true)
    setError('')
    setInterpretation(null)

    try {
      const response = await fetch(`${API_URL}/api/interpret`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calendar, gender, year: Number(year), month: Number(month), day: Number(day), hour: Number(hour), minute: Number(minute) }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'AI 해석에 실패했습니다.')
      setInterpretation(data)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'AI 해석 중 오류가 발생했습니다.')
    } finally {
      setInterpreting(false)
    }
  }

  return (
    <main className="app-shell">
      <nav className="topbar"><strong>DESTINY</strong><span>사주 만세력</span></nav>

      <section className="hero-section">
        <div className="intro">
          <p className="eyebrow">KOREAN SAJU READING</p>
          <h1>사주팔자를<br /><em>정확하게</em> 확인하세요</h1>
          <p>한국식 만세력 기준으로 사주 원국과 대운·세운·월운·일운을 계산합니다.</p>
        </div>

        <form className="birth-card" onSubmit={submit}>
          <div className="segmented" aria-label="성별">
            <button type="button" className={gender === 'male' ? 'active' : ''} onClick={() => setGender('male')}>남성</button>
            <button type="button" className={gender === 'female' ? 'active' : ''} onClick={() => setGender('female')}>여성</button>
          </div>
          <div className="calendar-tabs">
            <button type="button" className={calendar === 'solar' ? 'active' : ''} onClick={() => setCalendar('solar')}>양력</button>
            <button type="button" className={calendar === 'lunar' ? 'active' : ''} onClick={() => setCalendar('lunar')}>음력</button>
          </div>
          <div className="date-grid">
            <label>년<input type="number" min="1800" max="2300" value={year} onChange={(e) => setYear(e.target.value)} required /></label>
            <label>월<select value={month} onChange={(e) => setMonth(e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}월</option>)}</select></label>
            <label>일<select value={day} onChange={(e) => setDay(e.target.value)}>{Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}일</option>)}</select></label>
          </div>
          <div className="date-grid time-grid">
            <label>시<select value={hour} onChange={(e) => setHour(e.target.value)}>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{String(i).padStart(2, '0')}시</option>)}</select></label>
            <label>분<select value={minute} onChange={(e) => setMinute(e.target.value)}>{[0, 10, 20, 30, 40, 50].map((i) => <option key={i} value={i}>{String(i).padStart(2, '0')}분</option>)}</select></label>
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="submit-button" type="submit" disabled={loading}>{loading ? '분석 중…' : '사주 보기'}</button>
        </form>
      </section>

      {result && (
        <section className="result-section">
          <div className="section-heading"><div><p className="eyebrow">FOUR PILLARS</p><h2>사주 원국</h2></div><span>{result.strength} · {result.gyeokguk}</span></div>
          <div className="pillars-grid">
            {(Object.keys(result.pillars) as (keyof Pillars)[]).map((key) => (
              <article className="pillar-card" key={key}><span>{pillarLabel(key)}</span><strong>{result.pillars[key].charAt(0)}</strong><b>{result.pillars[key].charAt(1)}</b></article>
            ))}
          </div>
          <div className="analysis-grid">
            <article><span>오행 분포</span><div className="elements">{Object.entries(result.element_counts).map(([name, count]) => <p key={name}><b>{name}</b><strong>{count}</strong></p>)}</div></article>
            <article><span>용신 후보</span><div className="tag-row">{result.yongsin.map((item) => <b key={item}>{item}</b>)}</div></article>
          </div>
          <div className="luck-grid">
            <article><span>올해 세운</span><strong>{result.yearly_luck.korean}</strong><p>{result.yearly_luck.stem} · {result.yearly_luck.branch}</p></article>
            <article><span>오늘 일운</span><strong>{result.daily_luck.korean}</strong><p>{result.daily_luck.stem} · {result.daily_luck.branch}</p></article>
          </div>
          <article className="monthly-card"><span>올해 월운</span><div className="monthly-row">{result.monthly_luck.map((month, i) => <p key={`${month.korean}-${i}`}><small>{i + 1}월</small><strong>{month.korean}</strong></p>)}</div></article>
          <article className="luck-pillars"><span>대운 흐름</span><div>{result.luck_pillars.slice(0, 8).map((pillar) => <p key={`${pillar.age}-${pillar.korean}`}><small>{pillar.age}세</small><strong>{pillar.korean}</strong></p>)}</div></article>

          <button className="interpret-button" type="button" onClick={interpret} disabled={interpreting}>{interpreting ? 'AI가 해석하고 있습니다…' : 'AI로 사주 해석하기'}</button>

          {interpretation && (
            <div className="interpretation-section">
              <div className="section-heading"><div><p className="eyebrow">AI INTERPRETATION</p><h2>사주 종합 해석</h2></div></div>
              <article className="interpret-summary"><span>종합 요약</span><p>{interpretation.summary}</p></article>
              <div className="interpret-grid">
                <article><span>성격과 성향</span><p>{interpretation.personality}</p></article>
                <article><span>직업과 학업</span><p>{interpretation.career}</p></article>
                <article><span>재물운</span><p>{interpretation.wealth}</p></article>
                <article><span>애정과 인간관계</span><p>{interpretation.love}</p></article>
                <article><span>건강 조언</span><p>{interpretation.health}</p></article>
                <article><span>올해 세운</span><p>{interpretation.yearly}</p></article>
              </div>
              <div className="interpret-grid compact">
                <article><span>이번 달 월운</span><p>{interpretation.monthly}</p></article>
                <article><span>오늘 일운</span><p>{interpretation.daily}</p></article>
                <article><span>대운 흐름</span><p>{interpretation.luck_pillars}</p></article>
              </div>
              <article className="score-card"><div><span>오늘의 종합 점수</span><strong>{interpretation.daily_score.total}</strong></div><div className="score-items"><p><span>업무</span><b>{interpretation.daily_score.work}</b></p><p><span>금전</span><b>{interpretation.daily_score.wealth}</b></p><p><span>관계</span><b>{interpretation.daily_score.relationship}</b></p><p><span>건강</span><b>{interpretation.daily_score.health}</b></p></div><p className="score-reason">{interpretation.daily_score.reason}</p></article>
              <article className="action-card"><span>오늘 실천할 점</span><ul>{interpretation.action_items.map((item, index) => <li key={index}>{item}</li>)}</ul></article>
            </div>
          )}
        </section>
      )}
    </main>
  )
}

export default App
