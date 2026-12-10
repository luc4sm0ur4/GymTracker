# 📋 Changelog — GymTracker PRO

Todas as alterações notáveis deste projeto são documentadas neste arquivo.

O formato segue as diretrizes do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), utilizando **Semantic Versioning** e commits padronizados com **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`).

---

## [Não Lançado] — Branch `develop`

- Preparação para build Android instalável (`.apk` via EAS Build), capturas de tela e fechamento da versão `v1.0.0`.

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

## 🗺️ Status das Entregas e Próximos Passos

### 1. Catálogo Completo de Exercícios (`feat/exercise-catalog`) — Concluído
- [x] **Base Nativa Extensa (~201 exercícios):** Catálogo embutido cobrindo Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posteriores, Glúteos, Panturrilhas, Abdômen/Core e Antebraço.
- [x] **Seed Idempotente no SQLite:** População automática na inicialização sem duplicar registros nem sobrescrever exercícios personalizados criados pelo usuário.
- [x] **Busca Instantânea e Filtros:** Barra de pesquisa por nome e filtros rápidos por grupo muscular nas telas de **Exercícios** e **Adicionar à Rotina**.

#### 2. Animações de Execução Offline-First (`feat/exercise-gifs`) — Concluído
- [x] **Reprodução WebP Offline Embutida (`ExerciseMediaPreview`):** Animações empacotadas localmente sem depender de internet.
- [x] **Modal de Visualização Rápida (`ExerciseDetailModal`):** Exibição da animação em loop e instruções tanto no catálogo quanto durante a sessão de treino ativa (`workout/[id].tsx`).

### 3. Aba de Configurações, Unidades e Fórmulas de 1RM (`feat/settings-backup`) — Concluído
- [x] **Persistência de Preferências (`user_settings`):** Tabela dedicada no SQLite com migração automática para perfil, meta semanal, descanso, alertas, unidade de medida (`kg` / `lb`), fórmula de 1RM (`Epley`, `Brzycki`, `Lander`) e idioma.
- [x] **Treino & Timers:** Configuração de descanso padrão (`30s` a `180s`), disparo automático ao concluir série e teste ao vivo de bip sonoro e vibração.
- [x] **Gestão de Dados & Backup (`settings/data-backup.tsx`):** Exportação/importação `.json` unificada (banco + preferências) e opção de redefinição completa com confirmação dupla.

### 4. Assistentes de Treino & Sobrecarga Progressiva (`feat/workout-helpers`) — Concluído
- [x] **Referência do Treino Anterior (*Ghost Data*):** Exibição discreta da carga e repetições realizadas na última sessão diretamente na linha de cada série com preenchimento em um toque.
- [x] **Calculadora de Anilhas (`PlateCalculatorModal`):** Modal integrado para calcular a distribuição simétrica de anilhas por lado da barra em `kg` e `lb`.

### 5. Tipos de Série & Métricas Corporais (`feat/set-types-and-bodyweight`) — Concluído
- [x] **Classificação de Séries (`N`, `W`, `D`, `F`):** Alternância rápida no indicador da série entre **Normal**, **Aquecimento (Warm-up)**, **Drop-set** e **Até a Falha**, desconsiderando séries de aquecimento no cálculo de PR/1RM.
- [x] **Histórico Detalhado de Treinos & Peso Corporal:** Visualização/edição de sessões passadas (`workout-history/[id].tsx`) e registro periódico de peso corporal com acompanhamento evolutivo (`body-weight.tsx`).

### 6. Distribuição & Documentação Visual (`release/v1.0.0`) — Planejado
- [ ] **Build Android Instalável (`.apk`):** Geração do pacote via EAS Build e publicação na aba *Releases* do GitHub para instalação direta sem Expo Go.
- [ ] **Capturas de Tela:** Inclusão de screenshots das telas principais em `docs/screenshots/` e atualização visual do `README.md`.