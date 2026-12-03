# Graph Report - loft-auth-222-admin  (2026-12-03)

## Corpus Check
- 145 files · ~81,726 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: .css 2, (none) 1)

## Summary
- 913 nodes · 2660 edges · 37 communities (33 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `63432577`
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
- AnimatedRoutes.tsx
- LOFT Admin — техническая архитектура
- Браузерные проверки
- getExchangeRate.ts
- Типы клиентского кода
- Типы инструментов сборки
- Типы серверного кода
- App.tsx
- Настройки TypeScript
- LOFT Admin — продукт и рабочие процессы менеджера
- DashboardPage.tsx
- Security architecture — 6 November 2026
- DESIGN_SYSTEM.md
- TESTING.md
- deploymentEnabled
- CACHING.md
- LOFT Admin — подготовка Security 2.2.2
- api/privateFile.ts
- test-local-auth-hardening.mjs
- react
- test-local-password-flags.mjs
- lucide-react
- supabase.ts
- test-local-password-flags.py
- LOFT Admin — действующая дизайн-система
- AppToaster.tsx
- adminNavigation.ts
- exchangeRate.test.ts
- ScrollRestoration.tsx
- notifications-functional.test.ts

## God Nodes (most connected - your core abstractions)
1. `useAdminLanguage()` - 90 edges
2. `t()` - 75 edges
3. `tx()` - 71 edges
4. `react` - 49 edges
5. `uiError()` - 43 edges
6. `OrdersPage()` - 32 edges
7. `useLocalTimeZone()` - 31 edges
8. `lucide-react` - 30 edges
9. `useAdminRefresh()` - 30 edges
10. `supabase` - 27 edges

## Surprising Connections (you probably didn't know these)
- `4. Данные, RPC и Storage` --references--> `readAll()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/readAll.ts
- `Переход от возврата к заказу` --references--> `useOrderFocus()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/useOrderFocus.ts
- `7. Кеш и Realtime` --references--> `useAdminRefresh()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/adminLive.ts
- `3. Маршруты и состояние` --references--> `parentRoute()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/adminNavigation.ts
- `3. Маршруты и состояние` --references--> `getCurrentUser()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/auth.ts

## Import Cycles
- None detected.

## Communities (37 total, 4 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (53): dependencies, lucide-react@^1.17.0, react@^19.2.6, react-dom@^19.2.6, react-icons@^5.7.0, react-router-dom@7.18.2, sonner@^2.0.7, devDependencies (+45 more)

### Community 1 - "AnalyticsPage.tsx"
Cohesion: 0.10
Nodes (35): adminDate(), adminTime(), analyticsCacheApi, AnalyticsCacheEntry, AnalyticsPeriod, BrandStat, CategoryStat, chinaCacheApi (+27 more)

### Community 2 - "Иконки и справочники"
Cohesion: 0.05
Nodes (57): AdminAddButton(), CategoryIcon(), CategoryIconProps, ICON_MAP, resolveCategoryIcon(), GROUP_LABELS, GROUP_ORDER, IconPicker() (+49 more)

### Community 3 - "t"
Cohesion: 0.08
Nodes (58): AdminLanguagePicker(), loadWidget(), Props, Turnstile, TurnstileField(), Window, adminSessionLimitsEnabled, minimumPasswordLength (+50 more)

### Community 4 - "adminLive.ts"
Cohesion: 0.07
Nodes (16): 7. Кеш и Realtime, headers, jwt, stored, user, typescript, groups, names (+8 more)

### Community 5 - "useAdminLanguage"
Cohesion: 0.05
Nodes (88): Интерфейс и состояние, 8. Время, локализация и аналитика, Компоненты и точки переиспользования, AdminDialog(), stack, AdminHeaderActions(), Collapse(), JeansIcon() (+80 more)

### Community 6 - "OrdersPage.tsx"
Cohesion: 0.07
Nodes (57): CancelOrderModal(), AdminNotification, NotificationBell(), seenStorageKey(), ordersCacheApi, refundsCacheApi, cancellationNeedsReview(), canClientCancel() (+49 more)

### Community 7 - "AnimatedRoutes.tsx"
Cohesion: 0.23
Nodes (11): AdminHeaderShell(), AnimatedRoutes(), captureOutgoingPage(), content(), RouteFrame(), section(), RouteErrorBoundary, isAuthenticationScreen() (+3 more)

### Community 8 - "LOFT Admin — техническая архитектура"
Cohesion: 0.12
Nodes (17): 10. Развёртывание и проверки, 1. Общая схема и граница репозитория, 2. Технологии и структура, 3. Маршруты и состояние, 4. Данные, RPC и Storage, 5. Авторизация и серверный endpoint, 6. Реальные направления операций, 9. Фоновые задачи и рассылки (+9 more)

### Community 9 - "Браузерные проверки"
Cohesion: 0.08
Nodes (27): card(), heading(), live(), Motion, MotionWindow, openCatalog(), recordCount(), routeCases (+19 more)

### Community 10 - "getExchangeRate.ts"
Cohesion: 0.35
Nodes (5): handler(), handler(), supabaseServerConfig(), VercelRequest, VercelResponse

### Community 11 - "Типы клиентского кода"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 12 - "Типы инструментов сборки"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 13 - "Типы серверного кода"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, lib, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters (+6 more)

### Community 14 - "App.tsx"
Cohesion: 0.26
Nodes (14): App(), AnalyticsPage, BrandsPage, CampaignsPage, CampaignsResource, CategoriesPage, ChinaPage, loaders (+6 more)

### Community 15 - "Настройки TypeScript"
Cohesion: 0.33
Nodes (5): compilerOptions, rewriteRelativeImportExtensions, types, files, references

### Community 16 - "LOFT Admin — продукт и рабочие процессы менеджера"
Cohesion: 0.17
Nodes (12): LOFT Admin — продукт и рабочие процессы менеджера, Аналитика и деньги, Заказы: принятие, деньги и выполнение, Заявки на спецзаказ, Колокольчик, задачи, напоминания, Назначение и роли, Настройки и границы развития, Отмены и возвраты (+4 more)

### Community 17 - "DashboardPage.tsx"
Cohesion: 0.08
Nodes (47): AdminMenuRows(), DashboardHeaderActions(), HeaderSlot, pageIcons, settingsIcons, ManagerTasks(), dashboardActionClass, canRetryLogout() (+39 more)

### Community 18 - "Security architecture — 6 November 2026"
Cohesion: 0.29
Nodes (6): Deployment order, Inventory and payments, Notifications and monitoring, Security architecture — 6 November 2026, Sessions, registration and files, Validation and limits

### Community 19 - "DESIGN_SYSTEM.md"
Cohesion: 0.21
Nodes (9): Telegram и рассылки, Данные и безопасность, Контекст перед задачей, Правила работы с LOFT Admin, Проверки и отчёт, Documentation, Expanding the ESLint configuration, LOFT Admin (+1 more)

### Community 21 - "deploymentEnabled"
Cohesion: 0.22
Nodes (8): fix/admin-cbu-exchange-rate, fix/admin-vercel-node-types, security/phase-2-2-1-supabase-api-keys, security/phase-2-2-2-auth-hardening, git, deploymentEnabled, headers, rewrites

### Community 23 - "LOFT Admin — подготовка Security 2.2.2"
Cohesion: 0.15
Nodes (10): Шаблоны писем LOFT Admin, LOFT Admin — ручная настройка Cloudflare Turnstile, LOFT Admin — ручная настройка Resend, LOFT Admin — подготовка Security 2.2.2, Resend и Supabase Dashboard, Turnstile и порядок выкладки, Восстановление и предоставление прав, Журналы (+2 more)

### Community 24 - "api/privateFile.ts"
Cohesion: 0.27
Nodes (8): handler(), acceptsPrivateFile(), FileKind, isFileKind(), matchesFileHeader(), privateFileBuckets, storageObject(), root

### Community 25 - "test-local-auth-hardening.mjs"
Cohesion: 0.15
Nodes (7): @supabase/supabase-js@2.108.1, @supabase/supabase-js, admin, client(), owner, recovery, url

### Community 26 - "react"
Cohesion: 0.22
Nodes (9): react, AdminTheme, applyThemeToDom(), currentTheme, getTheme(), listeners, setTheme(), subscribe() (+1 more)

### Community 27 - "test-local-password-flags.mjs"
Cohesion: 0.17
Nodes (6): changed, fixtures, original, owner, recovered, user

### Community 28 - "lucide-react"
Cohesion: 0.14
Nodes (24): lucide-react, react-router-dom, AdminMenuPage(), MenuEntry, PaymentCardsSettings(), labels, ReminderSettings(), SettingsPageResource (+16 more)

### Community 29 - "supabase.ts"
Cohesion: 0.14
Nodes (23): ProtectedLayout(), ProtectedFile(), SpecialOrderPhoto(), createAdminSessionBoundary(), sessionIdentifier(), storedSessionIdentifier(), adminDeadlineDelay(), invalidateAllCaches() (+15 more)

### Community 31 - "LOFT Admin — действующая дизайн-система"
Cohesion: 0.29
Nodes (7): LOFT Admin — действующая дизайн-система, Адаптивность и доступность, Анимации: точные значения и отличия от клиента, Палитра и тема, Типографика, отступы, названия, Уточнение сетки брюк и джинсов — 19.11.2026, Чек-лист нового экрана

### Community 32 - "AppToaster.tsx"
Cohesion: 0.83
Nodes (3): AppToaster(), readTheme(), subscribe()

### Community 33 - "adminNavigation.ts"
Cohesion: 0.29
Nodes (10): AdminLocation, allowed, Origin, parentRoute(), positionsBeforeCommit, read(), rememberAdminOrigin(), routeTitle() (+2 more)

### Community 34 - "exchangeRate.test.ts"
Cohesion: 0.24
Nodes (4): CbuRateUnavailable, exchangeRate(), tashkentDate, usd

### Community 35 - "ScrollRestoration.tsx"
Cohesion: 0.83
Nodes (3): getSavedPositions(), ScrollRestoration(), consumeAdminScroll()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `package.json`, `AppToaster.tsx`, `Иконки и справочники`, `ScrollRestoration.tsx`, `adminLive.ts`, `useAdminLanguage`, `OrdersPage.tsx`, `AnimatedRoutes.tsx`, `t`, `AnalyticsPage.tsx`, `App.tsx`, `DashboardPage.tsx`, `lucide-react`, `supabase.ts`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05075187969924812 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `Браузерные проверки` to `package.json`, `adminLive.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `AnalyticsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09966777408637874 - nodes in this community are weakly interconnected._
- **Why does `@supabase/supabase-js` connect `test-local-auth-hardening.mjs` to `package.json`, `t`, `getExchangeRate.ts`, `api/privateFile.ts`, `test-local-password-flags.mjs`, `supabase.ts`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `Иконки и справочники` be split into smaller, more focused modules?**
  _Cohesion score 0.05115089514066496 - nodes in this community are weakly interconnected._
- **Should `t` be split into smaller, more focused modules?**
  _Cohesion score 0.0761904761904762 - nodes in this community are weakly interconnected._