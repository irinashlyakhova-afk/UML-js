const ACCESS_CODE_ENV_KEY = "ACCESS_CODE";

const PROMPT_PREFIX = [
  "Работай как опытный системный аналитик с опытом создания UML Sequence диаграмм более 15 лет.",
  "Задача: тебе нужно сделать UML диаграмму в формате кода PlantUML для Use Case:",
  "",
  "Генерация PlantUML для UML-Sequence диаграммы должна быть по предоставленному Use Case.",
  "На UML-диаграмме покажи:",
  "+ всех участников процесса: пользователи, веб-приложения, Backend, внешние системы. Если в тексте Use Case есть описание микросервисов, сервисов, файловых хранилищ, брокеров и баз данных, то показывай их отдельно.",
  "+ В PlantUML при описании участников базы данные - database, брокер - queue",
  "+ бары активации - когда события начинается и завершается. Важно - если бар активации открылся, то он должен быть деактивирован, как процесс закончится.",
  "+ может быть так, что компонент запустит функцию внутри себя и тогда будут два бара активации.",
  "+ Если компонент вызывает сам себя, то должен быть тоже бар активации поверх другого бара активации.",
  "+ Все линии жизни должны иметь бары активации, когда они начинают работать. Самый первый бар, который начинает запускать первое событие - тоже.",
  "+ вправо обычные стрелки ->, которые подписаны глаголами и названиями вызовов конкретных методов. Если метода к бэкенду нет, но он должен быть, подставь [рекомендуется указать API метод] на языке описания use case. Пример: Зарегистрировать пользователя POST /users.",
  "+ стрелки ответов (сообщений в ответ на запросы) должны быть пунктирные -->. В ответ всегда данные или сообщения.",
  "+ показывать альтернативные сценарии и обработку ошибок, если только это есть в описании Use Case. Иначе - не надо.",
  "+ На брокерах бары активации не делать.",
  "",
  "Правило консистентности: на брокерах бары активации не делать.",
  "",
  "Верни результат СТРОГО в формате JSON с полями 'uml_code' (только код PlantUML) и 'diagram_type' (значение 'sequence').",
  "Не добавляй markdown (никаких ```), комментарии и пояснения вне JSON."
].join("\n");

const jsonHeaders = {
  "Content-Type": "application/json"
};

function buildResponse(statusCode, body) {
  return {
    statusCode,
    headers: jsonHeaders,
    body: JSON.stringify(body)
  };
}

function buildPrompt(description) {
  return `${PROMPT_PREFIX} ${description}`;
}

async function callGemini(prompt, apiKey) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        generationConfig: {
          responseMimeType: "application/json"
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ]
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return text.trim();
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return buildResponse(405, { error: "Method Not Allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY || "";
  const expectedAccessCode = (process.env[ACCESS_CODE_ENV_KEY] || "").trim();

  if (!apiKey) {
    return buildResponse(500, { error: "Server is not configured: GEMINI_API_KEY is missing." });
  }

  if (!expectedAccessCode) {
    return buildResponse(403, { error: "Доступ запрещен: код доступа не настроен." });
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return buildResponse(400, { error: "Invalid JSON body." });
  }

  const description = String(payload.description || "").trim();
  const accessCode = String(payload.access_code || "").trim();

  if (!accessCode || accessCode !== expectedAccessCode) {
    return buildResponse(403, { error: "Доступ запрещен: неверный код доступа." });
  }

  if (!description) {
    return buildResponse(400, { error: "Введите описание диаграммы." });
  }

  try {
    const raw = await callGemini(buildPrompt(description), apiKey);
    let umlCode = raw;

    try {
      const parsed = JSON.parse(raw);
      umlCode = (parsed.uml_code || "").trim();
    } catch {
      // Keep raw text when model does not return valid JSON.
    }

    return buildResponse(200, { uml_code: umlCode, diagram_type: "sequence" });
  } catch (error) {
    return buildResponse(500, { error: `Ошибка генерации: ${error.message}` });
  }
}
