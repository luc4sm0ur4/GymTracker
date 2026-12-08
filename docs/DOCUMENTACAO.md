# 📘 Documentação Técnica & Histórico de Evolução — GymTracker PRO

Documentação viva do **GymTracker PRO**, registrando a arquitetura, decisões técnicas, funcionalidades implementadas e o histórico cronológico de atualizações desde a estruturação inicial até a versão atual.

---

## 1. Visão Geral e Princípios de Projeto

O **GymTracker PRO** é um aplicativo mobile para registro e acompanhamento de treinos de musculação, projetado para operar **100% offline** e com foco em agilidade durante o uso real dentro da academia.

### Pilares Arquiteturais
- **Local-First & Offline-First:** Todos os dados (exercícios, rotinas, séries, cargas e histórico) são persistidos localmente em SQLite no dispositivo, sem dependência de conexão com a internet ou servidores externos.
- **UX-First (Atrito Mínimo):** Fluxos pensados para uso com uma mão entre séries — preenchimento rápido de carga com propagação automática, seleção automática de texto ao focar no campo e disparo automático do descanso ao concluir cada série.
- **Identidade Visual:** Interface minimalista em tema escuro (`#0B0E14` e `#121824`) com alto contraste e destaques em verde neon (`#00ff00`) e dourado (`#FFD700`) para recordes pessoais.

---

## 2. Stack Tecnológica

| Camada | Tecnologia / Biblioteca | Versão / Detalhes |
| :--- | :--- | :--- |
| **Framework Mobile** | React Native + Expo | Expo SDK `~58.0.0` / React Native `0.88.1` |
| **Linguagem** | TypeScript | Tipagem estrita (`@types/react ~19.3.0`) |
| **Navegação** | Expo Router | Roteamento baseado em arquivos (`app/`) |
| **Banco de Dados** | Expo SQLite (`expo-sqlite`) | Persistência relacional local (`~58.0.18`) |
| **Gráficos Vetoriais** | React Native SVG (`react-native-svg`) | Renderização nativa de curvas e áreas (`15.16.0`) |
| **Áudio & Feedback** | `expo-audio` + `Vibration` | Alertas sonoros no modo silencioso (`~58.0.12`) |
| **Portabilidade** | `expo-file-system`, `expo-sharing`, `expo-document-picker` | Exportação e restauração de backup `.json` |
| **Ícones & Layout** | `@expo/vector-icons` (Ionicons) + `react-native-safe-area-context` | Adaptação às áreas seguras do sistema |

---

## 3. Estrutura de Diretórios

```text
GymTracker/
├── docs/
│   └── DOCUMENTACAO.md               # Documentação técnica e log de atualizações
├── mobile/
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx           # Navegação inferior (Início, Exercícios, Treinos, Progresso)
│   │   │   ├── index.tsx             # Dashboard inicial e backup/restauração JSON
│   │   │   ├── exercises.tsx         # Catálogo CRUD de exercícios por grupo muscular
│   │   │   ├── routines.tsx          # Listagem e criação de fichas de treino
│   │   │   └── progress.tsx          # Gráficos SVG de carga, cálculo de 1RM e histórico
│   │   ├── add-to-routine/
│   │   │   └── [id].tsx              # Adição de exercícios em lote com bloqueio de duplicados
│   │   └── workout/
│   │       └── [id].tsx              # Sessão de treino ativa, timers, PRs e propagação de carga
│   ├── src/
│   │   └── services/
│   │       └── localDbService.ts     # Camada única de acesso ao SQLite, métricas e backup
│   ├── app.json
│   ├── package.json
│   └── tsconfig.json
├── .gitignore
├── CHANGELOG.md
└── README.md
```

---

## 4. Especificação Técnica dos Módulos

### 4.1. Camada de Dados (`mobile/src/services/localDbService.ts`)
Centraliza todas as consultas síncronas (`getAllSync`, `runSync`) ao SQLite:
- **Entidades Principais:**
  - `exercises`: Catálogo de exercícios (`id`, `name`, `category`).
  - `routines` e `routine_exercises`: Fichas de treino e vínculo ordenado de exercícios com metas (`target_sets`, `target_reps`, `rest_time_seconds`).
  - `workout_sessions` e `exercise_logs`: Registro histórico de cada treino finalizado (`start_time`, `end_time`, `set_number`, `reps_completed`, `weight_kg`).
- **Consultas Analíticas:**
  - `getExercisePR(exerciseId)`: Retorna a maior carga histórica registrada para exibição da badge de Recorde Pessoal.
  - `getExercisesForProgress()`: Lista todos os exercícios priorizando aqueles que já possuem séries registradas (`has_logs`).
  - `getExerciseProgressHistory(exerciseId)`: Agrega por sessão a carga máxima, melhores repetições, volume total levantado e o **1RM estimado** via Fórmula de Epley:
    $$\text{1RM} = \text{Carga} \times \left(1 + \frac{\text{Repetições}}{30}\right)$$
- **Portabilidade JSON:** Serializa todas as tabelas em um único arquivo `.json` para compartilhamento/backup e permite restauração completa no banco local.

### 4.2. Sessão de Treino Ativa (`mobile/app/workout/[id].tsx`)
- **Cronômetro Geral:** Contador contínuo desde a abertura da sessão (`MM:SS` ou `HH:MM:SS`).
- **Timer de Descanso Inteligente:**
  - Inicia automaticamente ao marcar uma série como concluída, respeitando o tempo configurado para aquele exercício.
  - Barra flutuante fixa na base da tela com controles rápidos (`+10s` e `Pular`).
  - **Contagem Regressiva Sensorial:** Nos últimos 5 segundos (`restTimeLeft <= 5`), dispara bips sonoros via `expo-audio` (com `playsInSilentMode: true`) acompanhados de vibração curta (`120ms`), finalizando com vibração dupla ao zerar.
- **Preenchimento Inteligente de Cargas:**
  - Ao confirmar a carga de uma série (`onEndEditing`), o valor é propagado automaticamente para todas as séries posteriores ainda não concluídas do mesmo exercício.
  - Caso o usuário conclua a série diretamente no botão de check sem fechar o teclado antes, séries seguintes ainda zeradas (`0`) também recebem a carga automaticamente.
  - Suporte nativo a vírgula decimal (`27,5` convertido para `27.5` antes da persistência) e seleção integral do campo ao focar (`selectTextOnFocus`).
- **Edição Dinâmica em Tempo Real:** Permite reordenar exercícios para cima/baixo, alterar metas (séries, repetições, descanso) ou remover exercícios da rotina sem interromper o treino em andamento.

### 4.3. Aba de Progresso & 1RM (`mobile/app/(tabs)/progress.tsx`)
- **Seletor Modal de Exercícios:** Exibe o grupo muscular e sinaliza quais exercícios já possuem histórico (`Com dados`).
- **Indicadores (KPIs):** Exibe o Recorde Pessoal histórico (`PR`), o maior `1RM Estimado` atingido e o percentual de evolução (`%`) entre a primeira e a última sessão registrada.
- **Gráfico Interativo (`react-native-svg`):**
  - Alternância instantânea entre **Carga Máxima (kg)** e **1RM Estimado (kg)**.
  - Pontos clicáveis que exibem a data da sessão, carga e repetições realizadas na barra superior do gráfico.
- **Lista Cronológica de Sessões:** Detalha cada treino concluído em ordem decrescente com volume total levantado (`kg × reps`).

---

## 5. Histórico Cronológico de Atualizações

### Atualização 04 — Propagação Automática de Carga e Refinamento de Input
- **Branch:** `feat/progress-charts`
- **Tipo:** `fix` (Melhoria de usabilidade na sessão de treino)
- **Arquivo alterado:** `mobile/app/workout/[id].tsx`
- **O que foi feito:**
  - Implementada a função `propagateSetWeight` disparada pelo evento `onEndEditing` do campo de carga (`kg`), replicando o peso digitado para as séries posteriores ainda não concluídas sem sobrescrever séries anteriores ou já finalizadas.
  - Adicionado fallback no `toggleSetCompleted` para preencher séries subsequentes zeradas caso a série seja concluída com o teclado ainda aberto.
  - Adicionada normalização de separador decimal (`,` → `.`) no salvamento da sessão e `selectTextOnFocus` nos inputs numéricos.

### Atualização 03 — Aba de Progresso, Gráficos SVG e Cálculo de 1RM
- **Branch:** `feat/progress-charts`
- **Tipo:** `feat`
- **Arquivos criados/alterados:** `mobile/app/(tabs)/progress.tsx`, `mobile/app/(tabs)/_layout.tsx`, `mobile/src/services/localDbService.ts`
- **O que foi feito:**
  - Criadas as consultas `getExercisesForProgress` e `getExerciseProgressHistory` no `localDbService.ts` com cálculo de volume por sessão e 1RM estimado pela Fórmula de Epley.
  - Desenvolvida a tela `progress.tsx` com seletor modal de exercícios, 3 cards de KPI (PR, 1RM Estimado e % de Evolução), gráfico de linha/área com gradiente verde neon em `react-native-svg` e histórico detalhado de sessões.
  - Registrada a quarta aba (`Progresso`) no `_layout.tsx` com suporte dinâmico às áreas seguras (`useSafeAreaInsets`).

### Atualização 02 — Migração do Ambiente para Expo SDK 58
- **Branch:** `feat/progress-charts`
- **Tipo:** `chore` / `fix`
- **Arquivos alterados:** `mobile/package.json`, `mobile/package-lock.json`, `mobile/app/(tabs)/_layout.tsx`
- **O que foi feito:**
  - Atualizadas todas as dependências nativas e do ecossistema Expo do SDK 57 para o **Expo SDK 58** (`react-native 0.88.1`, `react 19.3.0`, `expo-router ~58.0.34`, `expo-sqlite ~58.0.18`, `expo-audio ~58.0.12`).
  - Instalada a dependência `expo-asset` exigida pelo `expo-audio` e eliminadas duplicidades de módulos nativos (`20/20` verificações aprovadas no `expo-doctor`).
  - Ajustada a tipagem de cor dos ícones da barra inferior (`color as string`) para compatibilidade com o tipo `ColorValue` do SDK 58.

### Atualização 01 — Base Funcional e Arquitetura Local-First
- **Branch:** `configuração` → mergeada via PR na `develop`
- **Tipo:** `feat` (Versão inicial funcional)
- **Arquivos criados:** Estrutura completa em `mobile/`, `localDbService.ts`, `(tabs)/index.tsx`, `(tabs)/exercises.tsx`, `(tabs)/routines.tsx`, `add-to-routine/[id].tsx`, `workout/[id].tsx`, `.gitignore` e `README.md`.
- **O que foi feito:**
  - Estruturado o banco de dados local em SQLite com suporte completo a CRUD de exercícios por grupo muscular e fichas de treino.
  - Implementada a tela de adição de exercícios em lote (`add-to-routine/[id].tsx`) com bloqueio visual e lógico contra exercícios duplicados na mesma rotina.
  - Construída a sessão de treino ativa com cronômetro geral, timer de descanso com barra flutuante (`+10s` / `Pular`), bips sonoros regressivos nos últimos 5 segundos, badge automática de Recorde Pessoal (`PR`) e reordenação/edição de exercícios em tempo real.
  - Implementada exportação, importação e restauração completa do banco local em formato `.json`.
  - Configurados os arquivos `.gitignore` (raiz e `mobile/`) e a documentação inicial (`README.md`).

---

## 6. Fluxo de Trabalho Git e Roadmap

### Convenções Adotadas
- **Branches Principais:** `main` (versões estáveis públicas) e `develop` (integração contínua das funcionalidades).
- **Branches de Trabalho:** Criadas a partir da `develop` usando prefixos padronizados (`feat/`, `fix/`, `chore/`, `docs/`), sem caracteres especiais ou acentuação.
- **Commits:** Padrão **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`).

### Próximas Entregas Planejadas

#### 1. Catálogo Ultra Completo de Exercícios (`feat/exercise-catalog`)
- [ ] **Base Nativa Extensa (180–220+ exercícios):** Criação do arquivo `mobile/src/data/defaultExercises.ts` cobrindo variações completas para Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posteriores, Glúteos, Panturrilhas, Abdômen/Core e Antebraço.
- [ ] **Metadados Detalhados:** Inclusão de equipamento utilizado (Barra, Halteres, Máquina, Polia/Cabo, Peso Corporal, Smith, Kettlebell), músculo alvo principal e resumo técnico de execução.
- [ ] **Seed Idempotente no SQLite:** População automática na inicialização sem duplicar registros nem sobrescrever exercícios personalizados criados pelo usuário.
- [ ] **Busca Instantânea e Filtros:** Barra de pesquisa por nome e filtros rápidos por grupo muscular/equipamento nas telas de **Exercícios** e **Adicionar à Rotina**.

#### 2. GIFs de Execução Offline-First (`feat/exercise-gifs`)
- [ ] **Reprodução Otimizada (`expo-image`):** Suporte nativo a animações GIF/WebP com política de cache em disco (`cachePolicy="disk"`) para funcionamento sem internet após o primeiro carregamento, mantendo o tamanho do APK enxuto.
- [ ] **Modal de Visualização Rápida:** Exibição da animação em loop e dicas de postura ao tocar no exercício tanto no catálogo quanto durante a sessão de treino ativa (`workout/[id].tsx`), com fallback textual automático caso esteja offline sem cache prévio.

#### 3. Aba de Configurações Completa (`feat/settings-screen`)
- [ ] **Persistência de Preferências (`app_settings`):** Tabela dedicada no SQLite para salvar configurações do usuário.
- [ ] **Treino & Timers:** Configuração de tempo de descanso padrão (`45s`, `60s`, `90s`, `120s`), chave para ativar/desativar a propagação automática de carga entre séries e alternância de unidade de medida (`kg` / `lb`).
- [ ] **Áudio & Feedback Sensorial:** Controles independentes para ativar/desativar os bips regressivos dos últimos 5 segundos e a vibração ao encerrar o descanso.
- [ ] **Gestão de Dados & Catálogo:** Centralização da exportação/importação de backup `.json`, botão para atualizar o catálogo padrão de exercícios e opção de resetar apenas o histórico de sessões (com confirmação dupla).

#### 4. Assistentes de Treino & Sobrecarga Progressiva (`feat/workout-helpers`)
- [ ] **Referência do Treino Anterior (*Ghost Data*):** Exibição discreta da carga e repetições realizadas na última sessão diretamente na linha de cada série (`Anterior: 27,5 kg × 10`).
- [ ] **Calculadora de Anilhas:** Modal integrado ao campo de carga para calcular rapidamente a distribuição exata de anilhas por lado da barra (com seleção do peso da barra: `20 kg`, `12 kg` ou `0 kg`).

#### 5. Tipos de Série & Métricas Corporais (`feat/set-types-and-bodyweight`)
- [ ] **Classificação de Séries (`N`, `W`, `D`, `F`):** Alternância rápida no indicador da série entre **Normal**, **Aquecimento (Warm-up)**, **Drop-set** e **Até a Falha**, desconsiderando séries de aquecimento no cálculo de PR/1RM.
- [ ] **Frequência Semanal & Peso Corporal:** Visualização de dias treinados na semana (*streak*), revisão de treinos passados e registro periódico de peso corporal.

#### 6. Distribuição & Documentação Visual (`release/v1.0.0`)
- [ ] **Build Android Instalável (`.apk`):** Geração do pacote via EAS Build e publicação na aba *Releases* do GitHub para instalação direta sem Expo Go.
- [ ] **Capturas de Tela:** Inclusão de screenshots das telas principais em `docs/screenshots/` e atualização visual do `README.md`.