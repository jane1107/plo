# AI Project Manager Web Service

프로젝트 목적/상세/일정을 입력하면 OpenAI를 호출해 Todo + Deadline 목록을 생성하고, UI에서 체크리스트로 관리하는 React 웹 서비스입니다.

## 1) 설치

```bash
npm install
cp .env.example .env
```

`.env`에 OpenAI API 키를 넣어 주세요.

## 2) 개발 서버 실행

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

## 3) 동작 방식

1. UI 폼에서 `Project 목적`, `상세 내용`, `일정`을 입력
2. 백엔드 `/api/generate-todos`가 OpenAI에 요청
3. OpenAI 응답(JSON)을 Todo 리스트로 정규화
4. 프론트에서 결과를 카드 UI + 체크박스 형태로 렌더링

## API 예시

`POST /api/generate-todos`

```json
{
  "goal": "신규 서비스 런칭",
  "details": "MVP 개발과 QA를 포함한 2개월 프로젝트",
  "schedule": "2026-03-01 시작, 2026-04-30 배포"
}
```
