# 📋 Changelog — GymTracker PRO

Todas as alterações notáveis deste projeto são documentadas neste arquivo.

O formato segue as diretrizes do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), utilizando **Semantic Versioning** e commits padronizados com **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`).

---

## [Não Lançado] — Branch `develop` (Atualizado em 2026-12-15)

### ✨ Adicionado (`feat`)
- **Persistência e Recuperação de Treino em Andamento (`active_workout_draft`):**
  - Nova tabela `active_workout_draft` no SQLite (migração `v3`) para salvamento automático em tempo real das séries registradas, unidade ativa e timestamps do cronômetro e do descanso (`mobile/app/workout/[id].tsx`).
  - Banner de retomada rápida na tela inicial (`mobile/app/(tabs)/index.tsx`) e diálogo de confirmação ao sair de um treino em andamento (**Salvar e Sair**, **Descartar Treino** ou **Continuar Treinando**).
  - Hook dedicado `useWorkoutTimers` (`mobile/src/hooks/useWorkoutTimers.ts`) baseado em timestamps absolutos (`startedAtMs` e `restEndAtMs`), garantindo precisão mesmo após suspensão ou fechamento do aplicativo.
- **Proteção do Catálogo e Identificadores Estáveis (`migração v4`):**
  - Adicionadas as colunas `catalog_key` e `user_modified` na tabela `exercises` e a tabela `app_meta` (`catalog_version`) em `mobile/src/database/db.ts`.
  - Sincronização idempotente do catálogo padrão (~201 exercícios) sem sobrescrever exercícios personalizados ou editados pelo usuário.
- **Backup Seguro v5 com Rollback Pré-Restauração (`localDbService.ts` & `data-backup.tsx`):**
  - Validação estrutural rigorosa (`validateBackupPayload`, suportando até `MAX_SUPPORTED_BACKUP_VERSION = 5`) antes de iniciar qualquer restauração.
  - Geração automática de snapshot de segurança (`safety-pre-restore-*.json`) no armazenamento local antes de substituir os dados existentes, com restauração transacional atômica (`withTransactionSync`).

### 🐛 Corrigido (`fix`)
- **Unificação do Banco SQLite (`gymtracker_v2.db`):**
  - Consolidada a persistência de `user_settings` no banco principal `gymtracker_v2.db` com migração automática única das preferências do banco legado `gymtracker.db` (`migrateLegacySettingsIfNeeded`), eliminando conexões divididas entre dois arquivos SQLite.
- **Inicialização Atômica e Ordenada do Banco (`mobile/app/_layout.tsx`):**
  - Execução síncrona e garantida de `initDatabase()` antes da montagem das rotas principais, evitando condições de corrida na leitura inicial.
- **Estabilidade do Pipeline de Testes no Linux CI (`sqliteMemoryAdapter.ts`):**
  - Substituído o adaptador de testes de `better-sqlite3` (addon nativo C++ sujeito a `SIGSEGV` em containers Linux) por `sql.js` (SQLite compilado para WebAssembly puro).

### 🔧 Manutenção e Qualidade (`chore`)
- **Suíte de Testes Automatizados, Lint e CI (`.github/workflows/ci.yml`):**
  - Implementados **42 testes unitários e de integração** em Jest (`mobile/src/__tests__/`) cobrindo migrações `v1`–`v4`, proteção de catálogo, CRUD de rotinas/sessões, cálculo de PR/1RM, calculadora de anilhas, backup/restauração v5 e rollback.
  - Configurados **Prettier**, **ESLint**, verificação estática (`tsc --noEmit`) e pipeline automatizado no GitHub Actions.
- **Modularização de Serviços, Utilitários e Componentes:**
  - Extraídos os módulos `alertService.ts`, `workoutCalculations.ts`, `plateCalculator.ts`, `WorkoutExerciseCard.tsx`, `EditRoutineExerciseModal.tsx`, `BefitBottomSheetModal.tsx` e `SettingsDetailModals.tsx`.

### 📄 Documentação e Licenciamento (`docs`)
- **Unificação da Licença GPLv3 e Atribuições (`LICENSE` & `CREDITS.md`):**
  - Removido o arquivo duplicado `mobile/LICENSE`, mantendo exclusivamente a **GNU General Public License v3.0** na raiz do repositório.
  - Criado `CREDITS.md` documentando as atribuições das 201 animações de exercícios (ExerciseDB — plano gratuito), ícones Ionicons, fonte `SpaceMono` e efeitos sonoros locais.

### 🔜 Próximos Passos para `v1.0.0`
- Manter tela ativa durante o treino (`expo-keep-awake`) e notificações locais ao término do descanso.
- Suporte completo a acessibilidade (`accessibilityLabel` / `accessibilityRole`) e internacionalização (`pt-BR` e `en`).
- Configuração final de identidade no `app.json`, capturas de tela e build Android instalável (`.apk` via EAS Build).

---

## [0.3.0] — 2026-12-09 (`feat/set-types-and-bodyweight` → `develop`)

### ✨ Adicionado (`feat`)
- **Classificação de Séries (`N`, `W`, `D`, `F`):**
  - Migração automática da coluna `set_type` (`normal`, `warmup`, `dropset`, `failure`) na tabela `exercise_logs` (`localDbService.ts`).
  - Seletor cíclico no indicador de cada série na sessão ativa (`mobile/app/workout/[id].tsx`) com legenda visual e preservação do tipo de série ao aplicar dados anteriores (*Ghost Data*).
  - Exibição de badges coloridas (`W`, `D`, `F`) nas linhas de exercícios do histórico (`mobile/app/history.tsx`).
- **Acompanhamento de Peso Corporal (`mobile/app/body-weight.tsx` & `mobile/app/(tabs)/index.tsx`):**
  - Nova tabela `body_weight_logs` no SQLite com armazenamento normalizado em `kg` e conversão automática para `kg` ou `lb`.
  - Tela dedicada para registro rápido de pesagens com observações opcionais, cards de KPI (**Atual**, **Variação** e **Mín / Máx**), gráfico evolutivo (`ProgressChart`) e histórico com exclusão.
  - Card de resumo de **Peso Corporal** integrado ao Dashboard inicial (`(tabs)/index.tsx`) exibindo a última pesagem e badge de variação.
- **Histórico Detalhado e Edição de Sessões (`mobile/app/workout-history/[id].tsx`):**
  - Nova tela acessível pelo Dashboard e pelo Histórico para inspecionar qualquer sessão concluída, editar cargas/repetições, alterar tipos de série (`N`/`W`/`D`/`F`), remover séries individuais ou excluir a sessão completa.
- **Backup JSON v3 (`localDbService.ts`):**
  - Inclusão de `body_weight_logs` e `set_type` na exportação e importação `.json`, mantendo retrocompatibilidade com backups anteriores.

### 🐛 Corrigido (`fix`)
- **Cálculo de Recordes e 1RM:** Séries classificadas como **Aquecimento (`W`)** agora são automaticamente desconsideradas na badge `NOVO PR` do treino ativo, em `getExercisePR()` e nos gráficos/KPIs de `getExerciseProgressHistory()`.

---

## [0.2.0] — 2026-12-09 (`feat/settings-backup` → `develop`)

### ✨ Adicionado (`feat`)
- **Configurações e Preferências (`mobile/app/settings.tsx` & `mobile/src/services/settingsService.ts`):**
  - Persistência na tabela `user_settings` do SQLite com migração automática de schema (`weight_unit`, `one_rm_formula`, `language`, `athlete_name`, `weekly_goal`, `default_rest_seconds`, `auto_start_rest_timer`, `sound_alert_enabled`, `vibration_alert_enabled`).
  - Seletores *bottom sheet* minimalistas no estilo Befit para alternância entre **Unidade de carga** (`kg` e `lb`) e **Fórmula de 1RM** (**Epley**, **Brzycki** e **Lander**).
  - Barra de busca interna nas configurações, edição de perfil/meta semanal e botão de teste ao vivo para bip sonoro e vibração háptica.
- **Suporte Global a Unidades (`kg`/`lb`) e Fórmulas de 1RM:**
  - Conversão automática na leitura (`toDisplayWeight`) e normalização em `kg` na gravação (`fromDisplayWeight`), preservando a consistência histórica no banco de dados.
  - Adaptação dinâmica da **Calculadora de Anilhas (`PlateCalculatorModal.tsx`)** para `kg` (barras de `20`, `15`, `12`, `10`, `0 kg` e passos `±2.5/±5`) e `lb` (barras de `45`, `35`, `25`, `0 lb` e passos `±5/±10`).
  - Atualização dinâmica dos KPIs, gráfico (`ProgressChart`) e histórico na aba **Progresso (`progress.tsx`)** refletindo a unidade e a fórmula de 1RM selecionadas.
- **Backup Unificado (`mobile/app/settings/data-backup.tsx`):**
  - Exportação `.json` contendo todas as tabelas do SQLite e o objeto `settings`.
  - Importação com validação e *fallback* retrocompatível para arquivos de backup gerados em versões anteriores.
- **Catálogo Embutido, Animações WebP e Assistentes de Treino:**
  - Base nativa com ~201 exercícios e componentes `ExerciseMediaPreview` (animações WebP 100% offline) e `ExerciseDetailModal`.
  - Referência da sessão anterior (*Ghost Data* na coluna `ANTERIOR`) na tela de treino ativo com preenchimento rápido em um toque.

### 🐛 Corrigido (`fix`)
- **Sessão de Treino Ativa (`mobile/app/workout/[id].tsx`):**
  - Sincronização automática de cargas já digitadas caso a unidade (`kg` ↔ `lb`) seja alterada nas Configurações durante um treino em andamento (`useFocusEffect`).
  - Destaque imediato de `NOVO PR` no cabeçalho do exercício quando uma série concluída supera o recorde histórico.
  - Liberação explícita das instâncias de áudio do `expo-audio` (`player.remove()`) após a reprodução dos bips regressivos.
- **Tipagem TypeScript (`mobile/components/`):**
  - Corrigidos os erros de tipagem estática em `ExternalLink.tsx`, `Themed.tsx` e `useColorScheme.ts`, zerando falhas em `npx tsc --noEmit`.

---

## [0.1.1] — 2026-12-08 (`feat/progress-charts` → `develop`)

### ✨ Adicionado (`feat`)
- **Aba de Progresso & 1RM (`mobile/app/(tabs)/progress.tsx`):**
  - Seletor modal de exercícios com destaque visual para exercícios que já possuem séries registradas.
  - Cards de indicadores (KPIs) exibindo o **Recorde Pessoal (`PR`)**, o **Melhor 1RM Estimado** e o **Percentual de Evolução (`%`)** entre a primeira e a última sessão.
  - Gráfico vetorial interativo em `react-native-svg` com gradiente verde neon, pontos clicáveis e alternância entre **Carga Máxima**, **1RM Estimado** e **Volume Total**.
  - Lista cronológica reversa detalhando cada sessão concluída com carga, repetições e volume total levantado.
- **Consultas Analíticas (`mobile/src/services/localDbService.ts`):**
  - Implementados os métodos `getExercisesForProgress()` e `getExerciseProgressHistory()` com agregação por sessão.
- **Navegação Inferior (`mobile/app/(tabs)/_layout.tsx`):**
  - Registrada a quarta aba (`Progresso`) com ajuste dinâmico às áreas seguras do sistema via `useSafeAreaInsets()`.

### 🐛 Corrigido (`fix`)
- **Propagação Automática de Carga (`mobile/app/workout/[id].tsx`):**
  - Implementada a função `propagateSetWeight` disparada pelo `onEndEditing` do campo de carga, replicando automaticamente o peso inserido para todas as séries posteriores ainda não concluídas do exercício.
  - Adicionado fallback no `toggleSetCompleted` para preencher séries subsequentes ainda zeradas caso o usuário conclua a série sem fechar o teclado antes.
  - Adicionada normalização de separador decimal (`,` → `.`) ao salvar a sessão e seleção automática do texto ao focar no campo (`selectTextOnFocus`).
- **Tipagem de Ícones no SDK 58 (`mobile/app/(tabs)/_layout.tsx`):**
  - Ajustada a tipagem da prop `color` dos ícones da `TabBar` (`color as string`) para compatibilidade com o tipo `ColorValue` do React Navigation / Expo SDK 58.

### 🔧 Manutenção (`chore`)
- **Migração para Expo SDK 58 (`mobile/package.json`):**
  - Atualizadas todas as dependências do ecossistema Expo e React Native do SDK 57 para o **SDK 58** (`react-native 0.88.1`, `react 19.3.0`, `expo-router ~58.0.34`, `expo-sqlite ~58.0.18`, `expo-audio ~58.0.12`).
  - Adicionada a *peer dependency* `expo-asset` exigida pelo `expo-audio` e eliminadas duplicidades de módulos nativos (`20/20` verificações aprovadas no `expo-doctor`).

---

## [0.1.0] — 2026-12-07 (`configuração` → `develop`)

### ✨ Adicionado (`feat`)
- **Arquitetura Local-First (`mobile/src/services/localDbService.ts`):**
  - Estruturação completa do banco de dados local em SQLite com operações CRUD síncronas para exercícios, rotinas, séries e histórico de sessões.
- **Catálogo de Exercícios e Fichas de Treino (`exercises.tsx`, `routines.tsx`, `add-to-routine/[id].tsx`):**
  - Cadastro, edição e exclusão de exercícios organizados por grupo muscular.
  - Criação de rotinas de treino com adição de exercícios em lote e bloqueio visual/lógico contra exercícios duplicados na mesma ficha.
- **Sessão de Treino Ativa (`mobile/app/workout/[id].tsx`):**
  - Cronômetro geral contínuo da sessão (`MM:SS` / `HH:MM:SS`).
  - Timer de descanso inteligente disparado ao concluir cada série, com barra flutuante (`+10s` / `Pular`), vibração e alerta sonoro regressivo de 5 bips via `expo-audio` (funciona mesmo no modo silencioso).
  - Exibição automática da badge de **Recorde Pessoal (`PR`)** histórico em cada exercício.
  - Reordenação, edição de metas (séries, repetições e descanso) e remoção de exercícios em tempo real sem interromper o treino.
- **Backup e Portabilidade (`mobile/app/(tabs)/index.tsx`):**
  - Exportação, importação e restauração integral do banco de dados local em formato `.json`.
- **Estruturação do Repositório:**
  - Adicionados `.gitignore` (raiz e `mobile/`) e `README.md` com instruções de instalação e arquitetura do projeto.

---

## 🗺️ Status das Entregas e Roadmap

### 1. Catálogo Completo de Exercícios (`feat/exercise-catalog`) — Concluído
- [x] **Base Nativa Extensa (~201 exercícios):** Catálogo embutido cobrindo Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posteriores, Glúteos, Panturrilhas, Abdômen/Core e Antebraço.
- [x] **Seed Idempotente no SQLite:** População automática na inicialização sem duplicar registros nem sobrescrever exercícios personalizados criados pelo usuário.
- [x] **Busca Instantânea e Filtros:** Barra de pesquisa por nome e filtros rápidos por grupo muscular nas telas de **Exercícios** e **Adicionar à Rotina**.

### 2. Animações de Execução Offline-First (`feat/exercise-gifs`) — Concluído
- [x] **Reprodução WebP Offline Embutida (`ExerciseMediaPreview`):** Animações empacotadas localmente sem depender de internet.
- [x] **Modal de Visualização Rápida (`ExerciseDetailModal`):** Exibição da animação em loop e instruções tanto no catálogo quanto durante a sessão de treino ativa (`workout/[id].tsx`).

### 3. Aba de Configurações, Unidades e Fórmulas de 1RM (`feat/settings-backup`) — Concluído
- [x] **Persistência de Preferências (`user_settings`):** Tabela dedicada no SQLite unificado com migração automática para perfil, meta semanal, descanso, alertas, unidade de medida (`kg` / `lb`), fórmula de 1RM (`Epley`, `Brzycki`, `Lander`) e idioma.
- [x] **Treino & Timers:** Configuração de descanso padrão (`30s` a `180s`), disparo automático ao concluir série e teste ao vivo de bip sonoro e vibração.
- [x] **Gestão de Dados & Backup (`settings/data-backup.tsx`):** Exportação/importação `.json` unificada (banco + preferências) e opção de redefinição completa com confirmação dupla.

### 4. Assistentes de Treino & Sobrecarga Progressiva (`feat/workout-helpers`) — Concluído
- [x] **Referência do Treino Anterior (*Ghost Data*):** Exibição discreta da carga e repetições realizadas na última sessão diretamente na linha de cada série com preenchimento em um toque.
- [x] **Calculadora de Anilhas (`PlateCalculatorModal`):** Modal integrado para calcular a distribuição simétrica de anilhas por lado da barra em `kg` e `lb`.

### 5. Tipos de Série & Métricas Corporais (`feat/set-types-and-bodyweight`) — Concluído
- [x] **Classificação de Séries (`N`, `W`, `D`, `F`):** Alternância rápida no indicador da série entre **Normal**, **Aquecimento (Warm-up)**, **Drop-set** e **Até a Falha**, desconsiderando séries de aquecimento no cálculo de PR/1RM.
- [x] **Histórico Detalhado de Treinos & Peso Corporal:** Visualização/edição de sessões passadas (`workout-history/[id].tsx`) e registro periódico de peso corporal com acompanhamento evolutivo (`body-weight.tsx`).

### 6. Blindagem de Dados, Testes Automatizados e CI (`chore/phase2-sqlite-tests-lint-ci`) — Concluído
- [x] **Migrações Versionadas (`v1`–`v4`), Rascunho Ativo e Rollback:** Banco SQLite unificado (`gymtracker_v2.db`), proteção de catálogo via `catalog_key`/`user_modified`, recuperação de treino interrompido e snapshot de segurança antes de restaurar backups.
- [x] **Qualidade e Integração Contínua:** 42 testes automatizados em Jest (`sql.js` WASM), Prettier, ESLint, `tsc --noEmit`, GitHub Actions, licença GPLv3 única e `CREDITS.md`.

### 7. Distribuição, Acessibilidade & Polimento (`release/v1.0.0`) — Em Andamento
- [ ] **Timers em Segundo Plano:** Manter tela ativa durante o treino (`expo-keep-awake`) e notificações locais ao término do descanso.
- [ ] **Acessibilidade e Idiomas:** Suporte a leitores de tela (`accessibilityLabel`/`accessibilityRole`) e internacionalização (`pt-BR` e `en`).
- [ ] **Build Android Instalável (`.apk`) e Capturas de Tela:** Geração do pacote via EAS Build na aba *Releases* do GitHub e inclusão de screenshots em `docs/screenshots/`.