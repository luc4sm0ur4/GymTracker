# 📘 Documentação Técnica & Histórico de Evolução — GymTracker PRO

Documentação viva do **GymTracker PRO**, registrando a arquitetura, decisões técnicas, funcionalidades implementadas e o histórico cronológico de atualizações desde a estruturação inicial até a versão atual.

---

## 1. Visão Geral e Princípios de Projeto

O **GymTracker PRO** é um aplicativo mobile para registro e acompanhamento de treinos de musculação e evolução corporal, projetado para operar **100% offline** e com foco em agilidade durante o uso real dentro da academia.

### Pilares Arquiteturais

- **Local-First & Offline-First:** Todos os dados (exercícios, rotinas, séries, cargas, mídias WebP, peso corporal, rascunhos de treino ativo, configurações e histórico) são persistidos localmente no dispositivo em um banco SQLite unificado (`gymtracker_v2.db`) e assets embutidos, sem dependência de conexão com a internet ou servidores externos.
- **Integridade de Dados & Segurança Transacional:**
  - Todas as cargas e pesagens corporais são normalizadas e armazenadas em **quilogramas (`kg`)** no SQLite, garantindo precisão histórica ao alternar entre `kg` e `lb`.
  - Migrações de schema versionadas (`v1` a `v4`) executadas de forma atômica na inicialização (`initDatabase()`).
  - Proteção do catálogo padrão via `catalog_key` e `user_modified`, impedindo que atualizações futuras sobrescrevam exercícios personalizados ou editados pelo atleta.
  - Restauração de backup `.json` protegida por validação de estrutura (`validateBackupPayload`) e criação automática de snapshot de segurança pré-restauração com transação atômica.
- **Resiliência de Sessão & UX-First:**
  - Persistência contínua de rascunho (`active_workout_draft`) e timers baseados em timestamps absolutos (`useWorkoutTimers`), permitindo retomar o treino exatamente de onde parou caso o app seja fechado.
  - Fluxos otimizados para uso com uma mão entre séries: referência da última sessão (*Ghost Data*) aplicável em um toque, propagação automática de carga, classificação rápida de séries (`N`, `W`, `D`, `F`), calculadora visual de anilhas e disparo automático do descanso.
- **Identidade Visual:** Interface minimalista em tema escuro OLED (`#0B0E14` e `#121824`) com alto contraste e destaques em verde neon (`#00ff00`), azul ciano (`#38BDF8`) e dourado (`#FFD700`) para recordes pessoais.

---

## 2. Stack Tecnológica

| Camada | Tecnologia / Biblioteca | Versão / Detalhes |
| :--- | :--- | :--- |
| **Framework Mobile** | React Native + Expo | Expo SDK `~58.0.0` / React Native `0.88.1` |
| **Linguagem** | TypeScript | Tipagem estrita (`@types/react ~19.3.0`) |
| **Navegação** | Expo Router | Roteamento baseado em arquivos (`app/`) |
| **Banco de Dados** | Expo SQLite (`expo-sqlite`) | Persistência relacional local unificada (`~58.0.18`) |
| **Gráficos Vetoriais** | React Native SVG (`react-native-svg`) | Renderização nativa de curvas e áreas (`15.16.0`) |
| **Áudio & Feedback** | `expo-audio` + `Vibration` | Alertas sonoros no modo silencioso (`~58.0.12`) e feedback háptico |
| **Portabilidade** | `expo-file-system`, `expo-sharing`, `expo-document-picker` | Exportação, rollback de segurança e restauração de backup `.json` |
| **Ícones & Layout** | `@expo/vector-icons` (Ionicons) + `react-native-safe-area-context` | Adaptação às áreas seguras do sistema |
| **Testes & Qualidade** | Jest + `sql.js`, ESLint, Prettier, GitHub Actions | 42 testes unitários/integração em SQLite WASM em memória e CI |

---

## 3. Estrutura de Diretórios

```text
GymTracker/
├── .github/
│   └── workflows/
│       └── ci.yml                          # Pipeline CI (Prettier, TypeScript, ESLint e Jest)
├── docs/
│   └── DOCUMENTACAO.md                     # Documentação técnica e log de atualizações
├── mobile/
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx                 # Navegação inferior (Início, Exercícios, Treinos, Progresso)
│   │   │   ├── index.tsx                   # Dashboard inicial, retomar treino, meta semanal e peso corporal
│   │   │   ├── exercises.tsx               # Catálogo CRUD de exercícios com busca, filtros e preview WebP
│   │   │   ├── routines.tsx                # Listagem e criação de fichas de treino
│   │   │   └── progress.tsx                # Gráficos SVG de carga, 1RM dinâmico, volume e histórico
│   │   ├── add-to-routine/
│   │   │   └── [id].tsx                    # Adição de exercícios em lote com bloqueio de duplicados
│   │   ├── settings/
│   │   │   └── data-backup.tsx             # Exportação/importação JSON v5 (com pré-rollback) e reset
│   │   ├── workout-history/
│   │   │   └── [id].tsx                    # Detalhes e edição de sessões concluídas no histórico
│   │   ├── workout/
│   │   │   └── [id].tsx                    # Sessão de treino ativa, rascunho, timers, PRs e Ghost Data
│   │   ├── _layout.tsx                     # Inicialização atômica do SQLite e configuração de rotas
│   │   ├── body-weight.tsx                 # Registro e gráfico evolutivo de peso corporal
│   │   ├── create-exercise.tsx             # Cadastro de exercício personalizado
│   │   ├── create-routine.tsx              # Criação de rotina de treino
│   │   ├── history.tsx                     # Lista completa de sessões de treino concluídas
│   │   ├── progression.tsx                 # Tela dedicada de análise de progressão
│   │   └── settings.tsx                    # Central de configurações (perfil, treino, alertas, kg/lb, 1RM)
│   ├── assets/
│   │   ├── exercises/                      # 201 animações WebP empacotadas para uso offline
│   │   └── sounds/                         # Áudio local (beep.wav) para contagem regressiva
│   ├── components/
│   │   ├── ExternalLink.tsx                # Wrapper tipado de links externos (Expo Router)
│   │   ├── Themed.tsx                      # Componentes base compatíveis com React 19
│   │   └── useColorScheme.ts               # Hook de esquema de cores normalizado
│   ├── src/
│   │   ├── __tests__/                      # 42 testes automatizados e adaptador SQLite em memória (sql.js)
│   │   ├── components/
│   │   │   ├── settings/
│   │   │   │   ├── BefitBottomSheetModal.tsx
│   │   │   │   └── SettingsDetailModals.tsx
│   │   │   ├── workout/
│   │   │   │   ├── EditRoutineExerciseModal.tsx
│   │   │   │   └── WorkoutExerciseCard.tsx
│   │   │   ├── ExerciseDetailModal.tsx     # Modal de detalhes, execução e animação do exercício
│   │   │   ├── ExerciseMediaPreview.tsx    # Renderizador offline-first de thumbnails/animações WebP
│   │   │   ├── PlateCalculatorModal.tsx    # Calculadora visual de anilhas por lado (kg e lb)
│   │   │   └── ProgressChart.tsx           # Gráfico vetorial SVG interativo
│   │   ├── data/
│   │   │   ├── defaultExercises.ts         # Catálogo padrão (~201 exercícios)
│   │   │   └── exerciseMediaMap.ts         # Mapeamento estático de assets offline
│   │   ├── database/
│   │   │   └── db.ts                       # Schema unificado, migrações v1–v4 e seed idempotente
│   │   ├── hooks/
│   │   │   └── useWorkoutTimers.ts         # Cronômetro e descanso baseados em timestamps absolutos
│   │   ├── services/
│   │   │   ├── alertService.ts             # Bips sonoros (expo-audio) e feedback háptico
│   │   │   ├── localDbService.ts           # Camada de persistência SQLite, rascunho ativo e backup v5
│   │   │   └── settingsService.ts          # Preferências do usuário, conversão kg/lb e fórmulas 1RM
│   │   └── utils/
│   │       ├── plateCalculator.ts          # Algoritmo guloso de distribuição de anilhas (kg/lb)
│   │       └── workoutCalculations.ts      # Cálculos de volume, séries válidas e estatísticas
│   ├── app.json
│   ├── jest.config.js
│   ├── package.json
│   └── tsconfig.json
├── .gitignore
├── CHANGELOG.md
├── CREDITS.md
├── LICENSE
└── README.md
```

---

## 4. Especificação Técnica dos Módulos

### 4.1. Banco de Dados, Migrações e Catálogo (`mobile/src/database/db.ts`)

Gerencia a abertura única de `gymtracker_v2.db`, habilita `PRAGMA journal_mode = WAL` e `PRAGMA foreign_keys = ON`, e executa migrações incrementais controladas por `PRAGMA user_version` (`CURRENT_DB_VERSION = 4`):

- **Migração `v1`:** Criação das tabelas base (`exercises`, `workout_routines`, `routine_exercises`, `workout_sessions`, `exercise_logs`, `body_weight_logs`, `user_settings`, `active_workout_draft`, `app_meta`) e migração automática única das preferências do banco legado `gymtracker.db` (`migrateLegacySettingsIfNeeded`).
- **Migração `v2`:** Criação de índices compostos e simples (`idx_routine_exercises_routine`, `idx_routine_exercises_exercise`, `idx_exercise_logs_session`, `idx_exercise_logs_exercise`, `idx_workout_sessions_start`, `idx_body_weight_logs_date`) para acelerar consultas analíticas e histórico.
- **Migração `v3`:** Garantia da tabela `active_workout_draft` (linha única `id = 1`) para persistência de treino em andamento.
- **Migração `v4`:** Adição das colunas `catalog_key` e `user_modified` em `exercises` e criação de `app_meta` (`catalog_version`).
  - `toCatalogKey(name)` gera um identificador normalizado estável para cada exercício padrão.
  - `syncDefaultExercisesInCurrentTx()` atualiza metadados do catálogo padrão apenas quando `user_modified !== 1`, preservando integralmente exercícios customizados (`is_custom = 1`) ou editados pelo usuário.

### 4.2. Camada de Dados, Rascunho Ativo e Backup (`mobile/src/services/localDbService.ts`)

Centraliza todas as consultas síncronas (`getAllSync`, `getFirstSync`, `runSync`, `withTransactionSync`) ao SQLite.

**Consultas Analíticas & Histórico:**

- `getExercisePR(exerciseId)`: Retorna a maior carga histórica registrada (em kg) para exibição da badge de Recorde Pessoal, desconsiderando séries marcadas como aquecimento (`warmup`).
- `getLastPerformanceForExercise(exerciseId)`: Recupera as séries da última sessão concluída daquele exercício (incluindo `set_type`) para alimentar o *Ghost Data* durante o treino.
- `getExercisesForProgress()`: Lista exercícios priorizando aqueles que já possuem séries válidas registradas (`has_logs`).
- `getExerciseProgressHistory(exerciseId)`: Agrega por sessão a carga máxima, melhores repetições e volume total levantado, filtrando séries de aquecimento (`warmup`).
- `getWorkoutSessionById(id)`, `updateWorkoutSessionLogs(id, logs)` e `deleteWorkoutSession(id)`: Suporte completo à inspeção, edição retroativa e exclusão de sessões concluídas.
- `getBodyWeightLogs()`, `getLatestBodyWeight()`, `addBodyWeightLog(...)` e `deleteBodyWeightLog(id)`: Gestão completa de peso corporal normalizado em kg.

**Rascunho de Treino Ativo (`active_workout_draft`):**

- `getActiveWorkoutDraft()`, `saveActiveWorkoutDraft(draft)` e `clearActiveWorkoutDraft()`: Persistem o estado da sessão ativa em JSON (`unit`, `sessionLogs`, `restEndAtMs`) junto ao timestamp de início (`startedAtMs`), exibindo banner de retomada na Home (`(tabs)/index.tsx`) e permitindo retomar após fechamento do app.

**Portabilidade JSON (`MAX_SUPPORTED_BACKUP_VERSION = 5`):**

- `exportDatabaseJSON()`: Serializa todas as tabelas (exercícios com `catalog_key`/`user_modified`, rotinas, sessões, logs com `set_type`, peso corporal e `settings`) em um único payload `.json`.
- `validateBackupPayload(backup)`: Valida tipos, estrutura das coleções e versão máxima suportada antes da importação.
- `importDatabaseJSON(backup)`: Executa a restauração completa dentro de `withTransactionSync`, mantendo retrocompatibilidade com backups de versões `v1` a `v5` e limpando qualquer rascunho ativo anterior. Na interface (`data-backup.tsx`), um arquivo de segurança pré-restauração é gravado localmente antes da substituição dos dados.

### 4.3. Serviço de Preferências, Unidades e 1RM (`mobile/src/services/settingsService.ts`)

Gerencia a tabela `user_settings` (`id = 1`) no banco unificado `gymtracker_v2.db` com cache em memória (`cachedSettings`) e invalidação controlada (`invalidateCache()`).

**Preferências Persistidas:**

- `athleteName` e `weeklyGoal` (meta de 1 a 7 treinos por semana).
- `defaultRestSeconds` (descanso padrão) e `autoStartRestTimer` (disparo automático ao concluir série).
- `soundAlertEnabled` (bip sonoro) e `vibrationAlertEnabled` (vibração háptica).
- `weightUnit` (`'kg'` ou `'lb'`), `oneRmFormula` (`'epley'`, `'brzycki'` ou `'lander'`) e `language`.

**Conversão Bidirecional de Unidades:**

- `toDisplayWeight(weightKg, unit)`: Converte cargas e pesagens armazenadas em kg para exibição na interface (kg ou lb).
- `fromDisplayWeight(displayWeight, unit)`: Converte inputs do usuário de volta para kg antes de salvar no SQLite.

**Cálculo Dinâmico de 1RM (`calculateEstimated1RM`):**

- **Epley:**

  $$
  \text{1RM} = \text{Carga} \times \left(1 + \frac{\text{Repetições}}{30}\right)
  $$

- **Brzycki:**

  $$
  \text{1RM} = \text{Carga} \times \frac{36}{37 - \text{Repetições}}
  $$

- **Lander:**

  $$
  \text{1RM} = \frac{100 \times \text{Carga}}{101.3 - 2.67123 \times \text{Repetições}}
  $$

### 4.4. Sessão de Treino Ativa, Timers e Assistentes (`mobile/app/workout/[id].tsx`, `useWorkoutTimers.ts` & `PlateCalculatorModal.tsx`)

**Cronômetro Geral e Timer de Descanso (`useWorkoutTimers.ts` & `alertService.ts`):**

- Cálculo baseado em diferença de relógio (`Date.now() - startedAtMs` e `restEndAtMs - Date.now()`), evitando deriva de tempo quando o app vai para segundo plano.
- Salvamento imediato do rascunho via `AppState` (`onAppBackground`) quando o app perde foco.
- Barra flutuante fixa na base da tela com controles rápidos (`+15s` e `Fechar`), respeitando `autoStartRestTimer`.
- Nos últimos 5 segundos (`restTimeLeft <= 5`), `alertService.ts` dispara bips sonoros via `expo-audio` (`playsInSilentMode: true` com liberação automática de instância via `player.remove()`) e vibração curta, finalizando com vibração dupla ao zerar.

**Classificação de Séries (`N`, `W`, `D`, `F`):**

- Toque direto no indicador da série alterna ciclicamente entre Normal (`1`, `2`, ...), Aquecimento (`W` — âmbar), Drop-set (`D` — roxo) e Falha (`F` — vermelho).
- Séries marcadas como `W` (Aquecimento) são automaticamente ignoradas na apuração de `NOVO PR` e nos gráficos de força.

**Referência da Sessão Anterior (*Ghost Data*):**

- Exibe na coluna `ANTERIOR` a carga (já convertida para `kg` ou `lb`) e repetições feitas na última sessão (ex.: `60×10`). Um toque preenche automaticamente a série atual (incluindo o `set_type` anterior) e propaga a carga para as séries seguintes ainda zeradas.

**Calculadora de Anilhas (`PlateCalculatorModal.tsx` & `plateCalculator.ts`):**

- Diagrama visual da barra mostrando a montagem simétrica por lado e resumo agrupado das anilhas.
- Adapta-se automaticamente a:
  - **kg:** barra olímpica `20 kg`, técnica `15 kg`, reta `12 kg`, barra W `10 kg`, sem barra `0 kg`; incrementos `±2.5 / ±5`.
  - **lb:** olímpica `45 lb`, técnica `35 lb`, barra W `25 lb`, sem barra `0 lb`; incrementos `±5 / ±10`.

### 4.5. Aba de Progresso, Métricas Corporais e Histórico Editável

- **Aba de Progresso (`mobile/app/(tabs)/progress.tsx`):** Seletor modal de exercícios, cards de KPI (`PR Máximo`, `1RM Estimado` e `Volume Máximo`) e gráfico interativo `ProgressChart.tsx` com alternância entre Carga Máxima, 1RM Estimado e Volume Total da Sessão.
- **Peso Corporal (`mobile/app/body-weight.tsx`):** Registro rápido em `kg` ou `lb` com observações, KPIs (**Atual**, **Variação** e **Mín / Máx**), gráfico evolutivo e widget integrado ao Dashboard (`(tabs)/index.tsx`).
- **Histórico Detalhado (`mobile/app/history.tsx` & `mobile/app/workout-history/[id].tsx`):** Inspeção e edição retroativa de sessões concluídas (cargas, repetições, tipos de série e exclusão de séries ou sessões).

### 4.6. Suíte de Testes Automatizados e Pipeline CI (`mobile/src/__tests__/` & `.github/workflows/ci.yml`)

- **Adaptador SQLite em Memória (`sqliteMemoryAdapter.ts`):** Emula a API síncrona do `expo-sqlite` (`execSync`, `runSync`, `getFirstSync`, `getAllSync`, `withTransactionSync`) sobre `sql.js` (WebAssembly puro), garantindo compatibilidade multiplataforma (Windows, macOS e Linux CI) sem dependências nativas C++.
- **Cobertura de Testes (42 testes em Jest):**
  - `databaseMigrations.test.ts`: Migrações `v1` → `v4`, migração legada de `gymtracker.db`, idempotência de seed e proteção `user_modified`.
  - `localDbService.test.ts`: CRUD de exercícios, rotinas, reordenação, bloqueio de duplicados, sessões, histórico e peso corporal.
  - `backupRestore.test.ts`: Exportação/importação JSON v1–v5, validação de payload inválido e atomicidade transacional.
  - `settingsAndCalculations.test.ts`: Conversões `kg`/`lb`, fórmulas de 1RM (Epley, Brzycki, Lander), calculadora de anilhas e cálculos de volume/PR.
- **GitHub Actions (`.github/workflows/ci.yml`):** Executa `prettier --check`, `tsc --noEmit`, `eslint` e `jest --ci` automaticamente em cada `push` e `pull_request` nas branches `main` e `develop`.

---

## 5. Histórico Cronológico de Atualizações

### Atualização 09 — Adaptador SQLite WASM (`sql.js`), Licença GPLv3 Única e Créditos de Mídia

- **Data:** `2026-12-15`
- **Branch:** `chore/phase2-sqlite-tests-lint-ci` → mergeada na `develop`
- **Tipo:** `fix / docs`
- **Arquivos criados/alterados:**
  - `mobile/src/__tests__/helpers/sqliteMemoryAdapter.ts`
  - `mobile/src/__tests__/helpers/jestSetup.ts`
  - `mobile/jest.config.js`
  - `mobile/package.json`
  - `CREDITS.md`
  - `README.md`
  - `CHANGELOG.md`
  - `docs/DOCUMENTACAO.md`
  - Remoção de `mobile/LICENSE`

**O que foi feito:**

- Substituído `better-sqlite3` por `sql.js` (WebAssembly puro) no adaptador de testes SQLite em memória, eliminando falhas de segmentação (`SIGSEGV`) no ambiente Linux do GitHub Actions e mantendo os 42 testes passando.
- Unificada a licença do projeto exclusivamente sob a **GNU General Public License v3.0** (`LICENSE` na raiz) e criado `CREDITS.md` com atribuição formal das 201 animações do ExerciseDB (plano gratuito), ícones Ionicons, fonte `SpaceMono` e áudio sintetizado local.

### Atualização 08 — Blindagem do Banco (`v1`–`v4`), Rascunho de Treino Ativo, Backup v5 e Pipeline CI

- **Data:** `2026-12-15`
- **Branch:** `chore/phase2-sqlite-tests-lint-ci` → mergeada na `develop`
- **Tipo:** `feat / fix / chore`
- **Arquivos criados/alterados:**
  - `mobile/src/database/db.ts`
  - `mobile/src/services/localDbService.ts`
  - `mobile/src/services/settingsService.ts`
  - `mobile/src/services/alertService.ts`
  - `mobile/src/hooks/useWorkoutTimers.ts`
  - `mobile/src/utils/plateCalculator.ts`
  - `mobile/src/utils/workoutCalculations.ts`
  - `mobile/src/components/workout/WorkoutExerciseCard.tsx`
  - `mobile/src/components/workout/EditRoutineExerciseModal.tsx`
  - `mobile/src/components/settings/BefitBottomSheetModal.tsx`
  - `mobile/src/components/settings/SettingsDetailModals.tsx`
  - `mobile/app/_layout.tsx`
  - `mobile/app/(tabs)/index.tsx`
  - `mobile/app/workout/[id].tsx`
  - `mobile/app/settings/data-backup.tsx`
  - `mobile/src/__tests__/`
  - `.github/workflows/ci.yml`

**O que foi feito:**

- Unificado o armazenamento de `user_settings` em `gymtracker_v2.db` com migração automática do banco legado `gymtracker.db` e inicialização atômica em `app/_layout.tsx`.
- Implementadas as migrações `v1`–`v4`, índices de performance, proteção de catálogo (`catalog_key` e `user_modified`) e persistência de treino ativo (`active_workout_draft`) com banner de retomada na Home e timers baseados em timestamps (`useWorkoutTimers`).
- Evoluído o sistema de backup para `version: 5` com validação de schema (`validateBackupPayload`) e snapshot automático de segurança antes de restaurar.
- Criada a suíte com 42 testes automatizados em Jest, configuração de Prettier/ESLint e workflow de CI no GitHub Actions.

### Atualização 07 — Tipos de Série (`N`/`W`/`D`/`F`), Peso Corporal e Histórico Editável

- **Data:** `2026-12-09`
- **Branch:** `feat/set-types-and-bodyweight` → mergeada via PR na `develop`
- **Tipo:** `feat`
- **Arquivos criados/alterados:**
  - `mobile/src/services/localDbService.ts`
  - `mobile/app/(tabs)/index.tsx`
  - `mobile/app/workout/[id].tsx`
  - `mobile/app/history.tsx`
  - `mobile/app/workout-history/[id].tsx`
  - `mobile/app/body-weight.tsx`

**O que foi feito:**

- Adicionada coluna `set_type` (`normal`, `warmup`, `dropset`, `failure`) na tabela `exercise_logs` com migração automática e atualização do backup JSON para `version: 3`.
- Implementado seletor cíclico de tipo de série (`1` → `W` → `D` → `F`) no treino ativo (`workout/[id].tsx`) com legenda visual e exclusão automática de séries de aquecimento (`warmup`) nos cálculos de PR e 1RM estimado.
- Criada a tabela `body_weight_logs` e a tela `body-weight.tsx` com registro rápido em kg/lb, KPIs de variação, gráfico evolutivo e widget de resumo no Dashboard (`(tabs)/index.tsx`).
- Atualizado `history.tsx` e criada a tela `workout-history/[id].tsx` para visualizar, editar cargas/reps/tipos de série ou excluir sessões de treino concluídas.

### Atualização 06 — Configurações Completas, Unidades (`kg`/`lb`), Fórmulas de 1RM e Backup

- **Data:** `2026-12-09`
- **Branch:** `feat/settings-backup` → mergeada via PR na `develop`
- **Tipo:** `feat / fix`
- **Arquivos criados/alterados:**
  - `mobile/app/settings.tsx`
  - `mobile/app/settings/data-backup.tsx`
  - `mobile/src/services/settingsService.ts`
  - `mobile/src/components/PlateCalculatorModal.tsx`
  - `mobile/app/workout/[id].tsx`
  - `mobile/app/(tabs)/progress.tsx`
  - `mobile/components/ExternalLink.tsx`
  - `mobile/components/Themed.tsx`
  - `mobile/components/useColorScheme.ts`

**O que foi feito:**

- Implementado o `settingsService.ts` com persistência em SQLite (`user_settings`), migração automática de colunas (`weight_unit`, `one_rm_formula`, `language`), helpers de conversão `kg` ↔ `lb` e cálculo de 1RM pelas fórmulas Epley, Brzycki e Lander.
- Construída a tela `settings.tsx` com busca, perfil do atleta, meta semanal, configurações de descanso/alertas (com botão de teste ao vivo) e modais *bottom sheet* estilo Befit para seleção de Unidade de carga e Fórmula de 1RM.
- Adaptados `PlateCalculatorModal.tsx`, `workout/[id].tsx` e `progress.tsx` para operar dinamicamente em `kg` ou `lb` e aplicar a fórmula de 1RM selecionada, mantendo o SQLite normalizado em `kg`.
- Atualizado `data-backup.tsx` para incluir as preferências do usuário na exportação `.json` e restaurá-las com fallback retrocompatível na importação.
- Adicionado destaque em tempo real de `NOVO PR` durante o treino ativo, sincronização de unidade via `useFocusEffect`, liberação de instâncias do `expo-audio` e correção dos erros de tipagem nos componentes base (`npx tsc --noEmit` zerado).

### Atualização 05 — Catálogo Embutido, Animações WebP Offline e Assistentes de Treino

- **Branch:** `feat/exercise-catalog` & `feat/workout-helpers` → mergeadas na `develop`
- **Tipo:** `feat`
- **Arquivos criados/alterados:**
  - `mobile/src/components/ExerciseMediaPreview.tsx`
  - `mobile/src/components/ExerciseDetailModal.tsx`
  - `mobile/src/components/PlateCalculatorModal.tsx`
  - `mobile/src/components/ProgressChart.tsx`
  - `mobile/app/workout/[id].tsx`
  - `mobile/app/(tabs)/exercises.tsx`

**O que foi feito:**

- Incorporado catálogo nativo com ~201 exercícios organizados por grupo muscular e componente `ExerciseMediaPreview` com animações WebP 100% offline.
- Criado o `ExerciseDetailModal` para consulta rápida de execução e postura tanto no catálogo quanto durante o treino ativo.
- Implementado o *Ghost Data* (`ANTERIOR`) na tabela de séries do treino ativo com preenchimento em um toque (`handleApplyPreviousSet`).
- Desenvolvido o `PlateCalculatorModal` com representação visual da barra e anilhas por lado, presets de barra e filtro de anilhas disponíveis na academia.

### Atualização 04 — Propagação Automática de Carga e Refinamento de Input

- **Branch:** `feat/progress-charts`
- **Tipo:** `fix` (Melhoria de usabilidade na sessão de treino)
- **Arquivo alterado:** `mobile/app/workout/[id].tsx`

**O que foi feito:**

- Implementada a função `propagateSetWeight` disparada pelo evento `onEndEditing` do campo de carga, replicando o peso digitado para as séries posteriores ainda não concluídas sem sobrescrever séries anteriores ou já finalizadas.
- Adicionado fallback no `toggleSetCompleted` para preencher séries subsequentes zeradas caso a série seja concluída com o teclado ainda aberto.
- Adicionada normalização de separador decimal (`,` → `.`) no salvamento da sessão e `selectTextOnFocus` nos inputs numéricos.

### Atualização 03 — Aba de Progresso, Gráficos SVG e Cálculo de 1RM

- **Data:** `2026-12-08`
- **Branch:** `feat/progress-charts`
- **Tipo:** `feat`
- **Arquivos criados/alterados:**
  - `mobile/app/(tabs)/progress.tsx`
  - `mobile/app/(tabs)/_layout.tsx`
  - `mobile/src/services/localDbService.ts`

**O que foi feito:**

- Criadas as consultas `getExercisesForProgress` e `getExerciseProgressHistory` no `localDbService.ts` com agregação de volume por sessão e cálculo de 1RM estimado.
- Desenvolvida a tela `progress.tsx` com seletor modal de exercícios, cards de KPI, gráfico vetorial em `react-native-svg` e histórico detalhado de sessões.
- Registrada a quarta aba (`Progresso`) no `_layout.tsx` com suporte dinâmico às áreas seguras (`useSafeAreaInsets`).

### Atualização 02 — Migração do Ambiente para Expo SDK 58

- **Data:** `2026-12-08`
- **Branch:** `feat/progress-charts`
- **Tipo:** `chore / fix`
- **Arquivos alterados:**
  - `mobile/package.json`
  - `mobile/package-lock.json`
  - `mobile/app/(tabs)/_layout.tsx`

**O que foi feito:**

- Atualizadas todas as dependências nativas e do ecossistema Expo do SDK 57 para o Expo SDK 58 (`react-native 0.88.1`, `react 19.3.0`, `expo-router ~58.0.34`, `expo-sqlite ~58.0.18`, `expo-audio ~58.0.12`).
- Instalada a dependência `expo-asset` exigida pelo `expo-audio` e eliminadas duplicidades de módulos nativos (`20/20` verificações aprovadas no `expo-doctor`).
- Ajustada a tipagem de cor dos ícones da barra inferior (`color as string`) para compatibilidade com o tipo `ColorValue` do SDK 58.

### Atualização 01 — Base Funcional e Arquitetura Local-First

- **Data:** `2026-12-07`
- **Branch:** `configuração` → mergeada via PR na `develop`
- **Tipo:** `feat` (Versão inicial funcional)
- **Arquivos criados:**
  - Estrutura completa em `mobile/`
  - `localDbService.ts`
  - `(tabs)/index.tsx`
  - `(tabs)/exercises.tsx`
  - `(tabs)/routines.tsx`
  - `add-to-routine/[id].tsx`
  - `workout/[id].tsx`
  - `.gitignore`
  - `README.md`

**O que foi feito:**

- Estruturado o banco de dados local em SQLite com suporte completo a CRUD de exercícios por grupo muscular e fichas de treino.
- Implementada a tela de adição de exercícios em lote (`add-to-routine/[id].tsx`) com bloqueio visual e lógico contra exercícios duplicados na mesma rotina.
- Construída a sessão de treino ativa com cronômetro geral, timer de descanso com barra flutuante (`+10s` / `Pular`), bips sonoros regressivos nos últimos 5 segundos, badge automática de Recorde Pessoal (`PR`) e reordenação/edição de exercícios em tempo real.
- Implementada exportação, importação e restauração completa do banco local em formato `.json`.

---

## 6. Fluxo de Trabalho Git e Roadmap

### Convenções Adotadas

- **Branches Principais:** `main` (versões estáveis públicas) e `develop` (integração contínua das funcionalidades).
- **Branches de Trabalho:** Criadas a partir da `develop` usando prefixos padronizados (`feat/`, `fix/`, `chore/`, `docs/`), sem caracteres especiais ou acentuação.
- **Commits:** Padrão Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).

### Status das Entregas e Próximos Passos

#### 1. Catálogo Completo de Exercícios (`feat/exercise-catalog`) — Concluído
- [x] **Base Nativa Extensa (~201 exercícios):** Catálogo embutido cobrindo Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posteriores, Glúteos, Panturrilhas, Abdômen/Core e Antebraço.
- [x] **Seed Idempotente no SQLite:** População automática na inicialização sem duplicar registros nem sobrescrever exercícios personalizados criados pelo usuário.
- [x] **Busca Instantânea e Filtros:** Pesquisa por nome e filtros por grupo muscular nas telas de Exercícios e Adicionar à Rotina.

#### 2. Animações de Execução Offline-First (`feat/exercise-gifs`) — Concluído
- [x] **Reprodução WebP Offline Embutida (`ExerciseMediaPreview`):** Animações empacotadas localmente sem depender de internet.
- [x] **Modal de Visualização Rápida (`ExerciseDetailModal`):** Exibição da animação em loop e instruções tanto no catálogo quanto durante a sessão de treino ativa (`workout/[id].tsx`).

#### 3. Aba de Configurações, Unidades e Fórmulas de 1RM (`feat/settings-backup`) — Concluído
- [x] **Persistência de Preferências (`user_settings`):** Tabela dedicada no SQLite unificado com migração automática para perfil, meta semanal, descanso, alertas, unidade de medida (`kg` / `lb`), fórmula de 1RM (`Epley`, `Brzycki`, `Lander`) e idioma.
- [x] **Treino & Timers:** Configuração de descanso padrão (`30s` a `180s`), disparo automático ao concluir série e teste ao vivo de bip sonoro e vibração.
- [x] **Gestão de Dados & Backup (`settings/data-backup.tsx`):** Exportação/importação `.json` unificada (banco + preferências) e opção de redefinição completa com confirmação dupla.

#### 4. Assistentes de Treino & Sobrecarga Progressiva (`feat/workout-helpers`) — Concluído
- [x] **Referência do Treino Anterior (*Ghost Data*):** Exibição discreta da carga e repetições da última sessão na linha de cada série com preenchimento em um toque.
- [x] **Calculadora de Anilhas (`PlateCalculatorModal`):** Modal integrado ao cabeçalho e aos cards de exercício calculando a montagem simétrica por lado da barra em `kg` e `lb`.

#### 5. Tipos de Série & Métricas Corporais (`feat/set-types-and-bodyweight`) — Concluído
- [x] **Classificação de Séries (`N`, `W`, `D`, `F`):** Alternância rápida no indicador da série entre Normal, Aquecimento (Warm-up), Drop-set e Até a Falha, desconsiderando séries de aquecimento no cálculo de PR/1RM.
- [x] **Histórico Detalhado de Treinos & Peso Corporal:** Visualização/edição de sessões passadas (`workout-history/[id].tsx`) e registro periódico de peso corporal com acompanhamento evolutivo (`body-weight.tsx`).

#### 6. Blindagem de Dados, Testes Automatizados e CI (`chore/phase2-sqlite-tests-lint-ci`) — Concluído
- [x] **Migrações `v1`–`v4`, Rascunho Ativo e Rollback:** Banco SQLite unificado, proteção `catalog_key`/`user_modified`, retomada de treino em andamento e snapshot pré-restauração.
- [x] **Qualidade e CI:** 42 testes automatizados em Jest (`sql.js` WASM), Prettier, ESLint, `tsc --noEmit`, GitHub Actions, licença GPLv3 única e `CREDITS.md`.

#### 7. Distribuição, Acessibilidade & Polimento (`release/v1.0.0`) — Em Andamento
- [ ] **Timers em Segundo Plano:** Manter tela ativa durante o treino (`expo-keep-awake`) e notificações locais ao término do descanso.
- [ ] **Acessibilidade e Idiomas:** Suporte a leitores de tela (`accessibilityLabel`/`accessibilityRole`) e internacionalização (`pt-BR` e `en`).
- [ ] **Build Android Instalável (`.apk`) e Capturas de Tela:** Geração do pacote via EAS Build na aba *Releases* do GitHub e inclusão de screenshots em `docs/screenshots/`.