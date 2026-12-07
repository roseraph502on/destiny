import json
import os
from datetime import datetime

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pysaju import (
    calculate_four_pillars,
    get_yearly_luck,
    get_monthly_luck,
    get_daily_luck,
    solar_to_lunar,
    lunar_to_solar,
)
from google import genai
from google.genai import types

load_dotenv()


def element_counts_payload(counts):
    if hasattr(counts, "to_dict"):
        return counts.to_dict()
    return {
        name: getattr(counts, name)
        for name in ("wood", "fire", "earth", "metal", "water")
        if hasattr(counts, name)
    }


app = FastAPI(title="Destiny Saju API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://destiny-pi-seven.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SajuRequest(BaseModel):
    calendar: str = Field(pattern="^(solar|lunar)$")
    year: int = Field(ge=1800, le=2300)
    month: int = Field(ge=1, le=12)
    day: int = Field(ge=1, le=31)
    hour: int = Field(ge=0, le=23)
    minute: int = Field(ge=0, le=59)
    gender: str = Field(pattern="^(male|female)$")
    is_leap_month: bool = False


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/saju")
def analyze(req: SajuRequest):
    try:
        saju = calculate_four_pillars(
            req.year,
            req.month,
            req.day,
            req.hour,
            req.minute,
            lunar=req.calendar == "lunar",
            gender=req.gender,
        )
        yearly = get_yearly_luck(saju, datetime.now().year)
        monthly = get_monthly_luck(saju, datetime.now().year)
        now = datetime.now()
        daily = get_daily_luck(saju, now.year, now.month, now.day)

        pillars = saju.to_dict()
        solar = lunar_to_solar(req.year, req.month, req.day, leap_month=req.is_leap_month) if req.calendar == "lunar" else {"year": req.year, "month": req.month, "day": req.day}
        lunar = solar_to_lunar(solar["year"], solar["month"], solar["day"] ) if isinstance(solar, dict) else solar_to_lunar(solar.year, solar.month, solar.day)

        return {
            "pillars": pillars,
            "hanja": saju.to_hanja_string().split("년"),
            "element_counts": element_counts_payload(saju.element_counts),
            "strength": saju.strength.level,
            "gyeokguk": saju.gyeokguk.name,
            "yongsin": list(saju.yongsin.climate.stems),
            "luck_pillars": [{"age": p.age, "korean": p.korean} for p in saju.luck_pillars.pillars],
            "yearly_luck": {
                "korean": yearly.korean,
                "stem": yearly.ten_gods.stem,
                "branch": yearly.ten_gods.branch,
            },
            "monthly_luck": [
                {"korean": month.korean, "stem": month.ten_gods.stem, "branch": month.ten_gods.branch}
                for month in monthly
            ],
            "daily_luck": {
                "korean": getattr(daily, "korean", ""),
                "stem": getattr(daily.ten_gods, "stem", ""),
                "branch": getattr(daily.ten_gods, "branch", ""),
            },
            "calendar": {
                "solar": {"year": getattr(solar, "year", solar.get("year") if isinstance(solar, dict) else None), "month": getattr(solar, "month", solar.get("month") if isinstance(solar, dict) else None), "day": getattr(solar, "day", solar.get("day") if isinstance(solar, dict) else None)},
                "lunar": {"year": lunar.year, "month": lunar.month, "day": lunar.day, "is_leap_month": lunar.is_leap_month},
            },
        }
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/interpret")
def interpret(req: SajuRequest):
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY가 설정되지 않았습니다. 프로젝트의 .env 파일에 키를 입력하고 서버를 다시 시작하세요.")

    try:
        saju = calculate_four_pillars(
            req.year,
            req.month,
            req.day,
            req.hour,
            req.minute,
            lunar=req.calendar == "lunar",
            gender=req.gender,
        )
        now = datetime.now()
        yearly = get_yearly_luck(saju, now.year)
        monthly = get_monthly_luck(saju, now.year)
        daily = get_daily_luck(saju, now.year, now.month, now.day)

        source = {
            "birth": {"calendar": req.calendar, "year": req.year, "month": req.month, "day": req.day, "hour": req.hour, "minute": req.minute, "gender": req.gender},
            "pillars": saju.to_dict(),
            "element_counts": element_counts_payload(saju.element_counts),
            "strength": saju.strength.level,
            "gyeokguk": saju.gyeokguk.name,
            "yongsin": list(saju.yongsin.climate.stems),
            "luck_pillars": [{"age": p.age, "korean": p.korean} for p in saju.luck_pillars.pillars[:8]],
            "yearly_luck": {"korean": yearly.korean, "stem": yearly.ten_gods.stem, "branch": yearly.ten_gods.branch},
            "monthly_luck": [{"korean": m.korean, "stem": m.ten_gods.stem, "branch": m.ten_gods.branch} for m in monthly],
            "daily_luck": {"korean": daily.korean, "stem": daily.ten_gods.stem, "branch": daily.ten_gods.branch},
        }

        prompt = f"""
당신은 한국 사주명리학 해석 전문가입니다.
아래 계산 데이터를 근거로 따뜻하고 현실적인 한국어 해석을 제공하세요.
확률적 운세 표현은 피하고, 과장된 미래 예언이나 절대적 판단을 하지 마세요.
연애·결혼·직업·재물·건강·학업을 각 3~5문장으로 설명하세요.
대운은 인생의 큰 흐름으로만 설명하고 세운은 올해, 월운은 이번 달, 일운은 오늘로 구분하세요.
일별 점수는 종합 100점 만점과 업무, 금전, 관계, 건강 항목을 각각 100점 만점으로 주세요.
점수 근거도 짧게 설명하세요.

반드시 아래 JSON 형식만 출력하세요:
{{
  "summary": "종합 요약",
  "personality": "성격과 성향",
  "career": "직업과 학업",
  "wealth": "재물운",
  "love": "애정과 인간관계",
  "health": "건강 조언",
  "yearly": "올해 세운 해석",
  "monthly": "이번 달 월운 해석",
  "daily": "오늘 일운 해석",
  "luck_pillars": "대운 흐름 해석",
  "daily_score": {{"total": 85, "work": 80, "wealth": 75, "relationship": 90, "health": 85, "reason": "점수 근거"}},
  "action_items": ["실천 조언 3~5개"]
}}

사주 데이터:
{json.dumps(source, ensure_ascii=False)}
"""

        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.7,
                response_mime_type="application/json",
            ),
        )

        content = response.text or "{}"
        return json.loads(content)
    except json.JSONDecodeError:
        raise HTTPException(status_code=502, detail="AI가 올바른 JSON 해석을 반환하지 않았습니다.")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI 해석 요청 실패: {str(exc)}")
