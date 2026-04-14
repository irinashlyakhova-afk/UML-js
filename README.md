# Текст в UML на JavaScript (Netlify)

Проект переведен на JavaScript для деплоя в Netlify:
- статический фронтенд: `public/`
- serverless API: `netlify/functions/generate-uml.js`

## Локальный запуск

1. Установи зависимости:
   `npm install`
2. Задай переменные окружения (PowerShell):
   - `$env:GEMINI_API_KEY="your_api_key_here"`
   - `$env:ACCESS_CODE="your_access_code_here"`
3. Запусти локальный Netlify dev-сервер:
   `npm start`

Открой в браузере: `http://localhost:8888/`

## Деплой в Netlify

1. Подключи репозиторий в Netlify.
2. Убедись, что используется `netlify.toml` из проекта:
   - Publish directory: `public`
   - Functions directory: `netlify/functions`
3. Добавь переменные окружения в Netlify Site settings:
   - `GEMINI_API_KEY`
   - `ACCESS_CODE`
4. Запусти деплой.
