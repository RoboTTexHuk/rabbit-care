<!-- 323ccb81-d2cc-4963-9089-396c1dadd74f e1b96c94-d666-42d6-9e87-ddbf2e14e687 -->
# Rabbyt Road — HTML + JS (обновлённый план v2)

## Технологии

- Чистый HTML5 + CSS + ES‑модули JS (без фреймворков и сборки)
- IndexedDB через localForage (CDN)
- Chart.js (CDN) для графика веса
- MiniSearch/Fuse.js (CDN) для локального FAQ‑поиска
- MCP: Flux1‑Schnell для генерации аватаров и иконок

## Структура проекта (`/Users/oleggrinev/Dev/secondfactory/rabbyway`)

- `index.html`: shell SPA, нижняя навигация, секции‑экраны (hash‑роутинг)
- `css/styles.css`: палитра Rabbyt Road, градиенты, стеклянные карточки, mobile‑first
- `js/app.js`: инициализация, загрузка данных, подключение роутера
- `js/router.js`: hash‑роутер, показ/скрытие секций
- `js/state.js`: простой pub/sub store состояния
- `js/storage.js`: localForage CRUD, импорт/экспорт JSON
- `js/scoring.js`: дневной/недельный балл, `moodFromScore`
- `js/assistant.js`: «Быстрые советы» — FAQ поиск + опц. HuggingFace Inference по токену
- `js/pages/`: `dashboard.js`, `tasks.js`, `weights.js`, `tips.js`, `settings.js`, `profile.js`
- `js/ui/`: `AvatarMood.js`, `TaskList.js`, `ScoreRing.js`, `WeightChart.js`, `MoodBadge.js`, `Modal.js`
- `assets/avatars/*.png`, `assets/icons/*.svg`: сгенерированные MCP визуалы
- `scripts/generate-assets.md`: промпты/инструкции для генерации ассетов через MCP

## Данные (контракты через JSDoc)

- Rabbit: `{ id, name, breed?, birthDate?, photoUrl? }`
- CareTask: `{ id, code:'feed'|'water'|'clean'|'exercise'|'groom'|'vaccine', title, weight, mandatory }`
- CareLog: `{ id, rabbitId, taskId, date(YYYY-MM-DD), done, note? }`
- WeightEntry: `{ id, rabbitId, date, grams }`
- Achievement: `{ id, title, desc, earnedAt }`
- Mood: `'happy'|'energetic'|'calm'|'tired'|'sad'`

## Скоуринг и настроение

- Дневной балл = (выполненные обязательные веса / сумма обязательных) × 100
- careScore = среднее за 7 дней
- Пороги: ≥85 happy; 70–84 energetic; 50–69 calm; 30–49 tired; <30 sad
```js
// js/scoring.js
export function moodFromScore(score){
  if (score>=85) return 'happy';
  if (score>=70) return 'energetic';
  if (score>=50) return 'calm';
  if (score>=30) return 'tired';
  return 'sad';
}
```


## Экраны

- Dashboard: аватар‑настроение, чеклист «сегодня», серия, мини‑график
- Tasks: отметки по задачам, заметки
- Profile: карточка кролика, возраст, фото
- Weights: график веса (Chart.js), быстрый ввод граммов
- Tips: чат «Быстрые советы», быстрые темы; локальный FAQ или HF (если токен)
- Settings: тема/палитра, импорт/экспорт JSON, ввод HF‑токена

## MCP — шаги генерации ассетов

- Аватары настроений (512×512 PNG): `happy|energetic|calm|tired|sad`
  - Модель: Flux1‑Schnell
  - Prompt (база): «kawaii rabbit avatar, plush toy style, juicy vibrant gradients, glossy highlights, big expressive eyes, rabbyt road style, clean background, mobile‑friendly, high contrast», добавить настроение
  - Сохранить как: `assets/avatars/{mood}.png`
- Иконки (SVG) в том же стиле: feed, water, clean, exercise, groom, vaccine, weight, calendar, achievements → `assets/icons/*.svg`

## Запуск

- Открыть `index.html` в браузере; данные в IndexedDB; без офлайна/пушей

## To‑dos (актуальные)

- [ ] Создать `index.html` и базовые секции/навигацию
- [ ] Добавить `css/styles.css` с палитрой Rabbyt Road
- [ ] Реализовать hash‑роутер и простой store (pub/sub)
- [ ] Добавить localForage, CRUD, импорт/экспорт JSON
- [ ] Добавить расчёты очков и настроение
- [ ] Реализовать `AvatarMood`, `ScoreRing`, `MoodBadge`
- [ ] Экран Dashboard: чеклист «сегодня», серия, мини‑график
- [ ] Экран Tasks: отметки/заметки по задачам
- [ ] Экран Weights: график веса (Chart.js)
- [ ] Экран Tips: чат «Быстрые советы» (FAQ/HF)
- [ ] Экран Settings: тема, импорт/экспорт, HF‑токен
- [ ] Сгенерировать аватары/иконки через MCP и сохранить в `assets`
- [ ] Полировка адаптивности и доступности

