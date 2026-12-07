import { useMemo, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:8000')
type ElementType = 'wood' | 'fire' | 'earth' | 'metal' | 'water'
type PillarKey = 'year' | 'month' | 'day' | 'hour'
type Result = { pillars: Record<PillarKey, string>; element_counts: Record<ElementType, number>; strength: string; gyeokguk: string; yongsin: string[]; luck_pillars: { age: number; korean: string }[]; yearly_luck: { korean: string; stem: string; branch: string }; monthly_luck: { korean: string; stem: string; branch: string }[]; daily_luck: { korean: string; stem: string; branch: string } }
type Interpretation = { summary: string; personality: string; career: string; wealth: string; love: string; health: string; yearly: string; monthly: string; daily: string; luck_pillars: string; daily_score: { total: number; work: number; wealth: number; relationship: number; health: number; reason: string }; action_items: string[] }

const ELEMENT = {
  wood: { label: '목', text: 'text-emerald-600', bg: 'bg-emerald-50', bar: 'bg-emerald-500' },
  fire: { label: '화', text: 'text-rose-600', bg: 'bg-rose-50', bar: 'bg-rose-500' },
  earth: { label: '토', text: 'text-amber-600', bg: 'bg-amber-50', bar: 'bg-amber-500' },
  metal: { label: '금', text: 'text-slate-600', bg: 'bg-slate-100', bar: 'bg-slate-400' },
  water: { label: '수', text: 'text-blue-600', bg: 'bg-blue-50', bar: 'bg-blue-500' },
} as const

const STEM: Record<string, ElementType> = { 갑:'wood', 을:'wood', 병:'fire', 정:'fire', 무:'earth', 기:'earth', 경:'metal', 신:'metal', 임:'water', 계:'water' }
const BRANCH: Record<string, ElementType> = { 인:'wood', 묘:'wood', 사:'fire', 오:'fire', 진:'earth', 술:'earth', 축:'earth', 미:'earth', 신:'metal', 유:'metal', 해:'water', 자:'water' }

export default function SajuDashboard() {
  const [gender, setGender] = useState<'male'|'female'>('male')
  const [calendarType, setCalendarType] = useState<'solar'|'lunar'>('solar')
  const [year, setYear] = useState('1989')
  const [month, setMonth] = useState('1')
  const [day, setDay] = useState('1')
  const [hour, setHour] = useState('12')
  const [minute, setMinute] = useState('30')
  const [result, setResult] = useState<Result|null>(null)
  const [interpretation, setInterpretation] = useState<Interpretation|null>(null)
  const [loading, setLoading] = useState(false)
  const [interpreting, setInterpreting] = useState(false)
  const [error, setError] = useState('')

  const pillars = useMemo(() => {
    if (!result) return []
    return ([['hour','시주'],['day','일주'],['month','월주'],['year','년주']] as [PillarKey,string][]).map(([key,title]) => {
      const value = result.pillars[key] || ''
      return { key, title, stem:value[0]||'', branch:value[1]||'', isMe:key==='day' }
    })
  }, [result])

  async function submit() {
    setLoading(true); setError(''); setResult(null); setInterpretation(null)
    try {
      const res = await fetch(`${API_URL}/api/saju`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({calendar:calendarType, gender, year:+year, month:+month, day:+day, hour:+hour, minute:+minute}) })
      const data = await res.json(); if (!res.ok) throw new Error(data.detail || '사주 조회에 실패했습니다.')
      setResult(data)
    } catch (e) { setError(e instanceof Error ? e.message : '사주 조회 중 오류가 발생했습니다.') }
    finally { setLoading(false) }
  }

  async function interpret() {
    setInterpreting(true); setError('')
    try {
      const res = await fetch(`${API_URL}/api/interpret`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({calendar:calendarType, gender, year:+year, month:+month, day:+day, hour:+hour, minute:+minute}) })
      const data = await res.json(); if (!res.ok) throw new Error(data.detail || 'AI 해석에 실패했습니다.')
      setInterpretation(data)
    } catch (e) { setError(e instanceof Error ? e.message : 'AI 해석 중 오류가 발생했습니다.') }
    finally { setInterpreting(false) }
  }

  const elements = (['wood','fire','earth','metal','water'] as ElementType[]).map(type => {
    const count = result?.element_counts[type] || 0
    const total = result ? Object.values(result.element_counts).reduce((a,b)=>a+b,0) : 0
    return {type,count,percent:total ? count/total*100 : 0}
  })

  return <div className="min-h-screen bg-[#F6F7FB] text-[#191F28] pb-24">
    <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-[#F6F7FB]/90 backdrop-blur-md"><div className="mx-auto flex h-14 max-w-[460px] items-center justify-between px-5"><div className="flex items-center gap-2"><span className="text-lg font-extrabold text-[#5B46F6]">DESTINY</span><span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5B46F6]">만세력</span></div><span className="text-xs text-[#8B95A1]">정밀 사주 분석</span></div></header>
    <main className="mx-auto max-w-[460px] space-y-5 px-5 pt-6">
      <section className="space-y-1.5"><div className="inline-flex items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white px-3 py-1"><span>🔮</span><span className="text-xs font-bold text-[#5B46F6]">운명의 기운을 한눈에</span></div><h1 className="text-[24px] font-extrabold leading-snug">내 사주에 숨겨진<br/><span className="text-[#5B46F6]">타고난 기운</span>을 확인해 보세요</h1><p className="text-[13px] text-[#6B7684]">생년월일시를 입력하면 사주 원국부터 대운·세운·월운까지 분석합니다.</p></section>

      <section className="space-y-4 rounded-[22px] border border-[#EAECEF] bg-white p-5"><div className="grid grid-cols-2 gap-2.5"><div className="grid grid-cols-2 rounded-xl bg-[#F2F4F6] p-1"><button onClick={()=>setGender('male')} className={`rounded-lg py-2 text-xs font-bold ${gender==='male'?'bg-white shadow-sm':'text-[#8B95A1]'}`}>남성</button><button onClick={()=>setGender('female')} className={`rounded-lg py-2 text-xs font-bold ${gender==='female'?'bg-white shadow-sm':'text-[#8B95A1]'}`}>여성</button></div><div className="grid grid-cols-2 rounded-xl bg-[#F2F4F6] p-1"><button onClick={()=>setCalendarType('solar')} className={`rounded-lg py-2 text-xs font-bold ${calendarType==='solar'?'bg-white text-[#5B46F6]':'text-[#8B95A1]'}`}>양력</button><button onClick={()=>setCalendarType('lunar')} className={`rounded-lg py-2 text-xs font-bold ${calendarType==='lunar'?'bg-white text-[#5B46F6]':'text-[#8B95A1]'}`}>음력</button></div></div>
        <div className="grid grid-cols-12 gap-2"><div className="col-span-5"><label className="mb-1 ml-1 block text-[11px] font-semibold text-[#8B95A1]">출생년도</label><input type="number" value={year} onChange={e=>setYear(e.target.value)} className="h-11 w-full rounded-xl border border-[#E5E8EB] bg-[#F9FAFB] px-3.5 text-sm font-bold"/></div><div className="col-span-3"><label className="mb-1 ml-1 block text-[11px] font-semibold text-[#8B95A1]">월</label><select value={month} onChange={e=>setMonth(e.target.value)} className="h-11 w-full rounded-xl border border-[#E5E8EB] bg-[#F9FAFB] px-2 text-sm font-bold">{Array.from({length:12},(_,i)=>i+1).map(m=><option key={m} value={m}>{m}월</option>)}</select></div><div className="col-span-4"><label className="mb-1 ml-1 block text-[11px] font-semibold text-[#8B95A1]">일</label><select value={day} onChange={e=>setDay(e.target.value)} className="h-11 w-full rounded-xl border border-[#E5E8EB] bg-[#F9FAFB] px-2 text-sm font-bold">{Array.from({length:31},(_,i)=>i+1).map(d=><option key={d} value={d}>{d}일</option>)}</select></div></div>
        <div className="grid grid-cols-2 gap-2"><div><label className="mb-1 ml-1 block text-[11px] font-semibold text-[#8B95A1]">태어난 시</label><select value={hour} onChange={e=>setHour(e.target.value)} className="h-11 w-full rounded-xl border border-[#E5E8EB] bg-[#F9FAFB] px-3 text-sm font-bold">{Array.from({length:24},(_,i)=>i).map(h=><option key={h} value={h}>{h}시</option>)}</select></div><div><label className="mb-1 ml-1 block text-[11px] font-semibold text-[#8B95A1]">분</label><select value={minute} onChange={e=>setMinute(e.target.value)} className="h-11 w-full rounded-xl border border-[#E5E8EB] bg-[#F9FAFB] px-3 text-sm font-bold">{[0,10,20,30,40,50].map(m=><option key={m} value={m}>{String(m).padStart(2,'0')}분</option>)}</select></div></div>
        {error&&<p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">{error}</p>}<button onClick={submit} disabled={loading} className="h-12 w-full rounded-xl bg-[#191F28] text-sm font-bold text-white disabled:opacity-60">{loading?'조회 중…':'만세력 조회하기'}</button>
      </section>

      {result&&<>
        <section className="space-y-4 rounded-[22px] border border-[#EAECEF] bg-white p-5"><div className="flex items-center justify-between"><div><span className="text-[11px] font-bold text-[#5B46F6]">FOUR PILLARS</span><h2 className="text-lg font-extrabold">사주 원국</h2></div><div className="flex gap-1.5"><span className="rounded-lg bg-[#F2F4F6] px-2.5 py-1 text-xs font-bold">{result.strength}</span><span className="rounded-lg bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-700">{result.gyeokguk}</span></div></div>
          <div className="grid grid-cols-4 gap-2.5">{pillars.map(p=>{const se=STEM[p.stem]||'earth'; const be=BRANCH[p.branch]||'earth'; return <div key={p.key} className={`flex flex-col items-center rounded-2xl p-2 ${p.isMe?'bg-[#F8F7FF] ring-2 ring-[#5B46F6]':'border border-[#F2F4F6] bg-[#F9FAFB]'}`}><div className="mb-1.5 flex h-6 items-center">{p.isMe?<span className="rounded-full bg-[#5B46F6] px-2 py-0.5 text-[10px] font-extrabold text-white">일주 · 나</span>:<span className="text-xs font-bold text-[#8B95A1]">{p.title}</span>}</div><div className={`mb-2 flex w-full flex-col items-center rounded-xl py-2.5 ${ELEMENT[se].bg}`}><span className={`text-2xl font-black ${ELEMENT[se].text}`}>{p.stem}</span></div><div className={`flex w-full flex-col items-center rounded-xl py-2.5 ${ELEMENT[be].bg}`}><span className={`text-2xl font-black ${ELEMENT[be].text}`}>{p.branch}</span></div></div>})}</div>
        </section>

        <section className="space-y-4 rounded-[22px] border border-[#EAECEF] bg-white p-5"><div className="flex items-center justify-between"><h2 className="text-base font-extrabold">오행 밸런스</h2><div className="text-xs text-[#6B7684]">추천 용신 <b className="ml-1 rounded-full bg-slate-100 px-2.5 py-1">{result.yongsin.join(', ')}</b></div></div><div className="flex h-3.5 overflow-hidden rounded-full bg-[#F2F4F6]">{elements.filter(x=>x.percent>0).map(x=><div key={x.type} style={{width:`${x.percent}%`}} className={ELEMENT[x.type].bar}/>)}</div><div className="grid grid-cols-5 gap-1.5">{elements.map(x=><div key={x.type} className={`rounded-xl border p-2 text-center ${x.count===0?'border-rose-200 bg-rose-50':'border-[#F2F4F6] bg-[#F9FAFB]'}`}><div className={`text-[11px] font-bold ${ELEMENT[x.type].text}`}>{ELEMENT[x.type].label}</div><div className="text-sm font-extrabold">{x.count}개</div><div className="text-[10px]">{x.count===0?'부족':`${Math.round(x.percent)}%`}</div></div>)}</div></section>

        <section className="grid grid-cols-2 gap-3"><div className="rounded-[20px] border border-[#EAECEF] bg-white p-4"><span className="text-[11px] font-bold text-[#8B95A1]">올해 세운</span><div className="mt-2 text-2xl font-black text-rose-600">{result.yearly_luck.korean}</div><p className="mt-1 text-xs">{result.yearly_luck.stem} · {result.yearly_luck.branch}</p></div><div className="rounded-[20px] border border-[#EAECEF] bg-white p-4"><span className="text-[11px] font-bold text-[#8B95A1]">오늘 일운</span><div className="mt-2 text-2xl font-black text-emerald-600">{result.daily_luck.korean}</div><p className="mt-1 text-xs">{result.daily_luck.stem} · {result.daily_luck.branch}</p></div></section>

        <section className="space-y-3 rounded-[22px] border border-[#EAECEF] bg-white p-5"><div className="flex justify-between"><h2 className="text-base font-extrabold">대운 흐름</h2><span className="text-[11px] text-[#8B95A1]">10년 주기의 큰 운</span></div><div className="no-scrollbar flex gap-2 overflow-x-auto">{result.luck_pillars.slice(0,8).map((p,i)=><div key={`${p.age}-${p.korean}`} className={`w-14 shrink-0 rounded-2xl border py-2.5 text-center ${i===3?'border-[#5B46F6] bg-[#5B46F6] text-white':'border-[#F2F4F6] bg-[#F9FAFB]'}`}><span className="block text-[10px]">{p.age}세</span><b className="mt-1 block text-sm">{p.korean}</b></div>)}</div></section>

        {interpretation&&<section className="space-y-3 rounded-[22px] border border-[#EAECEF] bg-white p-5"><h2 className="text-lg font-extrabold">AI 사주 해석</h2><article className="rounded-xl bg-[#F8F7FF] p-4"><span className="text-xs font-bold text-[#5B46F6]">종합 요약</span><p className="mt-2 text-sm leading-7">{interpretation.summary}</p></article><div className="grid grid-cols-2 gap-2"><article className="rounded-xl border p-3"><b className="text-xs">성격</b><p className="mt-1 text-xs leading-5">{interpretation.personality}</p></article><article className="rounded-xl border p-3"><b className="text-xs">직업·학업</b><p className="mt-1 text-xs leading-5">{interpretation.career}</p></article><article className="rounded-xl border p-3"><b className="text-xs">재물</b><p className="mt-1 text-xs leading-5">{interpretation.wealth}</p></article><article className="rounded-xl border p-3"><b className="text-xs">애정</b><p className="mt-1 text-xs leading-5">{interpretation.love}</p></article></div><article className="rounded-xl bg-slate-900 p-4 text-white"><div className="flex justify-between"><span>오늘의 종합 점수</span><strong className="text-4xl">{interpretation.daily_score.total}</strong></div><div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs"><span>업무 {interpretation.daily_score.work}</span><span>금전 {interpretation.daily_score.wealth}</span><span>관계 {interpretation.daily_score.relationship}</span><span>건강 {interpretation.daily_score.health}</span></div></article></section>}
      </>}
    </main>
    <div className="fixed inset-x-0 bottom-0 z-30 px-5 pb-5 pt-4 bg-gradient-to-t from-[#F6F7FB] via-[#F6F7FB]/95 to-transparent"><div className="mx-auto max-w-[460px]"><button onClick={interpret} disabled={!result||interpreting} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#5B46F6] text-[15px] font-extrabold text-white shadow-lg disabled:opacity-50"><span>✨</span><span>{interpreting?'AI 해석 중…':'AI로 내 사주 상세 풀이 보기'}</span></button></div></div>
  </div>
}
