import { useEffect, useMemo, useRef, useState } from "react";

const initialForm = {
  goal: "",
  details: "",
  schedule: ""
};

const DB_NAME = "ai-pm-db";
const DB_VERSION = 1;
const STORE_NAME = "todo_state";
const STORE_KEY = "latest";

const TODO_STATUS = {
  TODO: "TODO",
  DOING: "DOING",
  DONE: "DONE"
};
const TODO_STATUS_VALUES = Object.values(TODO_STATUS);
const TODO_STATUS_OPTIONS = [TODO_STATUS.TODO, TODO_STATUS.DOING, TODO_STATUS.DONE];

const VIEW_MODE = {
  LIST: "LIST",
  GANTT: "GANTT",
  CALENDAR: "CALENDAR"
};
const VIEW_MODE_OPTIONS = [VIEW_MODE.LIST, VIEW_MODE.GANTT, VIEW_MODE.CALENDAR];
const LANGUAGE = {
  KO: "ko",
  EN: "en"
};
const LANGUAGE_OPTIONS = [LANGUAGE.KO, LANGUAGE.EN];
const LANGUAGE_LABELS = {
  [LANGUAGE.KO]: "한글",
  [LANGUAGE.EN]: "English"
};
const VIEW_MODE_LABELS = {
  [LANGUAGE.KO]: {
    [VIEW_MODE.LIST]: "리스트",
    [VIEW_MODE.GANTT]: "간트차트",
    [VIEW_MODE.CALENDAR]: "캘린더차트"
  },
  [LANGUAGE.EN]: {
    [VIEW_MODE.LIST]: "List",
    [VIEW_MODE.GANTT]: "Gantt",
    [VIEW_MODE.CALENDAR]: "Calendar"
  }
};
const STATUS_LABELS = {
  [LANGUAGE.KO]: {
    [TODO_STATUS.TODO]: "할 일",
    [TODO_STATUS.DOING]: "진행중",
    [TODO_STATUS.DONE]: "완료"
  },
  [LANGUAGE.EN]: {
    [TODO_STATUS.TODO]: "TODO",
    [TODO_STATUS.DOING]: "DOING",
    [TODO_STATUS.DONE]: "DONE"
  }
};
const WEEKDAY_LABELS = {
  [LANGUAGE.KO]: ["일", "월", "화", "수", "목", "금", "토"],
  [LANGUAGE.EN]: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]
};
const UI_TEXT = {
  [LANGUAGE.KO]: {
    aiPmEyebrow: "AI PM ASSISTANT",
    mainTitle: "여러 프로젝트를 선택해서 일정과 진행 상태를 관리하세요.",
    languageLabel: "언어",
    settingsButton: "환경설정",
    settingsTitle: "환경설정",
    settingsLanguageHint: "표시 언어를 선택하세요.",
    settingsSelected: "선택됨",
    deleteProjectButton: "삭제",
    deleteProjectAria: "프로젝트 삭제",
    newProjectButton: "새 프로젝트 진행하기",
    projectsHeader: "프로젝트 목록",
    countSuffix: "개",
    untitledProject: "제목 없는 프로젝트",
    noScheduleInfo: "일정 정보 없음",
    doneSuffix: "완료",
    noDate: "미정",
    emptyProjects: "아직 생성된 프로젝트가 없습니다. 새 프로젝트 진행하기로 시작해 주세요.",
    selectedProject: "선택된 프로젝트",
    labelGoal: "목적",
    labelDetails: "상세",
    labelSchedule: "일정",
    todoListTitle: "Todo List",
    schedulePrefix: "일정",
    missingDateInChart: "날짜가 없어 표시할 수 없습니다.",
    prevMonth: "이전",
    nextMonth: "다음",
    calendarMoreSuffix: "개 더",
    newProjectEyebrow: "NEW PROJECT",
    newProjectTitle: "프로젝트 정보를 입력하고 Todo 계획을 생성하세요.",
    backToList: "프로젝트 리스트로 돌아가기",
    formGoalLabel: "Project 목적",
    formGoalPlaceholder: "예: 4월 내 신규 쇼핑몰 런칭",
    formDetailsLabel: "상세 내용",
    formDetailsPlaceholder: "예: 결제/배송/상품 관리 기능 포함, 3인 팀",
    formScheduleLabel: "일정",
    formSchedulePlaceholder: "예: 2026-03-01 시작, 2026-04-30 오픈",
    submitLoading: "AI가 일정 생성 중...",
    submitIdle: "할 일 + 데드라인 만들기",
    generateError: "할 일 생성에 실패했습니다."
  },
  [LANGUAGE.EN]: {
    aiPmEyebrow: "AI PM ASSISTANT",
    mainTitle: "Manage multiple projects with timeline and progress tracking.",
    languageLabel: "Language",
    settingsButton: "Settings",
    settingsTitle: "Settings",
    settingsLanguageHint: "Choose display language.",
    settingsSelected: "Selected",
    deleteProjectButton: "Delete",
    deleteProjectAria: "Delete project",
    newProjectButton: "Start New Project",
    projectsHeader: "Project List",
    countSuffix: "",
    untitledProject: "Untitled Project",
    noScheduleInfo: "No schedule info",
    doneSuffix: "done",
    noDate: "TBD",
    emptyProjects: "No projects yet. Start with a new project.",
    selectedProject: "Selected Project",
    labelGoal: "Goal",
    labelDetails: "Details",
    labelSchedule: "Schedule",
    todoListTitle: "Todo List",
    schedulePrefix: "Schedule",
    missingDateInChart: "No date available for chart rendering.",
    prevMonth: "Prev",
    nextMonth: "Next",
    calendarMoreSuffix: "more",
    newProjectEyebrow: "NEW PROJECT",
    newProjectTitle: "Enter project info and generate a todo plan.",
    backToList: "Back to Project List",
    formGoalLabel: "Project Goal",
    formGoalPlaceholder: "Ex: Launch new shopping mall by April",
    formDetailsLabel: "Details",
    formDetailsPlaceholder: "Ex: Include payment, shipping, and product admin for 3 team members",
    formScheduleLabel: "Schedule",
    formSchedulePlaceholder: "Ex: Start 2026-03-01, launch 2026-04-30",
    submitLoading: "Generating todo plan...",
    submitIdle: "Generate Todos + Deadlines",
    generateError: "Failed to generate todos."
  }
};
const ROUTE_PROJECT_LIST = "/";
const ROUTE_NEW_PROJECT = "/new-project";

function normalizeRoutePath(pathname) {
  return pathname === ROUTE_NEW_PROJECT ? ROUTE_NEW_PROJECT : ROUTE_PROJECT_LIST;
}

function normalizeLanguage(language) {
  return language === LANGUAGE.EN ? LANGUAGE.EN : LANGUAGE.KO;
}

function openTodoDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB open failed"));
  });
}

async function readPersistedTodoState() {
  const db = await openTodoDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(STORE_KEY);

    request.onsuccess = () => {
      resolve(request.result?.value || null);
    };
    request.onerror = () => {
      reject(request.error || new Error("IndexedDB read failed"));
    };

    transaction.oncomplete = () => db.close();
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("IndexedDB read transaction aborted"));
    };
  });
}

async function writePersistedTodoState(value) {
  const db = await openTodoDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.put({ id: STORE_KEY, value });

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("IndexedDB write transaction aborted"));
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error("IndexedDB write failed"));
    };
  });
}

async function clearPersistedTodoState() {
  const db = await openTodoDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.delete(STORE_KEY);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("IndexedDB clear transaction aborted"));
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error("IndexedDB clear failed"));
    };
  });
}

function parseDate(value) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    ) {
      return date;
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function addDays(baseDate, amount) {
  const next = new Date(baseDate);
  next.setDate(next.getDate() + amount);
  return next;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function toDayStamp(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

function diffInDays(startDate, endDate) {
  return Math.round((toDayStamp(endDate) - toDayStamp(startDate)) / 86400000);
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isSameDay(left, right) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function createProjectId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `project-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeProjectInput(input) {
  return {
    goal: String(input?.goal || ""),
    details: String(input?.details || ""),
    schedule: String(input?.schedule || "")
  };
}

function getTodoStatusFromMap(statuses, id) {
  const status = statuses?.[id];
  return TODO_STATUS_VALUES.includes(status) ? status : TODO_STATUS.TODO;
}

function buildInitialStatuses(todoList, legacyCompleted = null) {
  return todoList.reduce((acc, todo) => {
    if (legacyCompleted && legacyCompleted[todo.id]) {
      acc[todo.id] = TODO_STATUS.DONE;
      return acc;
    }

    acc[todo.id] = TODO_STATUS.TODO;
    return acc;
  }, {});
}

function normalizeStatuses(todoList, rawStatuses, legacyCompleted = null) {
  if (!rawStatuses || typeof rawStatuses !== "object") {
    return buildInitialStatuses(todoList, legacyCompleted);
  }

  return todoList.reduce((acc, todo) => {
    acc[todo.id] = getTodoStatusFromMap(rawStatuses, todo.id);
    return acc;
  }, {});
}

function getDefaultExpectedStartKey(todo) {
  const deadlineDate = parseDate(todo.deadline);
  let expectedStartDate = parseDate(todo.expectedStartDate) || parseDate(todo.startDate);

  if (!expectedStartDate && deadlineDate) {
    expectedStartDate = addDays(deadlineDate, -3);
  }

  if (!expectedStartDate) {
    expectedStartDate = new Date();
  }

  if (deadlineDate && toDayStamp(expectedStartDate) > toDayStamp(deadlineDate)) {
    expectedStartDate = deadlineDate;
  }

  return formatDateKey(expectedStartDate);
}

function buildExpectedStartMap(todoList, rawExpectedStarts = null) {
  return todoList.reduce((acc, todo) => {
    const rawStart = rawExpectedStarts?.[todo.id];
    const parsedRawStart = parseDate(rawStart);

    if (parsedRawStart) {
      const deadlineDate = parseDate(todo.deadline);
      let normalizedStart = parsedRawStart;
      if (deadlineDate && toDayStamp(parsedRawStart) > toDayStamp(deadlineDate)) {
        normalizedStart = deadlineDate;
      }
      acc[todo.id] = formatDateKey(normalizedStart);
      return acc;
    }

    acc[todo.id] = getDefaultExpectedStartKey(todo);
    return acc;
  }, {});
}

function buildActualStartMap(todoList, rawActualStarts = null) {
  return todoList.reduce((acc, todo) => {
    const rawStart = rawActualStarts?.[todo.id] ?? todo.actualStartDate;
    const parsedRawStart = parseDate(rawStart);
    if (!parsedRawStart) {
      return acc;
    }

    acc[todo.id] = formatDateKey(parsedRawStart);
    return acc;
  }, {});
}

function buildActualEndMap(todoList, rawActualEnds = null) {
  return todoList.reduce((acc, todo) => {
    const rawEnd = rawActualEnds?.[todo.id] ?? todo.actualEndDate;
    const parsedRawEnd = parseDate(rawEnd);
    if (!parsedRawEnd) {
      return acc;
    }

    acc[todo.id] = formatDateKey(parsedRawEnd);
    return acc;
  }, {});
}

function normalizeProject(rawProject) {
  const todos = Array.isArray(rawProject?.todos) ? rawProject.todos : [];
  const input = normalizeProjectInput(
    rawProject?.input ||
      rawProject?.projectInput || {
        goal: rawProject?.goal,
        details: rawProject?.details,
        schedule: rawProject?.schedule
      }
  );

  const statuses = normalizeStatuses(todos, rawProject?.statuses, rawProject?.completed);
  const expectedStarts = buildExpectedStartMap(
    todos,
    rawProject?.expectedStarts || rawProject?.startDates
  );
  const actualStarts = buildActualStartMap(todos, rawProject?.actualStarts);
  const actualEnds = buildActualEndMap(todos, rawProject?.actualEnds);

  return {
    id: String(rawProject?.id || createProjectId()),
    input,
    todos,
    statuses,
    expectedStarts,
    actualStarts,
    actualEnds,
    createdAt: rawProject?.createdAt || new Date().toISOString(),
    updatedAt: rawProject?.updatedAt || new Date().toISOString()
  };
}

function createProjectFromGeneration(result) {
  const todos = Array.isArray(result?.todos) ? result.todos : [];
  return {
    id: createProjectId(),
    input: normalizeProjectInput({
      goal: result?.goal,
      details: result?.details,
      schedule: result?.schedule
    }),
    todos,
    statuses: buildInitialStatuses(todos),
    expectedStarts: buildExpectedStartMap(todos),
    actualStarts: {},
    actualEnds: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

export default function App() {
  const [routePath, setRoutePath] = useState(() => {
    if (typeof window === "undefined") {
      return ROUTE_PROJECT_LIST;
    }

    return normalizeRoutePath(window.location.pathname);
  });
  const [form, setForm] = useState(initialForm);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [language, setLanguage] = useState(LANGUAGE.KO);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [viewMode, setViewMode] = useState(VIEW_MODE.LIST);
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(new Date()));
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const settingsMenuRef = useRef(null);
  const normalizedLanguage = normalizeLanguage(language);
  const text = UI_TEXT[normalizedLanguage];
  const statusLabels = STATUS_LABELS[normalizedLanguage];
  const viewModeLabels = VIEW_MODE_LABELS[normalizedLanguage];
  const weekdayLabels = WEEKDAY_LABELS[normalizedLanguage];
  const locale = normalizedLanguage === LANGUAGE.EN ? "en-US" : "ko-KR";

  const selectedProject = useMemo(() => {
    if (!selectedProjectId) {
      return null;
    }

    return projects.find((project) => project.id === selectedProjectId) || null;
  }, [projects, selectedProjectId]);

  const selectedTodos = selectedProject?.todos || [];
  const selectedStatuses = selectedProject?.statuses || {};
  const selectedExpectedStarts = selectedProject?.expectedStarts || {};
  const selectedActualStarts = selectedProject?.actualStarts || {};
  const selectedActualEnds = selectedProject?.actualEnds || {};

  function updateTodoStatus(todoId, nextStatus) {
    if (!selectedProjectId) {
      return;
    }

    const normalizedStatus = TODO_STATUS_VALUES.includes(nextStatus) ? nextStatus : TODO_STATUS.TODO;
    const todayKey = formatDateKey(new Date());

    setProjects((prevProjects) =>
      prevProjects.map((project) => {
        if (project.id !== selectedProjectId) {
          return project;
        }

        const previousStatus = getTodoStatusFromMap(project.statuses, todoId);
        const nextProject = {
          ...project,
          statuses: {
            ...project.statuses,
            [todoId]: normalizedStatus
          },
          actualStarts: { ...project.actualStarts },
          actualEnds: { ...project.actualEnds },
          updatedAt: new Date().toISOString()
        };

        if (normalizedStatus === TODO_STATUS.DOING && previousStatus !== TODO_STATUS.DOING) {
          if (!nextProject.actualStarts[todoId]) {
            nextProject.actualStarts[todoId] = todayKey;
          }
        }

        if (normalizedStatus === TODO_STATUS.DONE && previousStatus !== TODO_STATUS.DONE) {
          nextProject.actualEnds[todoId] = todayKey;
        }

        if (previousStatus === TODO_STATUS.DONE && normalizedStatus !== TODO_STATUS.DONE) {
          delete nextProject.actualEnds[todoId];
        }

        return nextProject;
      })
    );
  }

  const completedCount = useMemo(() => {
    if (!selectedProject) {
      return 0;
    }

    return selectedProject.todos.filter((todo) => {
      return getTodoStatusFromMap(selectedProject.statuses, todo.id) === TODO_STATUS.DONE;
    }).length;
  }, [selectedProject]);

  const parsedTodos = useMemo(() => {
    return selectedTodos.map((todo) => {
      const status = getTodoStatusFromMap(selectedStatuses, todo.id);
      const originalDeadlineDate = parseDate(todo.deadline);
      const expectedStartKey = selectedExpectedStarts[todo.id] || getDefaultExpectedStartKey(todo);
      const expectedStartDate = parseDate(expectedStartKey);
      const rawActualStart = selectedActualStarts[todo.id] || todo.actualStartDate;
      const actualStartDate = parseDate(rawActualStart);
      const actualStartKey = actualStartDate ? formatDateKey(actualStartDate) : null;
      const rawActualEnd = selectedActualEnds[todo.id] || todo.actualEndDate;
      const actualEndDate = parseDate(rawActualEnd);
      const effectiveDeadlineDate =
        status === TODO_STATUS.DONE ? actualEndDate || originalDeadlineDate : originalDeadlineDate;
      const usesExpectedStart = status === TODO_STATUS.TODO || !actualStartKey;

      let timelineStartDate = usesExpectedStart ? expectedStartDate : actualStartDate;
      if (
        timelineStartDate &&
        effectiveDeadlineDate &&
        toDayStamp(timelineStartDate) > toDayStamp(effectiveDeadlineDate)
      ) {
        timelineStartDate = effectiveDeadlineDate;
      }

      const startDisplayKey = usesExpectedStart ? expectedStartKey : actualStartKey;
      const deadlineDisplayKey = effectiveDeadlineDate
        ? formatDateKey(effectiveDeadlineDate)
        : String(todo.deadline || "").trim() || text.noDate;

      return {
        ...todo,
        status,
        deadlineDate: effectiveDeadlineDate,
        deadlineKey: effectiveDeadlineDate ? formatDateKey(effectiveDeadlineDate) : null,
        timelineStartDate,
        scheduleLabel: `${startDisplayKey || text.noDate} - ${deadlineDisplayKey}`
      };
    });
  }, [selectedTodos, selectedStatuses, selectedExpectedStarts, selectedActualStarts, selectedActualEnds, text.noDate]);

  const dateLabelFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric"
      }),
    [locale]
  );
  const monthLabelFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "long"
      }),
    [locale]
  );

  const ganttData = useMemo(() => {
    const today = new Date();
    const todosWithDate = parsedTodos.filter((todo) => todo.deadlineDate);

    let rangeStart = addDays(today, -1);
    let rangeEnd = addDays(today, 13);

    if (todosWithDate.length > 0) {
      const minStartDate = todosWithDate.reduce((minDate, todo) => {
        const candidate = todo.timelineStartDate || todo.deadlineDate;
        return toDayStamp(candidate) < toDayStamp(minDate) ? candidate : minDate;
      }, todosWithDate[0].timelineStartDate || todosWithDate[0].deadlineDate);
      const maxEndDate = todosWithDate.reduce((maxDate, todo) => {
        return toDayStamp(todo.deadlineDate) > toDayStamp(maxDate) ? todo.deadlineDate : maxDate;
      }, todosWithDate[0].deadlineDate);

      rangeStart = addDays(minStartDate, -1);
      rangeEnd = addDays(maxEndDate, 1);
    }

    const totalDays = Math.max(1, diffInDays(rangeStart, rangeEnd) + 1);
    const items = parsedTodos.map((todo) => {
      if (!todo.deadlineDate) {
        return {
          ...todo,
          hasTimeline: false,
          left: 0,
          width: 0
        };
      }

      const effectiveStart = todo.timelineStartDate || todo.deadlineDate;
      const startOffset = Math.max(0, diffInDays(rangeStart, effectiveStart));
      const endOffset = Math.max(startOffset, diffInDays(rangeStart, todo.deadlineDate));

      return {
        ...todo,
        hasTimeline: true,
        left: (startOffset / totalDays) * 100,
        width: (Math.max(1, endOffset - startOffset + 1) / totalDays) * 100
      };
    });

    const desiredTicks = Math.min(6, totalDays + 1);
    const tickDates = [];
    const seen = new Set();
    for (let index = 0; index < desiredTicks; index += 1) {
      const ratio = desiredTicks === 1 ? 0 : index / (desiredTicks - 1);
      const offset = Math.round((totalDays - 1) * ratio);
      const tickDate = addDays(rangeStart, offset);
      const tickKey = formatDateKey(tickDate);
      if (!seen.has(tickKey)) {
        tickDates.push(tickDate);
        seen.add(tickKey);
      }
    }

    return { items, ticks: tickDates };
  }, [parsedTodos]);

  const todosByDeadline = useMemo(() => {
    const groups = new Map();

    parsedTodos.forEach((todo) => {
      if (!todo.deadlineKey) {
        return;
      }
      if (!groups.has(todo.deadlineKey)) {
        groups.set(todo.deadlineKey, []);
      }
      groups.get(todo.deadlineKey).push(todo);
    });

    return groups;
  }, [parsedTodos]);

  const calendarCells = useMemo(() => {
    const monthStart = startOfMonth(calendarMonth);
    const firstWeekday = monthStart.getDay();
    const gridStartDate = addDays(monthStart, -firstWeekday);
    const today = new Date();

    return Array.from({ length: 42 }, (_, index) => {
      const date = addDays(gridStartDate, index);
      const key = formatDateKey(date);
      return {
        key,
        date,
        isCurrentMonth: date.getMonth() === monthStart.getMonth(),
        isToday: isSameDay(date, today),
        todos: todosByDeadline.get(key) || []
      };
    });
  }, [calendarMonth, todosByDeadline]);

  function shiftCalendarMonth(offset) {
    setCalendarMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  }

  useEffect(() => {
    let isMounted = true;

    async function hydrateFromIndexedDb() {
      try {
        const saved = await readPersistedTodoState();
        if (!isMounted || !saved) {
          return;
        }

        setLanguage(normalizeLanguage(saved.language));

        let normalizedProjects = [];

        if (Array.isArray(saved.projects)) {
          const usedIds = new Set();
          normalizedProjects = saved.projects.map((rawProject) => {
            const normalized = normalizeProject(rawProject);
            let uniqueId = normalized.id;
            while (usedIds.has(uniqueId)) {
              uniqueId = createProjectId();
            }
            usedIds.add(uniqueId);
            return { ...normalized, id: uniqueId };
          });
        } else if (saved.projectInput || Array.isArray(saved.todos)) {
          normalizedProjects = [
            normalizeProject({
              id: saved.id || createProjectId(),
              input: saved.projectInput || {
                goal: saved.goal,
                details: saved.details,
                schedule: saved.schedule
              },
              todos: saved.todos,
              statuses: saved.statuses,
              completed: saved.completed,
              expectedStarts: saved.expectedStarts || saved.startDates,
              actualStarts: saved.actualStarts,
              actualEnds: saved.actualEnds
            })
          ];
        }

        if (normalizedProjects.length > 0) {
          const preferredId = String(saved.selectedProjectId || "");
          const hasPreferred = normalizedProjects.some((project) => project.id === preferredId);
          setProjects(normalizedProjects);
          setSelectedProjectId(hasPreferred ? preferredId : normalizedProjects[0].id);
        }
      } catch {
        try {
          await clearPersistedTodoState();
        } catch {
          // ignore IndexedDB cleanup failures
        }
      } finally {
        if (isMounted) {
          setIsHydrated(true);
        }
      }
    }

    hydrateFromIndexedDb();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    async function persistToIndexedDb() {
      try {
        const selectedId = projects.some((project) => project.id === selectedProjectId)
          ? selectedProjectId
          : projects[0]?.id ?? null;

        await writePersistedTodoState({
          projects,
          selectedProjectId: selectedId,
          language: normalizedLanguage
        });
      } catch {
        // ignore IndexedDB persistence failures
      }
    }

    persistToIndexedDb();
  }, [isHydrated, projects, selectedProjectId, normalizedLanguage]);

  useEffect(() => {
    if (projects.length === 0) {
      if (selectedProjectId !== null) {
        setSelectedProjectId(null);
      }
      return;
    }

    if (!projects.some((project) => project.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  useEffect(() => {
    const deadlines = parsedTodos
      .map((todo) => todo.deadlineDate)
      .filter((date) => Boolean(date))
      .sort((left, right) => left.getTime() - right.getTime());

    if (deadlines.length > 0) {
      setCalendarMonth(startOfMonth(deadlines[0]));
      return;
    }

    setCalendarMonth(startOfMonth(new Date()));
  }, [parsedTodos, selectedProjectId]);

  useEffect(() => {
    if (!isSettingsOpen || typeof document === "undefined") {
      return () => {};
    }

    const closeOnOutsideClick = (event) => {
      if (!settingsMenuRef.current?.contains(event.target)) {
        setIsSettingsOpen(false);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setIsSettingsOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isSettingsOpen]);

  useEffect(() => {
    setIsSettingsOpen(false);
  }, [routePath]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return () => {};
    }

    const syncRouteFromLocation = () => {
      const normalized = normalizeRoutePath(window.location.pathname);
      if (window.location.pathname !== normalized) {
        window.history.replaceState({}, "", normalized);
      }
      setRoutePath(normalized);
    };

    syncRouteFromLocation();
    window.addEventListener("popstate", syncRouteFromLocation);
    return () => window.removeEventListener("popstate", syncRouteFromLocation);
  }, []);

  function moveToRoute(targetPath) {
    if (typeof window === "undefined") {
      setRoutePath(normalizeRoutePath(targetPath));
      return;
    }

    const normalized = normalizeRoutePath(targetPath);
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, "", normalized);
    }
    setRoutePath(normalized);
  }

  function onChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function moveToNewProjectPage() {
    setError("");
    setIsSettingsOpen(false);
    moveToRoute(ROUTE_NEW_PROJECT);
  }

  function moveToProjectListPage() {
    setError("");
    setIsSettingsOpen(false);
    moveToRoute(ROUTE_PROJECT_LIST);
  }

  function toggleSettingsMenu() {
    setIsSettingsOpen((prev) => !prev);
  }

  function selectLanguage(nextLanguage) {
    setLanguage(nextLanguage);
    setIsSettingsOpen(false);
  }

  function getDeleteProjectConfirmMessage(projectTitle) {
    if (normalizedLanguage === LANGUAGE.EN) {
      return `Delete project "${projectTitle}"?`;
    }
    return `"${projectTitle}" 프로젝트를 삭제할까요?`;
  }

  function deleteProject(projectId) {
    const targetProject = projects.find((project) => project.id === projectId);
    if (!targetProject) {
      return;
    }

    const projectTitle = targetProject.input.goal || text.untitledProject;
    const shouldDelete = typeof window === "undefined" || window.confirm(getDeleteProjectConfirmMessage(projectTitle));
    if (!shouldDelete) {
      return;
    }

    const nextProjects = projects.filter((project) => project.id !== projectId);
    setProjects(nextProjects);

    if (selectedProjectId === projectId) {
      setSelectedProjectId(nextProjects[0]?.id ?? null);
    }
  }

  function formatProjectCount(count) {
    return text.countSuffix ? `${count}${text.countSuffix}` : String(count);
  }

  function formatDoneCount(doneCount, totalCount) {
    return `${doneCount} / ${totalCount} ${text.doneSuffix}`.trim();
  }

  function formatCalendarMoreLabel(moreCount) {
    if (normalizedLanguage === LANGUAGE.KO) {
      return `+${moreCount}${text.calendarMoreSuffix}`;
    }
    return `+${moreCount} ${text.calendarMoreSuffix}`;
  }

  function renderSettingsMenu() {
    return (
      <div className="settings-menu" ref={settingsMenuRef}>
        <button
          type="button"
          className={`settings-btn ${isSettingsOpen ? "active" : ""}`}
          onClick={toggleSettingsMenu}
          aria-expanded={isSettingsOpen}
          aria-controls="language-settings-panel"
        >
          {text.settingsButton}
        </button>

        {isSettingsOpen && (
          <section
            id="language-settings-panel"
            className="settings-panel"
            role="dialog"
            aria-label={text.settingsTitle}
          >
            <h3>{text.settingsTitle}</h3>
            <p>{text.settingsLanguageHint}</p>
            <div className="settings-options" role="radiogroup" aria-label={text.languageLabel}>
              {LANGUAGE_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={normalizedLanguage === option}
                  className={`settings-option ${normalizedLanguage === option ? "active" : ""}`}
                  onClick={() => selectLanguage(option)}
                >
                  <span>{LANGUAGE_LABELS[option]}</span>
                  {normalizedLanguage === option && (
                    <span className="settings-option-state">{text.settingsSelected}</span>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/generate-todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, language: normalizedLanguage })
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || text.generateError);
      }

      const newProject = createProjectFromGeneration(result);
      setProjects((prev) => [newProject, ...prev]);
      setSelectedProjectId(newProject.id);
      setViewMode(VIEW_MODE.LIST);
      setForm(initialForm);
      moveToRoute(ROUTE_PROJECT_LIST);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  if (routePath === ROUTE_NEW_PROJECT) {
    return (
      <main className="page-shell">
        <div className="top-bar">{renderSettingsMenu()}</div>
        <section className="hero">
          <p className="eyebrow">{text.newProjectEyebrow}</p>
          <h1>{text.newProjectTitle}</h1>
          <div className="hero-actions">
            <button type="button" className="secondary-btn" onClick={moveToProjectListPage}>
              {text.backToList}
            </button>
          </div>
        </section>

        <section className="panel form-panel">
          <form onSubmit={onSubmit} className="project-form">
            <label>
              {text.formGoalLabel}
              <input
                name="goal"
                value={form.goal}
                onChange={onChange}
                placeholder={text.formGoalPlaceholder}
                required
              />
            </label>

            <label>
              {text.formDetailsLabel}
              <textarea
                name="details"
                value={form.details}
                onChange={onChange}
                placeholder={text.formDetailsPlaceholder}
                rows={4}
                required
              />
            </label>

            <label>
              {text.formScheduleLabel}
              <input
                name="schedule"
                value={form.schedule}
                onChange={onChange}
                placeholder={text.formSchedulePlaceholder}
                required
              />
            </label>

            <button type="submit" disabled={isLoading}>
              {isLoading ? text.submitLoading : text.submitIdle}
            </button>
          </form>
        </section>

        {error && <p className="error-box">{error}</p>}
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="top-bar">{renderSettingsMenu()}</div>
      <section className="hero">
        <p className="eyebrow">{text.aiPmEyebrow}</p>
        <h1>{text.mainTitle}</h1>
        <div className="hero-actions">
          <button type="button" className="secondary-btn" onClick={moveToNewProjectPage}>
            {text.newProjectButton}
          </button>
        </div>
      </section>

      {projects.length > 0 && (
        <section className="panel projects-panel">
          <div className="projects-header">
            <h2>{text.projectsHeader}</h2>
            <span>{formatProjectCount(projects.length)}</span>
          </div>

          <ul className="project-list">
            {projects.map((project) => {
              const doneCount = project.todos.filter((todo) => {
                return getTodoStatusFromMap(project.statuses, todo.id) === TODO_STATUS.DONE;
              }).length;
              const projectTitle = project.input.goal || text.untitledProject;

              return (
                <li key={project.id} className="project-row">
                  <button
                    type="button"
                    className={`project-item ${project.id === selectedProjectId ? "active" : ""}`}
                    onClick={() => setSelectedProjectId(project.id)}
                  >
                    <strong>{projectTitle}</strong>
                    <small>{project.input.schedule || text.noScheduleInfo}</small>
                    <span>
                      {formatDoneCount(doneCount, project.todos.length)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="project-delete-btn"
                    onClick={() => deleteProject(project.id)}
                    aria-label={`${text.deleteProjectAria}: ${projectTitle}`}
                    title={text.deleteProjectButton}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {projects.length === 0 && (
        <section className="panel empty-panel">
          <p>{text.emptyProjects}</p>
        </section>
      )}

      {selectedProject && (
        <section className="panel summary-panel">
          <h2>{text.selectedProject}</h2>
          <p>
            <strong>{text.labelGoal}:</strong> {selectedProject.input.goal}
          </p>
          <p>
            <strong>{text.labelDetails}:</strong> {selectedProject.input.details}
          </p>
          <p>
            <strong>{text.labelSchedule}:</strong> {selectedProject.input.schedule}
          </p>
        </section>
      )}

      {selectedProject && selectedTodos.length > 0 && (
        <section className="panel todo-panel">
          <div className="todo-header">
            <h2>{text.todoListTitle}</h2>
            <span>
              {formatDoneCount(completedCount, selectedTodos.length)}
            </span>
          </div>

          <div className="view-switch">
            {VIEW_MODE_OPTIONS.map((mode) => (
              <button
                key={mode}
                type="button"
                className={`view-tab ${viewMode === mode ? "active" : ""}`}
                onClick={() => setViewMode(mode)}
              >
                {viewModeLabels[mode]}
              </button>
            ))}
          </div>

          {viewMode === VIEW_MODE.LIST && (
            <ul className="todo-list">
              {parsedTodos.map((todo) => (
                <li key={todo.id} className={`todo-item status-${todo.status.toLowerCase()}`}>
                  <div className="todo-item-content">
                    <h3>{todo.title}</h3>
                    <p>{todo.description}</p>
                    <small>
                      {text.schedulePrefix}: {todo.scheduleLabel}
                    </small>

                    <div className="status-row">
                      <span className={`status-badge status-badge-${todo.status.toLowerCase()}`}>
                        {statusLabels[todo.status]}
                      </span>
                      <select
                        value={todo.status}
                        onChange={(event) => updateTodoStatus(todo.id, event.target.value)}
                        className="status-select"
                      >
                        {TODO_STATUS_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {statusLabels[option]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {viewMode === VIEW_MODE.GANTT && (
            <div className="gantt-chart">
              <div className="gantt-scale">
                {ganttData.ticks.map((tickDate) => (
                  <span key={formatDateKey(tickDate)}>{dateLabelFormatter.format(tickDate)}</span>
                ))}
              </div>

              <div className="gantt-rows">
                {ganttData.items.map((todo) => (
                  <article key={todo.id} className="gantt-row">
                    <div className="gantt-task-meta">
                      <strong>{todo.title}</strong>
                      <small>
                        {text.schedulePrefix}: {todo.scheduleLabel}
                      </small>
                    </div>
                    <div className="gantt-track">
                      {todo.hasTimeline ? (
                        <div
                          className={`gantt-bar status-${todo.status.toLowerCase()}`}
                          style={{
                            left: `${todo.left}%`,
                            width: `${todo.width}%`
                          }}
                        >
                          <span>{statusLabels[todo.status]}</span>
                        </div>
                      ) : (
                        <div className="gantt-missing">{text.missingDateInChart}</div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {viewMode === VIEW_MODE.CALENDAR && (
            <div className="calendar-chart">
              <div className="calendar-toolbar">
                <button type="button" className="calendar-nav-btn" onClick={() => shiftCalendarMonth(-1)}>
                  {text.prevMonth}
                </button>
                <h3>{monthLabelFormatter.format(calendarMonth)}</h3>
                <button type="button" className="calendar-nav-btn" onClick={() => shiftCalendarMonth(1)}>
                  {text.nextMonth}
                </button>
              </div>

              <div className="calendar-weekdays">
                {weekdayLabels.map((weekday) => (
                  <span key={weekday}>{weekday}</span>
                ))}
              </div>

              <div className="calendar-grid">
                {calendarCells.map((cell) => (
                  <article
                    key={cell.key}
                    className={`calendar-cell ${cell.isCurrentMonth ? "" : "other-month"} ${
                      cell.isToday ? "today" : ""
                    }`}
                  >
                    <div className="calendar-day">{cell.date.getDate()}</div>
                    <ul className="calendar-task-list">
                      {cell.todos.slice(0, 3).map((todo) => (
                        <li
                          key={todo.id}
                          className={`calendar-task status-${todo.status.toLowerCase()}`}
                          title={`${todo.title} (${statusLabels[todo.status]})`}
                        >
                          <span className="calendar-task-status">{statusLabels[todo.status]}</span>
                          {todo.title}
                        </li>
                      ))}
                      {cell.todos.length > 3 && (
                        <li className="calendar-task-more">
                          {formatCalendarMoreLabel(cell.todos.length - 3)}
                        </li>
                      )}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
