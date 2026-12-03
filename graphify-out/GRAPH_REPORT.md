# Graph Report - loft-auth-222-admin  (2026-12-03)

## Corpus Check
- 141 files · ~80,224 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: .css 2, (none) 1)

## Summary
- 896 nodes · 2595 edges · 33 communities (29 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `66880e49`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- devDependencies
- AnalyticsPage.tsx
- Иконки и справочники
- t
- supabase.ts
- tx
- OrdersPage.tsx
- App.tsx
- LOFT Admin — техническая архитектура
- Браузерные проверки
- test-local-auth-hardening.mjs
- Типы клиентского кода
- Типы инструментов сборки
- Типы серверного кода
- overrides
- Настройки TypeScript
- theme.ts
- DashboardPage.tsx
- Security architecture — 6 November 2026
- useAdminLanguage
- TESTING.md
- deploymentEnabled
- CACHING.md
- LOFT Admin — подготовка Security 2.2.2
- vite.config.ts
- @playwright/test
- sonner
- scripts
- i18n.ts
- supabase.ts
- test-local-password-flags.py
- LOFT Admin — действующая дизайн-система
- sonner

## God Nodes (most connected - your core abstractions)
1. `useAdminLanguage()` - 90 edges
2. `t()` - 75 edges
3. `tx()` - 71 edges
4. `react` - 48 edges
5. `uiError()` - 43 edges
6. `OrdersPage()` - 32 edges
7. `useLocalTimeZone()` - 31 edges
8. `useAdminRefresh()` - 30 edges
9. `lucide-react` - 30 edges
10. `DashboardPage()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Интерфейс и состояние` --references--> `ResourceCache`  [INFERRED]
  AGENTS.md → src/lib/resourceCache.ts
- `7. Кеш и Realtime` --references--> `ResourceCache`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/resourceCache.ts
- `7. Кеш и Realtime` --references--> `useAdminRefresh()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/adminLive.ts
- `4. Данные, RPC и Storage` --references--> `readAll()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/readAll.ts
- `4. Данные, RPC и Storage` --references--> `privateFile()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/supabase.ts

## Import Cycles
- None detected.

## Communities (33 total, 4 thin omitted)

### Community 0 - "devDependencies"
Cohesion: 0.12
Nodes (25): devDependencies, eslint@^10.3.0, @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.2, globals@^17.6.0, tailwindcss@^4.3.0, @types/node@^24.12.3 (+17 more)

### Community 1 - "AnalyticsPage.tsx"
Cohesion: 0.11
Nodes (33): adminDate(), adminTime(), analyticsCacheApi, AnalyticsCacheEntry, AnalyticsPeriod, BrandStat, CategoryStat, DailyStatsEntry (+25 more)

### Community 2 - "Иконки и справочники"
Cohesion: 0.07
Nodes (36): CategoryIconProps, ICON_MAP, resolveCategoryIcon(), GROUP_LABELS, GROUP_ORDER, IconPickerProps, BackpackIcon, BeanieIcon (+28 more)

### Community 3 - "t"
Cohesion: 0.10
Nodes (47): loadWidget(), Props, Turnstile, TurnstileField(), Window, adminSessionLimitsEnabled, minimumPasswordLength, passwordChangeEnabled (+39 more)

### Community 4 - "supabase.ts"
Cohesion: 0.07
Nodes (21): headers, jwt, stored, user, typescript@~6.0.2, typescript, LoftSwitch(), labels (+13 more)

### Community 5 - "tx"
Cohesion: 0.07
Nodes (53): AdminAddButton(), CategoryIcon(), IconPicker(), JeansIcon(), JeansIconProps, ContentSkeleton(), PageSkeleton(), RecommendationPicker() (+45 more)

### Community 6 - "OrdersPage.tsx"
Cohesion: 0.07
Nodes (75): 8. Время, локализация и аналитика, AdminHeaderActions(), CancelOrderModal(), AdminNotification, NotificationBell(), seenStorageKey(), labels, OrderHistory() (+67 more)

### Community 7 - "App.tsx"
Cohesion: 0.08
Nodes (39): Documentation, Expanding the ESLint configuration, LOFT Admin, React Compiler, react-dom, react-router-dom, AdminHeaderShell(), DashboardHeaderActions() (+31 more)

### Community 8 - "LOFT Admin — техническая архитектура"
Cohesion: 0.09
Nodes (23): 10. Развёртывание и проверки, 1. Общая схема и граница репозитория, 2. Технологии и структура, 3. Маршруты и состояние, 4. Данные, RPC и Storage, 5. Авторизация и серверный endpoint, 6. Реальные направления операций, 7. Кеш и Realtime (+15 more)

### Community 9 - "Браузерные проверки"
Cohesion: 0.11
Nodes (23): card(), heading(), live(), Motion, MotionWindow, openCatalog(), recordCount(), routeCases (+15 more)

### Community 10 - "test-local-auth-hardening.mjs"
Cohesion: 0.06
Nodes (23): handler(), handler(), @supabase/supabase-js@2.108.1, @supabase/supabase-js, admin, client(), owner, recovery (+15 more)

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

### Community 16 - "theme.ts"
Cohesion: 0.17
Nodes (12): LOFT Admin — продукт и рабочие процессы менеджера, Аналитика и деньги, Заказы: принятие, деньги и выполнение, Заявки на спецзаказ, Колокольчик, задачи, напоминания, Назначение и роли, Настройки и границы развития, Отмены и возвраты (+4 more)

### Community 17 - "DashboardPage.tsx"
Cohesion: 0.10
Nodes (36): AdminMenuRows(), groups, ManagerTasks(), names, chinaCacheApi, DASHBOARD_FRESH_FOR, DASHBOARD_REFRESH, DashboardSession (+28 more)

### Community 18 - "Security architecture — 6 November 2026"
Cohesion: 0.29
Nodes (6): Deployment order, Inventory and payments, Notifications and monitoring, Security architecture — 6 November 2026, Sessions, registration and files, Validation and limits

### Community 19 - "useAdminLanguage"
Cohesion: 0.10
Nodes (32): Telegram и рассылки, Данные и безопасность, Интерфейс и состояние, Контекст перед задачей, Правила работы с LOFT Admin, Проверки и отчёт, react, AdminDialog() (+24 more)

### Community 21 - "deploymentEnabled"
Cohesion: 0.22
Nodes (8): fix/admin-cbu-exchange-rate, fix/admin-vercel-node-types, security/phase-2-2-1-supabase-api-keys, security/phase-2-2-2-auth-hardening, git, deploymentEnabled, headers, rewrites

### Community 23 - "LOFT Admin — подготовка Security 2.2.2"
Cohesion: 0.15
Nodes (10): Шаблоны писем LOFT Admin, LOFT Admin — ручная настройка Cloudflare Turnstile, LOFT Admin — ручная настройка Resend, LOFT Admin — подготовка Security 2.2.2, Resend и Supabase Dashboard, Turnstile и порядок выкладки, Восстановление и предоставление прав, Журналы (+2 more)

### Community 24 - "vite.config.ts"
Cohesion: 0.24
Nodes (8): @tailwindcss/vite@^4.3.0, vite@^8.0.12, @vitejs/plugin-react@^6.0.1, @tailwindcss/vite, vite, @vitejs/plugin-react, assertPublicEnv(), isLegacyServiceKey()

### Community 25 - "@playwright/test"
Cohesion: 0.25
Nodes (4): headers, preflight, @playwright/test@1.64.1, @playwright/test

### Community 26 - "sonner"
Cohesion: 0.29
Nodes (7): dependencies, lucide-react@^1.17.0, react@^19.2.6, react-dom@^19.2.6, react-icons@^5.7.0, react-router-dom@7.18.2, react-icons

### Community 27 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, test:e2e

### Community 28 - "i18n.ts"
Cohesion: 0.08
Nodes (38): lucide-react, AdminLanguagePicker(), AdminMenuPage(), MenuEntry, PaymentCardsSettings(), AdminLanguage, getAdminLocale(), interpolate() (+30 more)

### Community 29 - "supabase.ts"
Cohesion: 0.08
Nodes (44): App(), ProtectedLayout(), useAdminLive(), createAdminSessionBoundary(), sessionIdentifier(), storedSessionIdentifier(), adminDeadlineDelay(), getCurrentUser() (+36 more)

### Community 31 - "LOFT Admin — действующая дизайн-система"
Cohesion: 0.25
Nodes (8): LOFT Admin — действующая дизайн-система, Адаптивность и доступность, Анимации: точные значения и отличия от клиента, Компоненты и точки переиспользования, Палитра и тема, Типографика, отступы, названия, Уточнение сетки брюк и джинсов — 19.11.2026, Чек-лист нового экрана

### Community 32 - "sonner"
Cohesion: 0.47
Nodes (5): sonner@^2.0.7, sonner, AppToaster(), readTheme(), subscribe()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `useAdminLanguage` to `devDependencies`, `sonner`, `Иконки и справочники`, `t`, `supabase.ts`, `tx`, `OrdersPage.tsx`, `App.tsx`, `LOFT Admin — техническая архитектура`, `AnalyticsPage.tsx`, `DashboardPage.tsx`, `sonner`, `i18n.ts`, `supabase.ts`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.1168091168091168 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `@playwright/test` to `devDependencies`, `Браузерные проверки`, `supabase.ts`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Should `AnalyticsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1073170731707317 - nodes in this community are weakly interconnected._
- **Why does `@supabase/supabase-js` connect `test-local-auth-hardening.mjs` to `devDependencies`, `t`, `supabase.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `Иконки и справочники` be split into smaller, more focused modules?**
  _Cohesion score 0.06736353077816493 - nodes in this community are weakly interconnected._
- **Should `t` be split into smaller, more focused modules?**
  _Cohesion score 0.09898989898989899 - nodes in this community are weakly interconnected._