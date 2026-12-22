
# 🏋️ GymTracker PRO

Aplicativo mobile **local-first** para registro e acompanhamento de treinos de musculação, desenvolvido com **React Native**, **Expo** e **SQLite**. Projetado com interface minimalista em tema escuro para uso rápido e 100% offline dentro da academia.

---

## ✨ Funcionalidades

- **Catálogo de Exercícios:** 201 exercícios pré-cadastrados com demonstrações visuais offline, filtros por grupo muscular, criação de exercícios personalizados e proteção contra sobrescrita de edições do usuário.
- **Gestão de Rotinas:** Criação e edição de fichas de treino com adição de exercícios em lote, bloqueio de duplicidades, reordenação e metas individuais de séries, repetições e descanso.
- **Sessão de Treino Ativa:**
  - **Cronômetro Geral e Persistência de Rascunho:** Acompanhamento contínuo da duração do treino com salvamento automático para retomada em caso de fechamento do app.
  - **Tipos de Série:** Classificação entre série Normal (`1`), Aquecimento (`W`), Drop Set (`D`) e Falha (`F`).
  - **Timer de Descanso:** Disparo automático ao concluir cada série, com barra flutuante (`+15s` / `Fechar`), vibração e alerta sonoro regressivo nos últimos 5 segundos (funciona mesmo no modo silencioso).
  - **Recorde Pessoal (PR) e Histórico Rápido:** Exibição da maior carga histórica registrada e preenchimento rápido a partir da última sessão.
  - **Calculadora de Anilhas:** Distribuição de carga por lado da barra em `kg` e `lb`.
- **Progresso, Histórico e Peso Corporal:**
  - Gráficos de evolução de carga por exercício e histórico detalhado de sessões.
  - Cálculo estimado de **1RM (One Rep Max)** com suporte às fórmulas de **Epley**, **Brzycki** e **Lander**.
  - Registro e acompanhamento de evolução do peso corporal.
- **Backup e Portabilidade (100% Offline):** Exportação e importação transacional completa do banco de dados e preferências em `.json`, com backup automático de segurança antes de qualquer restauração.

---

## 🛠️ Tecnologias Utilizadas

- **Framework:** React Native + Expo (SDK 58) + Expo Router
- **Linguagem:** TypeScript
- **Banco de Dados Local:** Expo SQLite (`expo-sqlite`) com migrações versionadas (`v1`–`v4`)
- **Áudio e Sistema de Arquivos:** `expo-audio`, `expo-file-system`, `expo-sharing` e `expo-document-picker`
- **Ícones:** `@expo/vector-icons` (Ionicons)
- **Qualidade e Testes:** Jest + `sql.js` (SQLite em memória via WASM), ESLint, Prettier e GitHub Actions

---

## 📁 Estrutura do Projeto

```text
├── .github/
│   └── workflows/
│       └── ci.yml                # Pipeline de CI (Prettier, TypeScript, ESLint e Jest)
├── mobile/
│   ├── app/
│   │   ├── (tabs)/               # Telas principais (Início, Exercícios, Treinos, Progresso)
│   │   ├── add-to-routine/[id]   # Seleção em lote com bloqueio de duplicados
│   │   ├── settings/             # Configurações e dados/backup JSON
│   │   ├── workout/[id]          # Sessão de treino ativa, timers, PRs e calculadora
│   │   ├── workout-history/[id]  # Detalhes de sessões concluídas
│   │   ├── body-weight.tsx       # Registro de peso corporal
│   │   ├── create-exercise.tsx   # Cadastro de exercício personalizado
│   │   ├── create-routine.tsx    # Criação de rotina de treino
│   │   ├── history.tsx           # Histórico geral de treinos
│   │   ├── progression.tsx       # Análise detalhada de progressão e 1RM
│   │   └── settings.tsx          # Preferências do aplicativo
│   ├── assets/
│   │   ├── exercises/            # 201 animações de exercícios para uso offline
│   │   └── sounds/               # Alerta sonoro local do timer de descanso
│   ├── src/
│   │   ├── __tests__/            # Testes unitários e de integração SQLite em memória
│   │   ├── components/           # Componentes reutilizáveis e modais
│   │   ├── data/                 # Catálogo padrão e mapeamento de mídias offline
│   │   ├── database/             # Schema e migrações versionadas do SQLite
│   │   ├── hooks/                # Hooks de controle de timers de treino e descanso
│   │   ├── services/             # Persistência SQLite, backup, alertas e preferências
│   │   └── utils/                # Cálculos de 1RM, anilhas e métricas de treino
│   ├── app.json
│   └── package.json
├── CREDITS.md
├── LICENSE
└── README.md
```

---

## 🚀 Como Executar Localmente

### Pré-requisitos

- [Node.js](https://nodejs.org/) (v20 ou superior)
- Aplicativo **Expo Go** instalado no dispositivo Android ou iOS (ou emulador Android configurado).

### Passo a Passo

1. **Clone o repositório:**

   ```bash
   git clone https://github.com/luc4sm0ur4/GymTracker.git
   cd GymTracker/mobile
   ```

2. **Instale as dependências:**

   ```bash
   npm install
   ```

3. **Inicie o servidor de desenvolvimento do Expo:**

   ```bash
   npx expo start
   ```

4. **Abra no celular:**
   - Escaneie o QR Code exibido no terminal usando o app **Expo Go** (Android) ou a câmera nativa (iOS).

5. **Execute os testes e verificações de qualidade (opcional):**

   ```bash
   npm run typecheck && npm run lint && npm test
   ```

---

## 🗺️ Roadmap (Próximas Etapas)

- [ ] **Timers em Segundo Plano:** Manter tela ativa durante o treino (`expo-keep-awake`) e notificações locais ao término do descanso.
- [ ] **Acessibilidade e Idiomas:** Suporte completo a leitores de tela (`accessibilityLabel`/`accessibilityRole`) e internacionalização (`pt-BR` e `en`).
- [ ] **Build Android (.apk):** Configuração final de identidade no `app.json` e disponibilização de pacote instalável na aba *Releases* via EAS Build.

---
## 📦 Build e Distribuição Android (APK)

O projeto usa distribuição direta via `.apk` gerado no **EAS Build** (`mobile/eas.json`), sem publicação na Play Store.

- **Perfis de build:** `preview` e `production` usam `"buildType": "apk"`. Caso um dia o app vá para a Play Store, troque `production` para `"app-bundle"`.
- **Auto Backup desativado (`allowBackup: false`):** o Android não envia o banco SQLite para o Google Drive. Para migrar ou preservar dados, use a exportação/importação `.json` em *Configurações → Dados e Backup*.
- **Versionamento obrigatório:** com `appVersionSource: "local"`, incremente `android.versionCode` (`1`, `2`, `3`...) e ajuste `version` em `mobile/app.json` a cada APK entregue. Sem incrementar `versionCode`, o Android recusa instalar por cima.
- **Mesma keystore sempre:** assine todas as versões com a mesma keystore oficial do EAS (com backup fora do repositório). Trocar a chave impede atualização por cima.

---

### Gerando e validando uma release

1. Dentro de `mobile/`, gere o APK:

   ```bash
   npx eas-cli build --platform android --profile production
---

## 📄 Licença e Créditos

- **Licença:** Este projeto está sob a **GNU General Public License v3.0 (GPLv3)** — consulte o arquivo [`LICENSE`](./LICENSE) para mais detalhes.
- **Créditos de Mídia:** As atribuições das 201 animações de exercícios (ExerciseDB — plano gratuito), ícones e fontes estão documentadas em [`CREDITS.md`](./CREDITS.md).
