# 🏋️ GymTracker PRO

Aplicativo mobile **local-first** para registro e acompanhamento de treinos de musculação, desenvolvido com **React Native**, **Expo** e **SQLite**. Projetado com interface minimalista em tema escuro para uso rápido e 100% offline dentro da academia.

---

## ✨ Funcionalidades

- **Catálogo de Exercícios:** Cadastro, edição e organização de exercícios por grupo muscular.
- **Gestão de Rotinas:** Criação de fichas de treino com adição de exercícios em lote e prevenção automática de duplicidades.
- **Sessão de Treino Ativa:**
  - **Cronômetro Geral:** Acompanhamento contínuo da duração total do treino.
  - **Timer de Descanso Inteligente:** Disparo automático ao concluir cada série, com barra flutuante (`+10s` / `Pular`), vibração e **alerta sonoro regressivo de 5 bips** nos últimos 5 segundos (funciona mesmo no modo silencioso).
  - **Recorde Pessoal (PR):** Exibição automática da maior carga histórica registrada em cada exercício durante a execução.
  - **Ajuste em Tempo Real:** Reordenação de exercícios, edição de metas (séries, repetições e descanso) e remoção sem interromper o treino.
- **Backup e Portabilidade (100% Offline):** Exportação, importação e restauração completa do banco de dados local em formato `.json`.

---

## 🛠️ Tecnologias Utilizadas

- **Framework:** React Native + Expo (SDK 57) + Expo Router
- **Linguagem:** TypeScript
- **Banco de Dados Local:** Expo SQLite (`expo-sqlite`)
- **Áudio e Sistema de Arquivos:** `expo-audio` e `expo-file-system`
- **Ícones:** `@expo/vector-icons` (Ionicons)

---

## 📁 Estrutura do Projeto

```text
├── mobile/
│   ├── app/
│   │   ├── (tabs)/               # Telas principais (Início, Exercícios, Treinos)
│   │   ├── add-to-routine/[id]   # Seleção em lote com bloqueio de duplicados
│   │   └── workout/[id]          # Sessão de treino ativa, timers, PRs e edição
│   ├── src/
│   │   └── services/
│   │       └── localDbService.ts # Camada de persistência SQLite e backup JSON
│   ├── app.json
│   └── package.json
├── .gitignore
└── README.md
```

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) (v18 ou superior)
- Aplicativo **Expo Go** instalado no dispositivo Android ou iOS (ou emulador configurado)

### Passo a Passo

1. **Clone o repositório:**
   ```bash
   git clone [https://github.com/seu-usuario/gymtracker-pro.git](https://github.com/seu-usuario/gymtracker-pro.git)
   cd gymtracker-pro/mobile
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

---

## 🗺️ Roadmap (Próximas Funcionalidades)

- [ ] **Aba de Progresso:** Gráficos de evolução de carga e cálculo estimado de **1RM (One Rep Max)** por exercício.
- [ ] **Calculadora de Anilhas:** Distribuição rápida de peso por lado da barra.
- [ ] **Build Android (.apk):** Disponibilização de pacote instalável na aba *Releases* via EAS Build.

---

## 📄 Licença

Este projeto está sob a licença **GNU General Public License v3.0**. Sinta-se à vontade para usar, testar e modificar.