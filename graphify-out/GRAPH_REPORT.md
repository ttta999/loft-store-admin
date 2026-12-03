# Graph Report - loft-auth-222-admin  (2026-12-03)

## Corpus Check
- 133 files · ~77,649 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: .css 2, (none) 1)

## Summary
- 846 nodes · 2501 edges · 28 communities (26 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `333eae63`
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
- package.json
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

## God Nodes (most connected - your core abstractions)
1. `useAdminLanguage()` - 90 edges
2. `t()` - 75 edges
3. `tx()` - 71 edges
4. `react` - 47 edges
5. `uiError()` - 43 edges
6. `OrdersPage()` - 32 edges
7. `useLocalTimeZone()` - 31 edges
8. `useAdminRefresh()` - 30 edges
9. `lucide-react` - 30 edges
10. `DashboardPage()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Переход от возврата к заказу` --references--> `useOrderFocus()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/useOrderFocus.ts
- `Интерфейс и состояние` --references--> `ResourceCache`  [INFERRED]
  AGENTS.md → src/lib/resourceCache.ts
- `7. Кеш и Realtime` --references--> `ResourceCache`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/resourceCache.ts
- `4. Данные, RPC и Storage` --references--> `privateFile()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/supabase.ts
- `Интерфейс и состояние` --references--> `useAdminViewState()`  [INFERRED]
  AGENTS.md → src/lib/useAdminViewState.ts

## Import Cycles
- None detected.

## Communities (28 total, 2 thin omitted)

### Community 0 - "devDependencies"
Cohesion: 0.17
Nodes (15): devDependencies, eslint@^10.3.0, @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.2, globals@^17.6.0, tailwindcss@^4.3.0, typescript-eslint@^8.59.2 (+7 more)

### Community 1 - "AnalyticsPage.tsx"
Cohesion: 0.09
Nodes (38): adminDate(), adminTime(), analyticsCacheApi, AnalyticsCacheEntry, AnalyticsPeriod, BrandStat, CategoryStat, DailyStatsEntry (+30 more)

### Community 2 - "Иконки и справочники"
Cohesion: 0.07
Nodes (36): CategoryIconProps, ICON_MAP, resolveCategoryIcon(), GROUP_LABELS, GROUP_ORDER, IconPickerProps, BackpackIcon, BeanieIcon (+28 more)

### Community 3 - "t"
Cohesion: 0.06
Nodes (68): lucide-react, App(), ProtectedLayout(), AdminMenuPage(), loadWidget(), Props, Turnstile, TurnstileField() (+60 more)

### Community 4 - "supabase.ts"
Cohesion: 0.07
Nodes (26): typescript@~6.0.2, typescript, LoftSwitch(), PaymentCardsSettings(), labels, ReminderSettings(), createAdminSessionBoundary(), sessionIdentifier() (+18 more)

### Community 5 - "tx"
Cohesion: 0.05
Nodes (99): 8. Время, локализация и аналитика, AdminAddButton(), AdminLanguagePicker(), AdminHeaderActions(), AppToaster(), readTheme(), subscribe(), CancelOrderModal() (+91 more)

### Community 6 - "OrdersPage.tsx"
Cohesion: 0.07
Nodes (51): ProtectedFile(), SpecialOrderPhoto(), canClientCancel(), canManagerCancel(), formatMoney(), formatOrderMoney(), hasSpecialItems(), moneyAmount() (+43 more)

### Community 7 - "App.tsx"
Cohesion: 0.07
Nodes (47): Telegram и рассылки, Данные и безопасность, Интерфейс и состояние, Контекст перед задачей, Правила работы с LOFT Admin, Проверки и отчёт, Documentation, Expanding the ESLint configuration (+39 more)

### Community 8 - "LOFT Admin — техническая архитектура"
Cohesion: 0.11
Nodes (19): 10. Развёртывание и проверки, 1. Общая схема и граница репозитория, 2. Технологии и структура, 3. Маршруты и состояние, 4. Данные, RPC и Storage, 5. Авторизация и серверный endpoint, 6. Реальные направления операций, 7. Кеш и Realtime (+11 more)

### Community 9 - "Браузерные проверки"
Cohesion: 0.11
Nodes (23): card(), heading(), live(), Motion, MotionWindow, openCatalog(), recordCount(), routeCases (+15 more)

### Community 10 - "test-local-auth-hardening.mjs"
Cohesion: 0.08
Nodes (17): handler(), handler(), @supabase/supabase-js@2.108.1, @supabase/supabase-js, admin, client(), owner, recovery (+9 more)

### Community 11 - "Типы клиентского кода"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 12 - "Типы инструментов сборки"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 13 - "Типы серверного кода"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, lib, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters (+6 more)

### Community 14 - "package.json"
Cohesion: 0.15
Nodes (12): @types/node@^24.12.3, @types/react@^19.2.14, @types/react-dom@^19.2.3, name, overrides, minimatch, private, type (+4 more)

### Community 15 - "Настройки TypeScript"
Cohesion: 0.33
Nodes (5): compilerOptions, rewriteRelativeImportExtensions, types, files, references

### Community 16 - "theme.ts"
Cohesion: 0.10
Nodes (20): LOFT Admin — продукт и рабочие процессы менеджера, Аналитика и деньги, Заказы: принятие, деньги и выполнение, Заявки на спецзаказ, Колокольчик, задачи, напоминания, Назначение и роли, Настройки и границы развития, Отмены и возвраты (+12 more)

### Community 17 - "DashboardPage.tsx"
Cohesion: 0.08
Nodes (51): AdminMenuRows(), MenuEntry, groups, ManagerTasks(), names, DataTopic, dependencies, listeners (+43 more)

### Community 18 - "Security architecture — 6 November 2026"
Cohesion: 0.29
Nodes (6): Deployment order, Inventory and payments, Notifications and monitoring, Security architecture — 6 November 2026, Sessions, registration and files, Validation and limits

### Community 19 - "useAdminLanguage"
Cohesion: 0.09
Nodes (31): LOFT Admin — действующая дизайн-система, Адаптивность и доступность, Анимации: точные значения и отличия от клиента, Компоненты и точки переиспользования, Палитра и тема, Типографика, отступы, названия, Уточнение сетки брюк и джинсов — 19.11.2026, Чек-лист нового экрана (+23 more)

### Community 21 - "deploymentEnabled"
Cohesion: 0.22
Nodes (8): fix/admin-cbu-exchange-rate, fix/admin-vercel-node-types, security/phase-2-2-1-supabase-api-keys, security/phase-2-2-2-auth-hardening, git, deploymentEnabled, headers, rewrites

### Community 23 - "LOFT Admin — подготовка Security 2.2.2"
Cohesion: 0.20
Nodes (8): Шаблоны писем LOFT Admin, LOFT Admin — подготовка Security 2.2.2, Resend и Supabase Dashboard, Turnstile и порядок выкладки, Восстановление и предоставление прав, Журналы, Локальные проверки, Серверная блокировка при бездействии — предложение

### Community 24 - "vite.config.ts"
Cohesion: 0.24
Nodes (8): @tailwindcss/vite@^4.3.0, vite@^8.0.12, @vitejs/plugin-react@^6.0.1, @tailwindcss/vite, vite, @vitejs/plugin-react, assertPublicEnv(), isLegacyServiceKey()

### Community 25 - "@playwright/test"
Cohesion: 0.25
Nodes (4): headers, preflight, @playwright/test@1.64.1, @playwright/test

### Community 26 - "sonner"
Cohesion: 0.20
Nodes (10): dependencies, lucide-react@^1.17.0, react@^19.2.6, react-dom@^19.2.6, react-icons@^5.7.0, react-router-dom@7.18.2, sonner@^2.0.7, react-dom (+2 more)

### Community 27 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test, test:e2e

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `useAdminLanguage` to `AnalyticsPage.tsx`, `Иконки и справочники`, `t`, `supabase.ts`, `tx`, `OrdersPage.tsx`, `App.tsx`, `package.json`, `theme.ts`, `DashboardPage.tsx`, `sonner`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Should `AnalyticsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08973172987974098 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `@playwright/test` to `Браузерные проверки`, `package.json`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `Иконки и справочники` be split into smaller, more focused modules?**
  _Cohesion score 0.06736353077816493 - nodes in this community are weakly interconnected._
- **Why does `useAdminLanguage()` connect `tx` to `AnalyticsPage.tsx`, `Иконки и справочники`, `t`, `supabase.ts`, `OrdersPage.tsx`, `App.tsx`, `DashboardPage.tsx`, `useAdminLanguage`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Should `t` be split into smaller, more focused modules?**
  _Cohesion score 0.06229797237731413 - nodes in this community are weakly interconnected._
- **Should `supabase.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06838106370543542 - nodes in this community are weakly interconnected._