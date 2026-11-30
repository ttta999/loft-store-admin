# Graph Report - loft-s22-admin  (2026-11-30)

## Corpus Check
- 123 files · ~71,674 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .css 2)

## Summary
- 790 nodes · 2376 edges · 22 communities (20 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 47 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a4bc8080`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- AnalyticsPage.tsx
- Иконки и справочники
- ReminderSettings.tsx
- useAdminLanguage
- useAdminLanguage
- DESIGN_SYSTEM.md
- LOFT Admin — техническая архитектура
- Браузерные проверки
- getExchangeRate.ts
- Типы клиентского кода
- Типы инструментов сборки
- Типы серверного кода
- DashboardPage.tsx
- Настройки TypeScript
- LOFT Admin — продукт и рабочие процессы менеджера
- supabase.ts
- Security architecture — 6 November 2026
- CampaignsPage.tsx
- TESTING.md
- CACHING.md
- t

## God Nodes (most connected - your core abstractions)
1. `useAdminLanguage()` - 85 edges
2. `t()` - 71 edges
3. `tx()` - 71 edges
4. `react` - 47 edges
5. `uiError()` - 38 edges
6. `OrdersPage()` - 32 edges
7. `useLocalTimeZone()` - 31 edges
8. `useAdminRefresh()` - 30 edges
9. `lucide-react` - 29 edges
10. `DashboardPage()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Интерфейс и состояние` --references--> `ResourceCache`  [INFERRED]
  AGENTS.md → src/lib/resourceCache.ts
- `7. Кеш и Realtime` --references--> `ResourceCache`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/resourceCache.ts
- `3. Маршруты и состояние` --references--> `getCurrentUser()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/auth.ts
- `4. Данные, RPC и Storage` --references--> `readAll()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/readAll.ts
- `8. Время, локализация и аналитика` --references--> `t()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/i18n.ts

## Import Cycles
- None detected.

## Communities (22 total, 2 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (53): dependencies, lucide-react@^1.17.0, react@^19.2.6, react-dom@^19.2.6, react-icons@^5.7.0, react-router-dom@7.18.2, sonner@^2.0.7, @supabase/supabase-js@2.108.1 (+45 more)

### Community 1 - "AnalyticsPage.tsx"
Cohesion: 0.10
Nodes (35): adminDate(), adminTime(), analyticsCacheApi, AnalyticsCacheEntry, AnalyticsPeriod, BrandStat, CategoryStat, DailyStatsEntry (+27 more)

### Community 2 - "Иконки и справочники"
Cohesion: 0.07
Nodes (36): CategoryIconProps, ICON_MAP, resolveCategoryIcon(), GROUP_LABELS, GROUP_ORDER, IconPickerProps, BackpackIcon, BeanieIcon (+28 more)

### Community 4 - "ReminderSettings.tsx"
Cohesion: 0.09
Nodes (17): typescript@~6.0.2, typescript, LoftSwitch(), labels, ReminderSettings(), createDataFetch(), dataCache, ResourceCache (+9 more)

### Community 5 - "useAdminLanguage"
Cohesion: 0.06
Nodes (75): AdminAddButton(), AdminHeaderActions(), CancelOrderModal(), CategoryIcon(), IconPicker(), JeansIcon(), JeansIconProps, ManagerTasks() (+67 more)

### Community 6 - "useAdminLanguage"
Cohesion: 0.07
Nodes (67): 7. Кеш и Realtime, 8. Время, локализация и аналитика, AdminNotification, NotificationBell(), seenStorageKey(), labels, OrderHistory(), adminDateTime() (+59 more)

### Community 7 - "DESIGN_SYSTEM.md"
Cohesion: 0.07
Nodes (39): Telegram и рассылки, Данные и безопасность, Интерфейс и состояние, Контекст перед задачей, Правила работы с LOFT Admin, Проверки и отчёт, 3. Маршруты и состояние, Documentation (+31 more)

### Community 8 - "LOFT Admin — техническая архитектура"
Cohesion: 0.11
Nodes (20): 10. Развёртывание и проверки, 1. Общая схема и граница репозитория, 2. Технологии и структура, 4. Данные, RPC и Storage, 5. Авторизация и серверный endpoint, 6. Реальные направления операций, 9. Фоновые задачи и рассылки, LOFT Admin — техническая архитектура (+12 more)

### Community 9 - "Браузерные проверки"
Cohesion: 0.11
Nodes (23): card(), heading(), live(), Motion, MotionWindow, openCatalog(), recordCount(), routeCases (+15 more)

### Community 10 - "getExchangeRate.ts"
Cohesion: 0.13
Nodes (11): Actor, handler(), handler(), handler(), @supabase/supabase-js, CachedRate, exchangeRate(), valid() (+3 more)

### Community 11 - "Типы клиентского кода"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 12 - "Типы инструментов сборки"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 13 - "Типы серверного кода"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, lib, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters (+6 more)

### Community 14 - "DashboardPage.tsx"
Cohesion: 0.06
Nodes (56): lucide-react, react-router-dom, App(), AdminMenuPage(), AdminMenuRows(), MenuEntry, AppToaster(), readTheme() (+48 more)

### Community 15 - "Настройки TypeScript"
Cohesion: 0.40
Nodes (4): compilerOptions, rewriteRelativeImportExtensions, files, references

### Community 16 - "LOFT Admin — продукт и рабочие процессы менеджера"
Cohesion: 0.17
Nodes (12): LOFT Admin — продукт и рабочие процессы менеджера, Аналитика и деньги, Заказы: принятие, деньги и выполнение, Заявки на спецзаказ, Колокольчик, задачи, напоминания, Назначение и роли, Настройки и границы развития, Отмены и возвраты (+4 more)

### Community 17 - "supabase.ts"
Cohesion: 0.07
Nodes (43): ProtectedLayout(), DashboardHeaderActions(), HeaderSlot, pageIcons, settingsIcons, dashboardActionClass, createAdminSessionBoundary(), sessionIdentifier() (+35 more)

### Community 18 - "Security architecture — 6 November 2026"
Cohesion: 0.29
Nodes (6): Deployment order, Inventory and payments, Notifications and monitoring, Security architecture — 6 November 2026, Sessions, registration and files, Validation and limits

### Community 19 - "CampaignsPage.tsx"
Cohesion: 0.11
Nodes (24): LOFT Admin — действующая дизайн-система, Адаптивность и доступность, Анимации: точные значения и отличия от клиента, Компоненты и точки переиспользования, Палитра и тема, Типографика, отступы, названия, Уточнение сетки брюк и джинсов — 19.11.2026, Чек-лист нового экрана (+16 more)

### Community 24 - "t"
Cohesion: 0.07
Nodes (47): AdminLanguagePicker(), FinancialConfirmation(), Entry, FinancialHistory(), operationLabels, reasonLabels, PaymentCardsSettings(), authorize() (+39 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `CampaignsPage.tsx` to `package.json`, `AnalyticsPage.tsx`, `Иконки и справочники`, `ReminderSettings.tsx`, `useAdminLanguage`, `useAdminLanguage`, `DESIGN_SYSTEM.md`, `LOFT Admin — техническая архитектура`, `DashboardPage.tsx`, `supabase.ts`, `t`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05012531328320802 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `package.json` to `Браузерные проверки`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Should `AnalyticsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09966777408637874 - nodes in this community are weakly interconnected._
- **Why does `useAdminLanguage()` connect `useAdminLanguage` to `AnalyticsPage.tsx`, `Иконки и справочники`, `ReminderSettings.tsx`, `useAdminLanguage`, `DESIGN_SYSTEM.md`, `DashboardPage.tsx`, `supabase.ts`, `CampaignsPage.tsx`, `t`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `Иконки и справочники` be split into smaller, more focused modules?**
  _Cohesion score 0.06736353077816493 - nodes in this community are weakly interconnected._
- **Should `ReminderSettings.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._