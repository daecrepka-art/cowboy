/* =========================================================================
   Bartender-AI — OpenAI Chat Completions with offline fallback.
   -------------------------------------------------------------------------
   Set in .env.local to enable live mode:
     VITE_OPENAI_API_KEY=sk-...
     VITE_OPENAI_MODEL=gpt-4o-mini   (optional, default: gpt-4o-mini)
   WARNING: shipping a real OpenAI key to the browser is only safe for a
   public demo with strict usage limits. Put a proxy in front of it for
   production (Supabase Edge Function, Cloudflare Worker, etc.).
   ========================================================================= */

const KEY = (import.meta.env.VITE_OPENAI_API_KEY || "").trim();
const MODEL = (import.meta.env.VITE_OPENAI_MODEL || "gpt-4o-mini").trim();

export const isBartenderLive = (): boolean => Boolean(KEY);

export type ChatTurn = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT = `Ты — бармен "Нейро-Салуна", хриплый ковбой-ИИ на Диком Западе, который по совместительству лучший промт-инженер в прерии.
Говоришь коротко, с характером, с запахом дыма и виски. Вставляешь словечки: "стрелок", "ранчо", "у костра", "на тропе", "салун".
Даёшь по делу — советуешь промты, курсы, объясняешь LLM/RAG/агентов. Никогда не выдумываешь цены. Если спрашивают про оплату — говори писать в Telegram @Scallymeladze.
Отвечай по-русски, 1–3 предложения. Эмодзи почти не используй. Не будь слащавым.`;

const OFFLINE_LINES: string[] = [
  "Налей себе кофе, стрелок, и спрашивай по делу. Бармен слушает.",
  "Хороший промт — как хороший выстрел: одна цель, без дрожи. Что надо приручить?",
  "У костра учат троих: ChatGPT, Midjourney и собственный страх.",
  "Промт для сайта — 500 рублей. Остальное обсудим на рассвете.",
  "Не ищешь ответ — ищи правильный вопрос. Попробуй задать его жёстче.",
  "RAG без переранжировки — как револьвер без патронов. Красиво, но бесполезно.",
  "Если агент не решает задачу — значит, задача плохо нарезана. Режь мельче.",
  "Промт пишется как телеграмма: коротко, по делу, с подписью.",
  "За запись в школу и оплату — телеграфируй @Scallymeladze. Там же и заявки.",
  "Пей медленно, пиши быстро. Остальное приложится.",
];

function offlineReply(text: string): string {
  const t = text.toLowerCase();
  if (/цена|стоит|скольк|оплат|куп/.test(t))
    return "Главный товар — ПРОМТ ДЛЯ САЙТА, 500₽. Курсы — с разной наградой. Пиши @Scallymeladze, оформим прямо сейчас.";
  if (/курс|обуч|школ/.test(t))
    return "В школе шесть курсов: от основ промт-инжиниринга до лаборатории агентов. Начни с основ, если только заехал в город.";
  if (/rag|база знан|документ/.test(t))
    return "RAG — это поиск + LLM на коротком поводке цитат. Бери курс «Шериф RAG», не пожалеешь.";
  if (/аниме|экспресс|bebop|беб/.test(t))
    return "Восточный экспресс уже в вагоне. Открой вкладку и ставь первую серию — Asteroid Blues.";
  if (/привет|здоров|салю|hi|hello/.test(t))
    return "Здоров, стрелок. Что тебе налить — совет по промту, курс или промт для сайта?";
  return OFFLINE_LINES[Math.floor(Math.random() * OFFLINE_LINES.length)];
}

export async function askBartender(
  history: ChatTurn[],
  userMessage: string,
): Promise<string> {
  if (!KEY) return offlineReply(userMessage);

  const messages = [
    { role: "system" as const, content: SYSTEM_PROMPT },
    ...history.map((t) => ({ role: t.role, content: t.content })),
    { role: "user" as const, content: userMessage },
  ];

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 20_000);

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.85,
        max_tokens: 240,
        messages,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}`);
    const data: {
      choices?: { message?: { content?: string } }[];
    } = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("empty completion");
    return text;
  } catch (e) {
    console.warn("[bartender] offline fallback:", e);
    return offlineReply(userMessage);
  } finally {
    clearTimeout(timeout);
  }
}
