# Graph Report - loft-auth-222-admin  (2026-12-04)

## Corpus Check
- 146 files · ~82,165 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: .css 2, (none) 1)

## Summary
- 916 nodes · 2670 edges · 24 communities (21 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b898ec8e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- AnalyticsPage.tsx
- Иконки и справочники
- t
- adminLive.ts
- useAdminLanguage
- OrdersPage.tsx
- App.tsx
- LOFT Admin — техническая архитектура
- Браузерные проверки
- Типы клиентского кода
- Типы инструментов сборки
- Типы серверного кода
- Настройки TypeScript
- DashboardPage.tsx
- Security architecture — 6 November 2026
- DESIGN_SYSTEM.md
- TESTING.md
- CACHING.md
- LOFT Admin — подготовка Security 2.2.2
- test-local-password-flags.mjs
- react
- lucide-react
- test-local-password-flags.py

## God Nodes (most connected - your core abstractions)
1. `useAdminLanguage()` - 90 edges
2. `t()` - 77 edges
3. `tx()` - 71 edges
4. `react` - 49 edges
5. `uiError()` - 43 edges
6. `OrdersPage()` - 32 edges
7. `useLocalTimeZone()` - 31 edges
8. `lucide-react` - 31 edges
9. `useAdminRefresh()` - 30 edges
10. `DashboardPage()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `4. Данные, RPC и Storage` --references--> `readAll()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/readAll.ts
- `Интерфейс и состояние` --references--> `ResourceCache`  [INFERRED]
  AGENTS.md → src/lib/resourceCache.ts
- `3. Маршруты и состояние` --references--> `getCurrentUser()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/auth.ts
- `8. Время, локализация и аналитика` --references--> `t()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/i18n.ts
- `3. Маршруты и состояние` --references--> `parentRoute()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/adminNavigation.ts

## Import Cycles
- None detected.

## Communities (24 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.06
Nodes (44): react-icons@^5.7.0, devDependencies, eslint@^10.3.0, @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.2, globals@^17.6.0, tailwindcss@^4.3.0 (+36 more)

### Community 1 - "AnalyticsPage.tsx"
Cohesion: 0.09
Nodes (37): adminDate(), adminTime(), analyticsCacheApi, AnalyticsCacheEntry, AnalyticsPeriod, BrandStat, CategoryStat, chinaCacheApi (+29 more)

### Community 2 - "Иконки и справочники"
Cohesion: 0.05
Nodes (56): CategoryIcon(), CategoryIconProps, ICON_MAP, resolveCategoryIcon(), GROUP_LABELS, GROUP_ORDER, IconPicker(), IconPickerProps (+48 more)

### Community 3 - "t"
Cohesion: 0.07
Nodes (58): client(), AdminLanguagePicker(), loadWidget(), Props, Turnstile, TurnstileField(), Window, adminSessionLimitsEnabled (+50 more)

### Community 4 - "adminLive.ts"
Cohesion: 0.06
Nodes (32): 7. Кеш и Realtime, headers, jwt, stored, user, typescript@~6.0.2, typescript, ProtectedLayout() (+24 more)

### Community 5 - "useAdminLanguage"
Cohesion: 0.06
Nodes (62): Интерфейс и состояние, Компоненты и точки переиспользования, AdminAddButton(), AdminDialog(), stack, AdminHeaderActions(), ContentSkeleton(), PageSkeleton() (+54 more)

### Community 6 - "OrdersPage.tsx"
Cohesion: 0.08
Nodes (64): 8. Время, локализация и аналитика, CancelOrderModal(), AdminNotification, NotificationBell(), seenStorageKey(), labels, OrderHistory(), adminDateTime() (+56 more)

### Community 7 - "App.tsx"
Cohesion: 0.07
Nodes (46): react-dom@^19.2.6, react, react-dom, App(), AdminHeaderShell(), AnimatedRoutes(), captureOutgoingPage(), content() (+38 more)

### Community 8 - "LOFT Admin — техническая архитектура"
Cohesion: 0.10
Nodes (21): 10. Развёртывание и проверки, 1. Общая схема и граница репозитория, 2. Технологии и структура, 3. Маршруты и состояние, 4. Данные, RPC и Storage, 5. Авторизация и серверный endpoint, 6. Реальные направления операций, 9. Фоновые задачи и рассылки (+13 more)

### Community 9 - "Браузерные проверки"
Cohesion: 0.08
Nodes (27): card(), heading(), live(), Motion, MotionWindow, openCatalog(), recordCount(), routeCases (+19 more)

### Community 11 - "Типы клиентского кода"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 12 - "Типы инструментов сборки"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 13 - "Типы серверного кода"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, lib, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters (+6 more)

### Community 15 - "Настройки TypeScript"
Cohesion: 0.33
Nodes (5): compilerOptions, rewriteRelativeImportExtensions, types, files, references

### Community 17 - "DashboardPage.tsx"
Cohesion: 0.07
Nodes (52): AdminMenuRows(), DashboardHeaderActions(), HeaderSlot, pageIcons, settingsIcons, Collapse(), JeansIcon(), JeansIconProps (+44 more)

### Community 18 - "Security architecture — 6 November 2026"
Cohesion: 0.29
Nodes (6): Deployment order, Inventory and payments, Notifications and monitoring, Security architecture — 6 November 2026, Sessions, registration and files, Validation and limits

### Community 19 - "DESIGN_SYSTEM.md"
Cohesion: 0.05
Nodes (45): Telegram и рассылки, Данные и безопасность, Контекст перед задачей, Правила работы с LOFT Admin, Проверки и отчёт, LOFT Admin — действующая дизайн-система, Адаптивность и доступность, Анимации: точные значения и отличия от клиента (+37 more)

### Community 23 - "LOFT Admin — подготовка Security 2.2.2"
Cohesion: 0.14
Nodes (11): Шаблоны писем LOFT Admin, LOFT Admin — ручная настройка Cloudflare Turnstile, LOFT Admin — ручная настройка Resend, LOFT Admin — подготовка Security 2.2.2, Resend и Supabase Dashboard, Turnstile и порядок выкладки, Восстановление и предоставление прав, Журналы (+3 more)

### Community 24 - "test-local-password-flags.mjs"
Cohesion: 0.05
Nodes (29): handler(), handler(), handler(), @supabase/supabase-js, admin, owner, recovery, url (+21 more)

### Community 26 - "react"
Cohesion: 0.19
Nodes (15): getAdminLocale(), AdminTheme, applyThemeToDom(), currentTheme, getTheme(), listeners, setTheme(), subscribe() (+7 more)

### Community 28 - "lucide-react"
Cohesion: 0.10
Nodes (32): dependencies, lucide-react@^1.17.0, react@^19.2.6, react-router-dom@7.18.2, sonner@^2.0.7, @supabase/supabase-js@2.108.1, lucide-react, react-router-dom (+24 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.tsx` to `package.json`, `AnalyticsPage.tsx`, `Иконки и справочники`, `t`, `adminLive.ts`, `useAdminLanguage`, `OrdersPage.tsx`, `LOFT Admin — техническая архитектура`, `DashboardPage.tsx`, `DESIGN_SYSTEM.md`, `react`, `lucide-react`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.061170212765957445 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `Браузерные проверки` to `package.json`, `adminLive.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `AnalyticsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09178743961352658 - nodes in this community are weakly interconnected._
- **Why does `@supabase/supabase-js` connect `test-local-password-flags.mjs` to `package.json`, `t`, `lucide-react`, `adminLive.ts`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `Иконки и справочники` be split into smaller, more focused modules?**
  _Cohesion score 0.052464947987336044 - nodes in this community are weakly interconnected._
- **Should `t` be split into smaller, more focused modules?**
  _Cohesion score 0.07246376811594203 - nodes in this community are weakly interconnected._