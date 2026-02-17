import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);
const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json());

const LANGUAGE = {
  KO: "ko",
  EN: "en"
};

const MESSAGES = {
  [LANGUAGE.KO]: {
    missingJson: "OpenAI 응답에서 JSON을 찾지 못했습니다.",
    missingInput: "goal, details, schedule 값을 모두 입력해 주세요.",
    missingApiKey: "OPENAI_API_KEY가 설정되지 않았습니다.",
    emptyTodos: "할 일 목록이 비어 있습니다.",
    aiFailPrefix: "AI 일정 생성 실패",
    fallbackTitlePrefix: "작업",
    fallbackDescription: "상세 설명 없음",
    outputLanguageName: "Korean"
  },
  [LANGUAGE.EN]: {
    missingJson: "Could not find JSON in the OpenAI response.",
    missingInput: "Please provide goal, details, and schedule.",
    missingApiKey: "OPENAI_API_KEY is not configured.",
    emptyTodos: "Generated todo list is empty.",
    aiFailPrefix: "Failed to generate AI schedule",
    fallbackTitlePrefix: "Task",
    fallbackDescription: "No details provided",
    outputLanguageName: "English"
  }
};

function normalizeLanguage(language) {
  return language === LANGUAGE.EN ? LANGUAGE.EN : LANGUAGE.KO;
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function parseJsonOutput(rawText, language) {
  const messages = MESSAGES[normalizeLanguage(language)];
  const cleaned = String(rawText || "")
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error(messages.missingJson);
  }

  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

function normalizeTodos(todos, language) {
  const messages = MESSAGES[normalizeLanguage(language)];
  return todos.map((todo, index) => ({
    id: index + 1,
    title: String(todo.title || `${messages.fallbackTitlePrefix} ${index + 1}`),
    description: String(todo.description || messages.fallbackDescription),
    deadline: String(todo.deadline || "TBD")
  }));
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, hasOpenAIKey: Boolean(process.env.OPENAI_API_KEY) });
});

app.post("/api/generate-todos", async (req, res) => {
  const { goal, details, schedule } = req.body ?? {};
  const language = normalizeLanguage(req.body?.language);
  const messages = MESSAGES[language];

  if (!isNonEmptyString(goal) || !isNonEmptyString(details) || !isNonEmptyString(schedule)) {
    return res.status(400).json({
      error: messages.missingInput
    });
  }

  if (!client) {
    return res.status(500).json({
      error: messages.missingApiKey
    });
  }

  try {
    const today = new Date().toISOString().slice(0, 10);
    const cleanGoal = goal.trim();
    const cleanDetails = details.trim();
    const cleanSchedule = schedule.trim();

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a project manager assistant. Return valid JSON only. Create practical tasks and realistic deadlines."
        },
        {
          role: "user",
          content: [
            `Today: ${today}`,
            `Project goal: ${cleanGoal}`,
            `Project details: ${cleanDetails}`,
            `Schedule: ${cleanSchedule}`,
            `Output language for title and description: ${messages.outputLanguageName}.`,
            "Return this exact schema:",
            '{"todos":[{"title":"...","description":"...","deadline":"YYYY-MM-DD"}]}'
          ].join("\n")
        }
      ]
    });

    const raw = completion.choices?.[0]?.message?.content;
    const parsed = parseJsonOutput(raw, language);

    if (!Array.isArray(parsed.todos) || parsed.todos.length === 0) {
      throw new Error(messages.emptyTodos);
    }

    return res.json({
      goal: cleanGoal,
      details: cleanDetails,
      schedule: cleanSchedule,
      language,
      todos: normalizeTodos(parsed.todos, language)
    });
  } catch (error) {
    return res.status(500).json({
      error: `${messages.aiFailPrefix}: ${error.message}`
    });
  }
});

if (process.env.NODE_ENV === "production") {
  const distPath = path.join(__dirname, "../dist");
  app.use(express.static(distPath));

  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
