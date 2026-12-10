# 📘 Documentação Técnica & Histórico de Evolução — GymTracker PRO

Documentação viva do **GymTracker PRO**, registrando a arquitetura, decisões técnicas, funcionalidades implementadas e o histórico cronológico de atualizações desde a estruturação inicial até a versão atual.

---

## 1. Visão Geral e Princípios de Projeto

O **GymTracker PRO** é um aplicativo mobile para registro e acompanhamento de treinos de musculação, projetado para operar **100% offline** e com foco em agilidade durante o uso real dentro da academia.

### Pilares Arquiteturais
- **Local-First & Offline-First:** Todos os dados (exercícios, rotinas, séries, cargas, mídias WebP, configurações e histórico) são persistidos localmente no dispositivo em SQLite e assets embutidos, sem dependência de conexão com a internet ou servidores externos.
- **Normalização de Dados em Banco:** Independentemente da unidade exibida na interface (`kg` ou `lb`), todas as cargas são convertidas e armazenadas em **quilogramas (`kg`)** no SQLite, garantindo integridade matemática em gráficos históricos, recordes pessoais (PRs) e backups ao alternar de unidade.
- **UX-First (Atrito Mínimo):** Fluxos pensados para uso com uma mão entre séries — referência da última sessão (*Ghost Data*) aplicável com um toque, propagação automática de carga, calculadora visual de anilhas integrada, seleção integral de texto ao focar no campo e disparo automático do descanso ao concluir cada série.
- **Identidade Visual:** Interface minimalista em tema escuro OLED (`#0B0E14` e `#121824`) com alto contraste e destaques em verde neon (`#00ff00`), azul ciano (`#38BDF8`) e dourado (`#FFD700`) para recordes pessoais.

---

## 2. Stack Tecnológica

| Camada | Tecnologia / Biblioteca | Versão / Detalhes |
| :--- | :--- | :--- |
| **Framework Mobile** | React Native + Expo | Expo SDK `~58.0.0` / React Native `0.88.1` |
| **Linguagem** | TypeScript | Tipagem estrita (`@types/react ~19.3.0`) |
| **Navegação** | Expo Router | Roteamento baseado em arquivos (`app/`) |
| **Banco de Dados** | Expo SQLite (`expo-sqlite`) | Persistência relacional local (`~58.0.18`) |
| **Gráficos Vetoriais** | React Native SVG (`react-native-svg`) | Renderização nativa de curvas e áreas (`15.16.0`) |
| **Áudio & Feedback** | `expo-audio` + `Vibration` | Alertas sonoros no modo silencioso (`~58.0.12`) e feedback háptico |
| **Portabilidade** | `expo-file-system`, `expo-sharing`, `expo-document-picker` | Exportação e restauração de backup `.json` |
| **Ícones & Layout** | `@expo/vector-icons` (Ionicons) + `react-native-safe-area-context` | Adaptação às áreas seguras do sistema |

---

## 3. Estrutura de Diretórios

```text
GymTracker/
├── docs/
│   └── DOCUMENTACAO.md                     # Documentação técnica e log de atualizações
├── mobile/
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx                 # Navegação inferior (Início, Exercícios, Treinos, Progresso)
│   │   │   ├── index.tsx                   # Dashboard inicial, atalhos rápidos e resumo semanal
│   │   │   ├── exercises.tsx               # Catálogo CRUD de exercícios com busca, filtros e preview WebP
│   │   │   ├── routines.tsx                # Listagem e criação de fichas de treino
│   │   │   └── progress.tsx                # Gráficos SVG de carga, 1RM dinâmico, volume e histórico
│   │   ├── add-to-routine/
│   │   │   └── [id].tsx                    # Adição de exercícios em lote com bloqueio de duplicados
│   │   ├── settings/
│   │   │   └── data-backup.tsx             # Exportação/importação JSON (banco + preferências) e reset
│   │   ├── settings.tsx                    # Central de configurações (perfil, treino, alertas, kg/lb, 1RM)
│   │   └── workout/
│   │       └── [id].tsx                    # Sessão de treino ativa, timers, PRs, Ghost Data e anilhas
│   ├── components/
│   │   ├── ExternalLink.tsx                # Wrapper tipado de links externos (Expo Router)
│   │   ├── Themed.tsx                      # Componentes base compatíveis com React 19
│   │   └── useColorScheme.ts               # Hook de esquema de cores normalizado
│   ├── src/
│   │   ├── components/
│   │   │   ├── ExerciseDetailModal.tsx     # Modal de detalhes, execução e animação do exercício
│   │   │   ├── ExerciseMediaPreview.tsx    # Renderizador offline-first de thumbnails/animações WebP
│   │   │   ├── PlateCalculatorModal.tsx    # Calculadora visual de anilhas por lado (kg e lb)
│   │   │   └── ProgressChart.tsx           # Gráfico vetorial SVG interativo
│   │   └── services/
│   │       ├── localDbService.ts           # Camada de acesso ao SQLite, métricas e backup do banco
│   │       └── settingsService.ts          # Preferências do usuário, conversão kg/lb e fórmulas 1RM
│   ├── app.json
│   ├── package.json
│   └── tsconfig.json
├── .gitignore
├── CHANGELOG.md
└── README.md

## 4. Especificação Técnica dos Módulos

### 4.1. Camada de Dados (`mobile/src/services/localDbService.ts`)

Centraliza todas as consultas síncronas (`getAllSync`, `runSync`) ao SQLite.

**Entidades principais:**

- `exercises`: Catálogo embutido (~201 exercícios) e personalizados (`id`, `name`, `category`, metadados).
- `routines` e `routine_exercises`: Fichas de treino e vínculo ordenado de exercícios com metas (`target_sets`, `target_reps`, `rest_time_seconds`).
- `workout_sessions` e `exercise_logs`: Registro histórico de cada treino finalizado (`start_time`, `end_time`, `set_number`, `reps_completed`, `weight_kg`).

**Consultas analíticas e histórico:**

- `getExercisePR(exerciseId)`: Retorna a maior carga histórica registrada (em kg) para exibição da badge de Recorde Pessoal.
- `getLastPerformanceForExercise(exerciseId)`: Recupera as séries da última sessão concluída daquele exercício para alimentar o Ghost Data durante o treino.
- `getExercisesForProgress()`: Lista exercícios priorizando aqueles que já possuem séries registradas (`session_count`).
- `getExerciseProgressHistory(exerciseId)`: Agrega por sessão a carga máxima, melhores repetições e volume total levantado.

**Portabilidade JSON:** Serializa todas as tabelas em um único payload `.json` para compartilhamento/backup e permite restauração completa no banco local.

### 4.2. Serviço de Preferências, Unidades e 1RM (`mobile/src/services/settingsService.ts`)

Gerencia a tabela `user_settings` no SQLite com migração automática de schema (`ALTER TABLE`) e fornece utilitários centralizados para toda a aplicação.

**Preferências persistidas:**

- `athleteName` e `weeklyGoal` (meta de 1 a 7 treinos por semana).
- `defaultRestSeconds` (descanso padrão) e `autoStartRestTimer` (disparo automático ao concluir série).
- `soundAlertEnabled` (bip sonoro) e `vibrationAlertEnabled` (vibração háptica).
- `weightUnit` (`'kg'` ou `'lb'`), `oneRmFormula` (`'epley'`, `'brzycki'` ou `'lander'`) e `language`.

**Conversão bidirecional de unidades:**

- `toDisplayWeight(weightKg, unit)`: Converte cargas armazenadas em kg para exibição na interface (kg ou lb).
- `fromDisplayWeight(displayWeight, unit)`: Converte inputs do usuário de volta para kg antes de salvar no SQLite.

**Cálculo dinâmico de 1RM (`calculateEstimated1RM`):**

- **Epley:**

  \[
  \text{1RM} = \text{Carga} \times \left(1 + \frac{\text{Repetições}}{30}\right)
  \]

- **Brzycki:**

  \[
  \text{1RM} = \text{Carga} \times \frac{36}{37 - \text{Repetições}}
  \]

- **Lander:**

  \[
  \text{1RM} = \frac{100 \times \text{Carga}}{101.3 - 2.67123 \times \text{Repetições}}
  \]

### 4.3. Sessão de Treino Ativa e Assistentes (`mobile/app/workout/[id].tsx` e `PlateCalculatorModal.tsx`)

**Cronômetro geral e timer de descanso:**

- Contador contínuo da sessão (`MM:SS` ou `HH:MM:SS`).
- Barra flutuante fixa na base da tela com controles rápidos (`+10s` e `Pular`), respeitando a preferência de início automático (`autoStartRestTimer`).

**Contagem regressiva sensorial:**

Nos últimos 5 segundos (`restTimeLeft <= 5`), dispara bips sonoros via `expo-audio` (com `playsInSilentMode: true` e liberação automática de instância via `player.remove()`), acompanhados de vibração curta (120 ms), finalizando com vibração dupla ao zerar.

**Referência da sessão anterior (Ghost Data):**

Exibe na coluna **ANTERIOR** a carga (já convertida para kg ou lb) e repetições feitas na última sessão (ex.: `60×10`). Um toque no badge preenche automaticamente a série atual e propaga a carga para as séries seguintes ainda zeradas.

**Preenchimento inteligente e sincronização de unidade:**

- Propagação automática de carga via `onEndEditing` e fallback ao concluir série (`toggleSetCompleted`).
- Sincronização automática via `useFocusEffect` caso a unidade de carga (kg ↔ lb) seja alterada nas Configurações com um treino em andamento.
- Atualização em tempo real da badge de PR para **NOVO PR** quando uma série concluída supera o recorde histórico.

**Calculadora de anilhas (`PlateCalculatorModal.tsx`):**

- Diagrama visual da barra mostrando a montagem simétrica por lado e resumo agrupado das anilhas.
- Adapta-se automaticamente às unidades:
  - **kg:** barra olímpica 20 kg, técnica 15 kg, reta 12 kg, barra W 10 kg, sem barra 0 kg; incrementos ±2.5 / ±5.
  - **lb:** olímpica 45 lb, técnica 35 lb, barra W 25 lb, sem barra 0 lb; incrementos ±5 / ±10.
- Filtro interativo das anilhas disponíveis na academia e botão para aplicar a carga calculada diretamente nas séries pendentes do exercício.

### 4.4. Aba de Progresso e 1RM (`mobile/app/(tabs)/progress.tsx`)

- **Seletor modal e atalhos rápidos:** Lista os exercícios com histórico registrado e exibe chips de troca rápida no topo da tela.
- **Indicadores (KPIs):** Exibe o PR Máximo, o 1RM Estimado (identificando a fórmula ativa: EPLEY, BRZYCKI ou LANDER) e o Volume Máximo (kg/t ou lb/klb).
- **Gráfico interativo (`ProgressChart.tsx`):** Alternância instantânea entre Carga Máxima, 1RM Estimado e Volume Total da Sessão, com pontos selecionáveis e cálculo de evolução percentual (%).

### 4.5. Configurações e Backup (`mobile/app/settings.tsx` e `mobile/app/settings/data-backup.tsx`)

- **Tela de Configurações (`settings.tsx`):** Busca instantânea por palavra-chave, edição de perfil/meta semanal, preferências de descanso, teste ao vivo de alertas sonoros/hápticos e seletores bottom sheet no estilo minimalista (puxador superior, título centralizado e pílulas arredondadas) para Unidade de carga e Fórmula de 1RM.
- **Dados e Backup (`data-backup.tsx`):** Exporta um arquivo `.json` unificado contendo todo o banco SQLite e o objeto `settings`, e restaura backups com validação e fallback seguro para arquivos gerados em versões anteriores.

---

## 5. Histórico Cronológico de Atualizações

### Atualização 06 — Configurações Completas, Unidades (kg/lb), Fórmulas de 1RM e Backup

- **Branch:** `feat/settings-backup` → mergeada via PR na `develop`
- **Tipo:** `feat` / `fix`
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

- Implementado o `settingsService.ts` com persistência em SQLite (`user_settings`), migração automática de colunas (`weight_unit`, `one_rm_formula`, `language`), helpers de conversão kg ↔ lb e cálculo de 1RM pelas fórmulas Epley, Brzycki e Lander.
- Construída a tela `settings.tsx` com busca, perfil do atleta, meta semanal, configurações de descanso/alertas (com botão de teste ao vivo) e modais bottom sheet estilo Befit para seleção de Unidade de carga e Fórmula de 1RM.
- Adaptados `PlateCalculatorModal.tsx`, `workout/[id].tsx` e `progress.tsx` para operar dinamicamente em kg ou lb e aplicar a fórmula de 1RM selecionada, mantendo o SQLite normalizado em kg.
- Atualizado `data-backup.tsx` para incluir as preferências do usuário na exportação `.json` e restaurá-las com fallback retrocompatível na importação.
- Adicionado destaque em tempo real de NOVO PR durante o treino ativo, sincronização de unidade via `useFocusEffect`, liberação de instâncias do `expo-audio` e correção dos erros de tipagem nos componentes base (`npx tsc --noEmit` zerado).

### Atualização 05 — Catálogo Embutido, Animações WebP Offline e Assistentes de Treino

- **Branch:** `feat/exercise-catalog` e `feat/workout-helpers` → mergeadas na `develop`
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
- Implementado o Ghost Data (ANTERIOR) na tabela de séries do treino ativo com preenchimento em um toque (`handleApplyPreviousSet`).
- Desenvolvido o `PlateCalculatorModal` com representação visual da barra e anilhas por lado, presets de barra e filtro de anilhas disponíveis na academia.

### Atualização 04 — Propagação Automática de Carga e Refinamento de Input

- **Branch:** `feat/progress-charts`
- **Tipo:** `fix` (melhoria de usabilidade na sessão de treino)
- **Arquivo alterado:** `mobile/app/workout/[id].tsx`

**O que foi feito:**

- Implementada a função `propagateSetWeight`, disparada pelo evento `onEndEditing` do campo de carga, replicando o peso digitado para as séries posteriores ainda não concluídas sem sobrescrever séries anteriores ou já finalizadas.
- Adicionado fallback no `toggleSetCompleted` para preencher séries subsequentes zeradas caso a série seja concluída com o teclado ainda aberto.
- Adicionada normalização de separador decimal (`,` → `.`) no salvamento da sessão e `selectTextOnFocus` nos inputs numéricos.

### Atualização 03 — Aba de Progresso, Gráficos SVG e Cálculo de 1RM

- **Branch:** `feat/progress-charts`
- **Tipo:** `feat`
- **Arquivos criados/alterados:**
  - `mobile/app/(tabs)/progress.tsx`
  - `mobile/app/(tabs)/_layout.tsx`
  - `mobile/src/services/localDbService.ts`

**O que foi feito:**

- Criadas as consultas `getExercisesForProgress` e `getExerciseProgressHistory` no `localDbService.ts` com agregação de volume por sessão e cálculo de 1RM estimado.
- Desenvolvida a tela `progress.tsx` com seletor modal de exercícios, cards de KPI, gráfico vetorial em `react-native-svg` e histórico detalhado de sessões.
- Registrada a quarta aba (Progresso) no `_layout.tsx` com suporte dinâmico às áreas seguras (`useSafeAreaInsets`).

### Atualização 02 — Migração do Ambiente para Expo SDK 58

- **Branch:** `feat/progress-charts`
- **Tipo:** `chore` / `fix`
- **Arquivos alterados:**
  - `mobile/package.json`
  - `mobile/package-lock.json`
  - `mobile/app/(tabs)/_layout.tsx`

**O que foi feito:**

- Atualizadas todas as dependências nativas e do ecossistema Expo do SDK 57 para o Expo SDK 58 (`react-native 0.88.1`, `react 19.3.0`, `expo-router ~58.0.34`, `expo-sqlite ~58.0.18`, `expo-audio ~58.0.12`).
- Instalada a dependência `expo-asset` exigida pelo `expo-audio` e eliminadas duplicidades de módulos nativos (20/20 verificações aprovadas no `expo-doctor`).
- Ajustada a tipagem de cor dos ícones da barra inferior (`color as string`) para compatibilidade com o tipo `ColorValue` do SDK 58.

### Atualização 01 — Base Funcional e Arquitetura Local-First

- **Branch:** `configuração` → mergeada via PR na `develop`
- **Tipo:** `feat` (versão inicial funcional)
- **Arquivos criados:** Estrutura completa em `mobile/`, `localDbService.ts`, `(tabs)/index.tsx`, `(tabs)/exercises.tsx`, `(tabs)/routines.tsx`, `add-to-routine/[id].tsx`, `workout/[id].tsx`, `.gitignore` e `README.md`.

**O que foi feito:**

- Estruturado o banco de dados local em SQLite com suporte completo a CRUD de exercícios por grupo muscular e fichas de treino.
- Implementada a tela de adição de exercícios em lote (`add-to-routine/[id].tsx`) com bloqueio visual e lógico contra exercícios duplicados na mesma rotina.
- Construída a sessão de treino ativa com cronômetro geral, timer de descanso com barra flutuante (+10s / Pular), bips sonoros regressivos nos últimos 5 segundos, badge automática de Recorde Pessoal (PR) e reordenação/edição de exercícios em tempo real.
- Implementada exportação, importação e restauração completa do banco local em formato `.json`.

---

## 6. Fluxo de Trabalho Git e Roadmap

### Convenções adotadas

- **Branches principais:** `main` (versões estáveis públicas) e `develop` (integração contínua das funcionalidades).
- **Branches de trabalho:** Criadas a partir da `develop` usando prefixos padronizados (`feat/`, `fix/`, `chore/`, `docs/`), sem caracteres especiais ou acentuação.
- **Commits:** Padrão Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).

### Status das entregas e próximos passos

#### 1. Catálogo Completo de Exercícios (`feat/exercise-catalog`) — Concluído

- [x] **Base Nativa Extensa (~201 exercícios):** Catálogo embutido cobrindo Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posteriores, Glúteos, Panturrilhas, Abdômen/Core e Antebraço.
- [x] **Seed Idempotente no SQLite:** População automática na inicialização sem duplicar registros nem sobrescrever exercícios personalizados criados pelo usuário.
- [x] **Busca Instantânea e Filtros:** Pesquisa por nome e filtros por grupo muscular nas telas de Exercícios e Adicionar à Rotina.

#### 2. Animações de Execução Offline-First (`feat/exercise-gifs`) — Concluído

- [x] **Reprodução WebP Offline Embutida (`ExerciseMediaPreview`):** Animações leves empacotadas localmente sem depender de conexão externa.
- [x] **Modal de Visualização Rápida (`ExerciseDetailModal`):** Exibição da animação em loop e instruções tanto no catálogo quanto durante a sessão de treino ativa (`workout/[id].tsx`).

#### 3. Aba de Configurações, Unidades e Fórmulas de 1RM (`feat/settings-backup`) — Concluído

- [x] **Persistência de Preferências (`user_settings`):** Tabela dedicada no SQLite com migração automática para perfil, meta semanal, descanso, alertas, unidade de medida (kg / lb), fórmula de 1RM (Epley, Brzycki, Lander) e idioma.
- [x] **Treino e Timers:** Configuração de descanso padrão (30s a 180s), disparo automático ao concluir série e teste ao vivo de bip sonoro e vibração.
- [x] **Gestão de Dados e Backup (`settings/data-backup.tsx`):** Exportação/importação `.json` unificada (banco + preferências) e opção de redefinição completa com confirmação dupla.

#### 4. Assistentes de Treino e Sobrecarga Progressiva (`feat/workout-helpers`) — Concluído

- [x] **Referência do Treino Anterior (Ghost Data):** Exibição discreta da carga e repetições da última sessão na linha de cada série com preenchimento em um toque.
- [x] **Calculadora de Anilhas (`PlateCalculatorModal`):** Modal integrado ao cabeçalho e aos cards de exercício calculando a montagem simétrica por lado da barra em kg e lb.

#### 5. Tipos de Série e Métricas Corporais (`feat/set-types-and-bodyweight`) — Planejado

- [ ] **Classificação de Séries (N, W, D, F):** Alternância rápida no indicador da série entre Normal, Aquecimento (Warm-up), Drop-set e Até a Falha, desconsiderando séries de aquecimento no cálculo de PR/1RM.
- [ ] **Histórico Detalhado de Treinos e Peso Corporal:** Visualização e edição de treinos passados concluídos e registro periódico de peso corporal com acompanhamento evolutivo.

#### 6. Distribuição e Documentação Visual (`release/v1.0.0`) — Planejado

- [ ] **Build Android Instalável (.apk):** Geração do pacote via EAS Build e publicação na aba Releases do GitHub para instalação direta sem Expo Go.
- [ ] **Capturas de Tela:** Inclusão de screenshots das telas principais em `docs/screenshots/` e atualização visual do `README.md`.
