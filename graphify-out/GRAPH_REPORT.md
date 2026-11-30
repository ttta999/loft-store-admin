# Graph Report - loft-s221-admin  (2026-11-30)

## Corpus Check
- 121 files · ~69,923 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .css 2)

## Summary
- 778 nodes · 2326 edges · 21 communities (19 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.89)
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
- OrdersPage.tsx
- App.tsx
- LOFT Admin — техническая архитектура
- Браузерные проверки
- resourceCache.ts
- Типы клиентского кода
- Типы инструментов сборки
- Типы серверного кода
- Настройки TypeScript
- DESIGN_SYSTEM.md
- useAdminLanguage
- Security architecture — 6 November 2026
- i18n.ts
- TESTING.md
- SettingsForms.tsx
- CACHING.md
- supabase.ts

## God Nodes (most connected - your core abstractions)
1. `useAdminLanguage()` - 85 edges
2. `tx()` - 71 edges
3. `t()` - 65 edges
4. `react` - 45 edges
5. `uiError()` - 38 edges
6. `OrdersPage()` - 32 edges
7. `useLocalTimeZone()` - 31 edges
8. `useAdminRefresh()` - 30 edges
9. `lucide-react` - 29 edges
10. `DashboardPage()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Переход от возврата к заказу` --references--> `useOrderFocus()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/useOrderFocus.ts
- `Компоненты и точки переиспользования` --references--> `ContentSkeleton()`  [INFERRED]
  docs/DESIGN_SYSTEM.md → src/components/PageSkeleton.tsx
- `7. Кеш и Realtime` --references--> `useAdminRefresh()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/adminLive.ts
- `3. Маршруты и состояние` --references--> `parentRoute()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/adminNavigation.ts
- `3. Маршруты и состояние` --references--> `getCurrentUser()`  [INFERRED]
  docs/ARCHITECTURE.md → src/lib/auth.ts

## Import Cycles
- None detected.

## Communities (21 total, 2 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (52): dependencies, lucide-react@^1.17.0, react@^19.2.6, react-icons@^5.7.0, react-router-dom@7.18.2, sonner@^2.0.7, devDependencies, eslint@^10.3.0 (+44 more)

### Community 1 - "AnalyticsPage.tsx"
Cohesion: 0.05
Nodes (58): Recommendations, adminDate(), adminTime(), analyticsCacheApi, AnalyticsCacheEntry, AnalyticsPeriod, brandsCacheApi, BrandStat (+50 more)

### Community 2 - "Иконки и справочники"
Cohesion: 0.05
Nodes (56): CategoryIcon(), CategoryIconProps, ICON_MAP, resolveCategoryIcon(), GROUP_LABELS, GROUP_ORDER, IconPicker(), IconPickerProps (+48 more)

### Community 4 - "ReminderSettings.tsx"
Cohesion: 0.22
Nodes (15): AdminMenuPage(), LoftSwitch(), labels, ReminderSettings(), SettingsPageResource, clock(), instant(), localWorkClock() (+7 more)

### Community 6 - "OrdersPage.tsx"
Cohesion: 0.07
Nodes (55): 8. Время, локализация и аналитика, ProtectedFile(), SpecialOrderPhoto(), adminDateTime(), refundsCacheApi, canClientCancel(), canManagerCancel(), formatMoney() (+47 more)

### Community 7 - "App.tsx"
Cohesion: 0.05
Nodes (68): react-dom@^19.2.6, react, react-dom, react-router-dom, App(), ProtectedLayout(), AdminHeaderShell(), DashboardHeaderActions() (+60 more)

### Community 8 - "LOFT Admin — техническая архитектура"
Cohesion: 0.06
Nodes (26): Telegram и рассылки, Данные и безопасность, Интерфейс и состояние, Контекст перед задачей, Правила работы с LOFT Admin, Проверки и отчёт, 10. Развёртывание и проверки, 1. Общая схема и граница репозитория (+18 more)

### Community 9 - "Браузерные проверки"
Cohesion: 0.11
Nodes (23): card(), heading(), live(), Motion, MotionWindow, openCatalog(), recordCount(), routeCases (+15 more)

### Community 10 - "resourceCache.ts"
Cohesion: 0.07
Nodes (18): handler(), handler(), @supabase/supabase-js@2.108.1, typescript@~6.0.2, @supabase/supabase-js, typescript, CachedRate, exchangeRate() (+10 more)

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
Cohesion: 0.40
Nodes (4): compilerOptions, rewriteRelativeImportExtensions, files, references

### Community 16 - "DESIGN_SYSTEM.md"
Cohesion: 0.06
Nodes (39): LOFT Admin — действующая дизайн-система, Адаптивность и доступность, Анимации: точные значения и отличия от клиента, Компоненты и точки переиспользования, Палитра и тема, Типографика, отступы, названия, Уточнение сетки брюк и джинсов — 19.11.2026, Чек-лист нового экрана (+31 more)

### Community 17 - "useAdminLanguage"
Cohesion: 0.08
Nodes (73): AdminAddButton(), AdminMenuRows(), MenuEntry, CancelOrderModal(), JeansIcon(), JeansIconProps, groups, ManagerTasks() (+65 more)

### Community 18 - "Security architecture — 6 November 2026"
Cohesion: 0.29
Nodes (6): Deployment order, Inventory and payments, Notifications and monitoring, Security architecture — 6 November 2026, Sessions, registration and files, Validation and limits

### Community 19 - "i18n.ts"
Cohesion: 0.10
Nodes (23): Collapse(), CampaignContent, campaignMessage(), campaignVersion(), escape(), AdminLanguage, interpolate(), language (+15 more)

### Community 21 - "SettingsForms.tsx"
Cohesion: 0.18
Nodes (16): AdminHeaderActions(), getAdminLocale(), AdminTheme, applyThemeToDom(), currentTheme, getTheme(), listeners, setTheme() (+8 more)

### Community 25 - "supabase.ts"
Cohesion: 0.11
Nodes (27): lucide-react, AdminLanguagePicker(), getCurrentUser(), login(), LoginResult, logout(), MfaStep, PendingRevocation (+19 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.tsx` to `package.json`, `AnalyticsPage.tsx`, `Иконки и справочники`, `ReminderSettings.tsx`, `OrdersPage.tsx`, `resourceCache.ts`, `DESIGN_SYSTEM.md`, `useAdminLanguage`, `i18n.ts`, `SettingsForms.tsx`, `supabase.ts`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05075187969924812 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `package.json` to `Браузерные проверки`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `AnalyticsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.054244306418219465 - nodes in this community are weakly interconnected._
- **Why does `useAdminLanguage()` connect `useAdminLanguage` to `AnalyticsPage.tsx`, `Иконки и справочники`, `ReminderSettings.tsx`, `OrdersPage.tsx`, `App.tsx`, `DESIGN_SYSTEM.md`, `i18n.ts`, `SettingsForms.tsx`, `supabase.ts`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `Иконки и справочники` be split into smaller, more focused modules?**
  _Cohesion score 0.052464947987336044 - nodes in this community are weakly interconnected._
- **Should `OrdersPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07226107226107226 - nodes in this community are weakly interconnected._