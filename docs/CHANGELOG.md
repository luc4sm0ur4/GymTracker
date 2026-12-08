# 📋 Changelog — GymTracker PRO

Todas as alterações notáveis deste projeto são documentadas neste arquivo.

O formato segue as diretrizes do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), utilizando **Semantic Versioning** e commits padronizados com **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`).

---

## [Não Lançado] — Branch `feat/progress-charts`

### ✨ Adicionado (`feat`)
- **Aba de Progresso & 1RM (`mobile/app/(tabs)/progress.tsx`):**
  - Seletor modal de exercícios com destaque visual para exercícios que já possuem séries registradas (`Com dados`).
  - Cards de indicadores (KPIs) exibindo o **Recorde Pessoal (`PR`)**, o **Melhor 1RM Estimado** (Fórmula de Epley) e o **Percentual de Evolução (`%`)** entre a primeira e a última sessão.
  - Gráfico vetorial interativo em `react-native-svg` com gradiente verde neon, pontos clicáveis e alternância instantânea entre **Carga Máxima (kg)** e **1RM Estimado (kg)**.
  - Lista cronológica reversa detalhando cada sessão concluída com carga, repetições e volume total levantado (`kg × reps`).
- **Consultas Analíticas (`mobile/src/services/localDbService.ts`):**
  - Implementados os métodos `getExercisesForProgress()` e `getExerciseProgressHistory()` com agregação por sessão e cálculo automático de 1RM.
- **Navegação Inferior (`mobile/app/(tabs)/_layout.tsx`):**
  - Registrada a quarta aba (`Progresso`) com ajuste dinâmico às áreas seguras do sistema via `useSafeAreaInsets()`.

### 🐛 Corrigido (`fix`)
- **Propagação Automática de Carga (`mobile/app/workout/[id].tsx`):**
  - Implementada a função `propagateSetWeight` disparada pelo `onEndEditing` do campo de carga (`kg`), replicando automaticamente o peso inserido para todas as séries posteriores ainda não concluídas do exercício (sem sobrescrever séries anteriores ou já finalizadas).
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

## 🗺️ Próximas Entregas Planejadas

### 1. Catálogo Ultra Completo de Exercícios (`feat/exercise-catalog`)
- [ ] **Base Nativa Extensa (180–220+ exercícios):** Criação do arquivo `mobile/src/data/defaultExercises.ts` cobrindo variações completas para Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posteriores, Glúteos, Panturrilhas, Abdômen/Core e Antebraço.
- [ ] **Metadados Detalhados:** Inclusão de equipamento utilizado (Barra, Halteres, Máquina, Polia/Cabo, Peso Corporal, Smith, Kettlebell), músculo alvo principal e resumo técnico de execução.
- [ ] **Seed Idempotente no SQLite:** População automática na inicialização sem duplicar registros nem sobrescrever exercícios personalizados criados pelo usuário.
- [ ] **Busca Instantânea e Filtros:** Barra de pesquisa por nome e filtros rápidos por grupo muscular/equipamento nas telas de **Exercícios** e **Adicionar à Rotina**.

### 2. GIFs de Execução Offline-First (`feat/exercise-gifs`)
- [ ] **Reprodução Otimizada (`expo-image`):** Suporte nativo a animações GIF/WebP com política de cache em disco (`cachePolicy="disk"`) para funcionamento sem internet após o primeiro carregamento, mantendo o tamanho do APK enxuto.
- [ ] **Modal de Visualização Rápida:** Exibição da animação em loop e dicas de postura ao tocar no exercício tanto no catálogo quanto durante a sessão de treino ativa (`workout/[id].tsx`), com fallback textual automático caso esteja offline sem cache prévio.

### 3. Aba de Configurações Completa (`feat/settings-screen`)
- [ ] **Persistência de Preferências (`app_settings`):** Tabela dedicada no SQLite para salvar configurações do usuário.
- [ ] **Treino & Timers:** Configuração de tempo de descanso padrão (`45s`, `60s`, `90s`, `120s`), chave para ativar/desativar a propagação automática de carga entre séries e alternância de unidade de medida (`kg` / `lb`).
- [ ] **Áudio & Feedback Sensorial:** Controles independentes para ativar/desativar os bips regressivos dos últimos 5 segundos e a vibração ao encerrar o descanso.
- [ ] **Gestão de Dados & Catálogo:** Centralização da exportação/importação de backup `.json`, botão para atualizar o catálogo padrão de exercícios e opção de resetar apenas o histórico de sessões (com confirmação dupla).

### 4. Assistentes de Treino & Sobrecarga Progressiva (`feat/workout-helpers`)
- [ ] **Referência do Treino Anterior (*Ghost Data*):** Exibição discreta da carga e repetições realizadas na última sessão diretamente na linha de cada série (`Anterior: 27,5 kg × 10`).
- [ ] **Calculadora de Anilhas:** Modal integrado ao campo de carga para calcular rapidamente a distribuição exata de anilhas por lado da barra (com seleção do peso da barra: `20 kg`, `12 kg` ou `0 kg`).

### 5. Tipos de Série & Métricas Corporais (`feat/set-types-and-bodyweight`)
- [ ] **Classificação de Séries (`N`, `W`, `D`, `F`):** Alternância rápida no indicador da série entre **Normal**, **Aquecimento (Warm-up)**, **Drop-set** e **Até a Falha**, desconsiderando séries de aquecimento no cálculo de PR/1RM.
- [ ] **Frequência Semanal & Peso Corporal:** Visualização de dias treinados na semana (*streak*), revisão de treinos passados e registro periódico de peso corporal.

### 6. Distribuição & Documentação Visual (`release/v1.0.0`)
- [ ] **Build Android Instalável (`.apk`):** Geração do pacote via EAS Build e publicação na aba *Releases* do GitHub para instalação direta sem Expo Go.
- [ ] **Capturas de Tela:** Inclusão de screenshots das telas principais em `docs/screenshots/` e atualização visual do `README.md`.