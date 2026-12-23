export type AppLanguage = 'pt-BR' | 'en';

export const normalizeLanguage = (lang?: string | null): AppLanguage => {
  if (typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en')) {
    return 'en';
  }
  return 'pt-BR';
};

export interface TranslationDictionary {
  tabs: {
    home: string;
    exercises: string;
    routines: string;
    progress: string;
  };
  home: {
    welcome: string;
    helloPrefix: string;
    historyA11y: string;
    progressionA11y: string;
    settingsA11y: string;
    workoutInProgress: string;
    startedMinsAgo: (mins: number) => string;
    startedHoursMinsAgo: (hrs: number, mins: number) => string;
    resumeWorkout: string;
    discardDraftA11y: string;
    discardDraftTitle: string;
    discardDraftMsg: string;
    cancel: string;
    discard: string;
    weeklyGoal: string;
    workoutsUnit: string;
    weekDays: string[];
    bodyWeight: string;
    logFirstWeight: string;
    bodyWeightCardA11y: string;
    lastSession: string;
    seeHistory: string;
    workoutCompleted: string;
    tapForDetails: string;
    repeat: string;
    duration: string;
    totalVolume: string;
    sets: string;
    noCompletedWorkouts: string;
    quickStart: string;
    newWorkout: string;
    createFirstRoutine: string;
    linkedExercises: (count: number) => string;
    startRoutineA11y: (name: string) => string;
  };
  settings: {
    backHome: string;
    title: string;
    searchPlaceholder: string;
    clearSearchA11y: string;
    noResults: (query: string) => string;
    goalSummary: (goal: number) => string;
    workout: string;
    restStatus: (formattedTime: string, isAuto: boolean) => string;
    timerAlerts: string;
    soundAndVibration: string;
    soundOnly: string;
    vibrationOnly: string;
    silent: string;
    weightUnit: string;
    oneRmFormula: string;
    language: string;
    languageDisplayName: string;
    appearanceAndHome: string;
    darkGreen: string;
    dataAndBackup: string;
    aboutAndUpdates: string;
    alertsSilencedTitle: string;
    alertsSilencedMsg: string;
    unitModalTitle: string;
    formulaModalTitle: string;
    languageModalTitle: string;
    unitKgSub: string;
    unitLbSub: string;
  };
  modals: {
    athleteProfile: string;
    displayName: string;
    namePlaceholder: string;
    weeklyWorkoutGoal: (goal: number) => string;
    saveProfile: string;
    workoutPreferences: string;
    defaultRestBetweenSets: string;
    autoStartRest: string;
    autoStartRestSub: string;
    done: string;
    timerAlertsTitle: string;
    beepSound: string;
    beepSoundSub: string;
    hapticVibration: string;
    hapticVibrationSub: string;
    testAlertNow: string;
    appearanceTitle: string;
    visualTheme: string;
    accentColor: string;
    accentColorVal: string;
    exerciseAnimations: string;
    exerciseAnimationsVal: string;
    close: string;
    aboutTitle: string;
    version: string;
    architecture: string;
    architectureVal: string;
    embeddedCatalog: string;
    exercisesCount: (count: number) => string;
    savedRoutines: string;
    routinesCount: (count: number) => string;
    closeModalA11y: string;
  };
  workout: {
    restLabel: string;
    closeRest: string;
    addRestA11y: string;
    closeRestA11y: string;
    exitWorkoutA11y: string;
    plateCalcA11y: string;
    finishWorkout: string;
    finishWorkoutA11y: string;
    tapSetHint: string;
    normal: string;
    warmup: string;
    dropset: string;
    failure: string;
    newPr: string;
    plates: string;
    setCol: string;
    previousCol: string;
    repsCol: string;
    okCol: string;
    inspectExerciseA11y: (name: string) => string;
    moveUpA11y: (name: string) => string;
    moveDownA11y: (name: string) => string;
    editTargetsA11y: (name: string) => string;
    removeExerciseA11y: (name: string) => string;
    setTypeA11y: (setNum: number, typeLabel: string) => string;
    applyPrevA11y: (weight: number, unit: string, reps: number) => string;
    weightInputA11y: (setNum: number, unit: string) => string;
    repsInputA11y: (setNum: number) => string;
    completeSetA11y: (setNum: number, completed: boolean) => string;
    emptySessionTitle: string;
    emptySessionMsg: string;
    workoutDoneTitle: string;
    workoutDoneMsg: string;
    saveErrorTitle: string;
    saveErrorMsg: string;
    inProgressTitle: string;
    inProgressMsg: (activeName: string, newName: string) => string;
    resumePrevious: string;
    startThisWorkout: string;
    exitTitle: string;
    exitMsg: string;
    continueTraining: string;
    saveAndExit: string;
    discardWorkout: string;
    removeExerciseTitle: string;
    removeExerciseMsg: (name: string) => string;
    remove: string;
    cancel: string;
    updateTargetsError: string;
  };
  notifications: {
    restDoneTitle: string;
    restDoneBody: string;
  };
  common: {
    cancel: string;
    delete: string;
    save: string;
    close: string;
    errorTitle: string;
    attentionTitle: string;
    successTitle: string;
    all: string;
    ok: string;
  };
  notFound: {
    headerTitle: string;
    title: string;
    backHome: string;
  };
  categories: Record<string, string>;
  equipments: Record<string, string>;
  dbError: {
    storageUnavailableMsg: string;
    shareDbDialogTitle: string;
    shareDiagDialogTitle: string;
    diagSavedTitle: string;
    diagSavedMsg: (uri: string) => string;
    exportErrorMsg: string;
    title: string;
    subtitle: string;
    technicalDetail: string;
    retry: string;
    exportBtn: string;
  };
  routines: {
    headerTitle: string;
    deleteTitle: string;
    deleteMsg: (name: string) => string;
    emptyExercises: string;
    exercisesBtn: string;
    startBtn: string;
    emptyList: string;
  };
  createRoutine: {
    headerTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    descLabel: string;
    descPlaceholder: string;
    submitBtn: string;
    nameRequiredMsg: string;
    createdMsg: string;
    saveErrorTitle: string;
  };
  createExercise: {
    headerTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    categoryLabel: string;
    submitBtn: string;
    nameRequiredMsg: string;
    createdMsg: string;
    saveErrorTitle: string;
  };
  dataBackup: {
    backSettings: string;
    pageTitle: string;
    backupSection: string;
    exportRowTitle: string;
    importSection: string;
    importRowTitle: string;
    importOtherTitle: string;
    importOtherSub: string;
    resetRowTitle: string;
    storageErrorTitle: string;
    storageErrorMsg: string;
    exportDialogTitle: string;
    backupCreatedTitle: string;
    backupCreatedMsg: (uri: string) => string;
    exportErrorMsg: string;
    restoreConfirmTitle: string;
    restoreConfirmMsg: string;
    restoreConfirmBtn: string;
    restoreCancelledTitle: string;
    safetyBackupErrorMsg: string;
    restoreSuccessTitle: string;
    restoreSuccessMsg: (uri: string) => string;
    importErrorTitle: string;
    invalidFormatMsg: string;
    readErrorMsg: string;
    resetConfirmTitle: string;
    resetConfirmMsg: string;
    resetConfirmBtn: string;
    resetSuccessTitle: string;
    resetSuccessMsg: string;
    resetErrorMsg: string;
    comingSoonTitle: string;
    comingSoonMsg: string;
  };
  history: {
    headerTitle: string;
    completedWorkoutFallback: string;
    setPrefix: string;
    noLogs: string;
    emptyList: string;
  };
  bodyWeight: {
    headerTitle: string;
    formTitle: string;
    addBtn: string;
    notesPlaceholder: string;
    kpiCurrent: string;
    kpiDelta: string;
    kpiMinMax: string;
    chartTitle: (unit: string) => string;
    historySectionTitle: string;
    emptyText: string;
    invalidValueTitle: string;
    invalidValueMsg: (unit: string) => string;
    saveErrorMsg: string;
    deleteTitle: string;
    deleteMsg: string;
    removeBtn: string;
  };
  exercises: {
    headerTitle: string;
    catalogCount: (count: number) => string;
    exerciseCount: (count: number) => string;
    searchInGroup: (group: string) => string;
    searchAll: string;
    targetLabel: (muscle: string) => string;
    emptyFiltered: string;
    clearEquipmentFilter: string;
    editModalTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    muscleGroupLabel: string;
    equipmentLabel: string;
    nameBlankMsg: string;
    updateErrorMsg: string;
    deleteTitle: string;
    deleteMsg: (name: string) => string;
    deleteErrorFallback: string;
  };
  addToRoutine: {
    headerTitle: string;
    availableCount: (count: number) => string;
    newBtn: string;
    searchPlaceholder: string;
    alreadyInRoutine: string;
    setsLabel: string;
    repsLabel: string;
    restLabel: string;
    confirmAdd: (count: number) => string;
    addErrorMsg: string;
  };
  workoutHistory: {
    setTypeLabels: {
      normal: string;
      warmup: string;
      dropset: string;
      failure: string;
    };
    minOneSetMsg: string;
    saveSuccessTitle: string;
    saveSuccessMsg: string;
    saveErrorMsg: string;
    deleteTitle: string;
    deleteMsg: string;
    deleteErrorMsg: string;
    sessionNotFound: string;
    backBtn: string;
    headerTitleFallback: string;
    kpiDuration: string;
    kpiVolume: string;
    kpiWorkingSets: string;
    legendTitle: string;
    colType: string;
    colReps: string;
  };
  progress: {
    headerTitle: string;
    exercisesWithHistory: (count: number) => string;
    emptyTitle: string;
    emptySubtitle: string;
    exerciseFallback: string;
    selectedExerciseEyebrow: string;
    sessionsRecorded: (count: number) => string;
    tabMaxWeight: string;
    tabEstimated1Rm: string;
    tabVolume: string;
    chartTitleMaxWeight: string;
    chartTitle1Rm: (formulaLabel: string) => string;
    chartTitleVolume: string;
    kpiMaxPr: string;
    kpiMaxVol: string;
    historySectionTitle: string;
    growthSinceStart: (pct: number) => string;
    historyEntryMeta: (est1Rm: number, volume: number, unit: string) => string;
    pickerTitle: string;
    pickerSearchPlaceholder: string;
    sessionCountShort: (count: number) => string;
    chartSetsCount: (count: number) => string;
    chartEmptyTitle: string;
    chartEmptySubtitle: string;
    chartSinglePointHint: string;
  };
  progression: {
    headerTitle: string;
    headerSubtitle: string;
    periodLabels: Record<'1M' | '3M' | '1A' | 'Geral', string>;
    allExercisesLabel: string;
    allExercisesSubtitle: string;
    kpiMaxWeightAll: string;
    kpiMaxWeight: string;
    kpiEstimated1Rm: string;
    kpiTotalVolume: string;
    kpiSetsWorkouts: string;
    historyTitleAll: string;
    historyTitleExercise: string;
    emptyText: string;
    freeWorkoutFallback: string;
    filterModalTitle: string;
    searchPlaceholder: string;
    viewLabel: string;
    sortCategories: string;
    noCategoriesFound: string;
  };
  editRoutineExercise: {
    title: string;
    setsLabel: string;
    repsLabel: string;
    restLabel: string;
    cancel: string;
    save: string;
  };
  exerciseDetail: {
    tabOverview: string;
    tabInstructions: string;
    musclesSection: string;
    primaryBadge: string;
    summarySection: string;
    defaultSummary: string;
    defaultInstructions: string;
  };
  plateCalculator: {
    title: string;
    subtitle: string;
    targetLabel: (unit: string) => string;
    barWeightLabel: string;
    barPresetLabel: (label: string) => string;
    perSideTitle: string;
    perSideBadge: (weight: number, unit: string) => string;
    belowBarMessage: (barWeight: number, unit: string) => string;
    barOnlyMessage: string;
    remainderWarning: (achieved: number, remainder: number, unit: string) => string;
    availablePlatesLabel: string;
    applyWeightBtn: (weight: number, unit: string) => string;
    close: string;
  };
  oneRmEquations: {
    epley: string;
    brzycki: string;
    lander: string;
  };
  exerciseErrors: {
    linkedToRoutine: string;
    deleteDbError: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDictionary> = {
  'pt-BR': {
    tabs: {
      home: 'Início',
      exercises: 'Exercícios',
      routines: 'Treinos',
      progress: 'Progresso',
    },
    home: {
      welcome: 'BEM-VINDO AO',
      helloPrefix: 'OLÁ',
      historyA11y: 'Abrir histórico de treinos',
      progressionA11y: 'Abrir estatísticas e progressão',
      settingsA11y: 'Abrir configurações',
      workoutInProgress: 'TREINO EM ANDAMENTO',
      startedMinsAgo: (mins) => `Iniciado há ${mins} min`,
      startedHoursMinsAgo: (hrs, mins) => `Iniciado há ${hrs}h ${mins}m`,
      resumeWorkout: 'Retomar Treino',
      discardDraftA11y: 'Descartar treino em andamento',
      discardDraftTitle: 'Descartar Treino em Andamento',
      discardDraftMsg: 'Deseja descartar as séries não finalizadas deste treino?',
      cancel: 'Cancelar',
      discard: 'Descartar',
      weeklyGoal: 'META SEMANAL',
      workoutsUnit: 'treinos',
      weekDays: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
      bodyWeight: 'PESO CORPORAL',
      logFirstWeight: 'Registrar primeira pesagem',
      bodyWeightCardA11y: 'Abrir acompanhamento de peso corporal',
      lastSession: 'Última Sessão',
      seeHistory: 'Ver Histórico',
      workoutCompleted: 'Treino Concluído',
      tapForDetails: 'Toque para detalhar',
      repeat: 'Repetir',
      duration: 'DURAÇÃO',
      totalVolume: 'VOLUME TOTAL',
      sets: 'SÉRIES',
      noCompletedWorkouts: 'Nenhum treino concluído ainda.',
      quickStart: 'Início Rápido',
      newWorkout: '+ Novo Treino',
      createFirstRoutine: 'Cadastrar Minha Primeira Rotina',
      linkedExercises: (count) => `${count} exercícios vinculados`,
      startRoutineA11y: (name) => `Iniciar treino ${name}`,
    },
    settings: {
      backHome: 'Início',
      title: 'Configurações',
      searchPlaceholder: 'Buscar...',
      clearSearchA11y: 'Limpar busca',
      noResults: (query) => `Nenhuma configuração encontrada para "${query}"`,
      goalSummary: (goal) => `Meta: ${goal}× por semana • Offline-first`,
      workout: 'Treino',
      restStatus: (formattedTime, isAuto) =>
        `${formattedTime} de descanso • ${isAuto ? 'Auto' : 'Manual'}`,
      timerAlerts: 'Alertas do temporizador',
      soundAndVibration: 'Som e Vibração',
      soundOnly: 'Som',
      vibrationOnly: 'Vibração',
      silent: 'Silencioso',
      weightUnit: 'Unidade de carga',
      oneRmFormula: 'Fórmula de 1RM',
      language: 'Idioma',
      languageDisplayName: 'Português',
      appearanceAndHome: 'Aparência e Início',
      darkGreen: 'Escuro • Verde',
      dataAndBackup: 'Dados e backup',
      aboutAndUpdates: 'Sobre e atualizações',
      alertsSilencedTitle: 'Alertas Silenciados',
      alertsSilencedMsg:
        'Ative o bip sonoro ou a vibração acima para testar o aviso do temporizador.',
      unitModalTitle: 'Unidade de Carga',
      formulaModalTitle: 'Fórmula de 1RM',
      languageModalTitle: 'Idioma do Aplicativo',
      unitKgSub: 'Quilogramas',
      unitLbSub: 'Libras',
    },
    modals: {
      athleteProfile: 'Perfil do Atleta',
      displayName: 'NOME DE EXIBIÇÃO',
      namePlaceholder: 'Seu nome ou apelido',
      weeklyWorkoutGoal: (goal) => `META SEMANAL DE TREINOS (${goal}× / SEMANA)`,
      saveProfile: 'Salvar Perfil',
      workoutPreferences: 'Preferências de Treino',
      defaultRestBetweenSets: 'DESCANSO PADRÃO ENTRE SÉRIES',
      autoStartRest: 'Iniciar Descanso Automaticamente',
      autoStartRestSub: 'Dispara o temporizador assim que você conclui uma série',
      done: 'Concluir',
      timerAlertsTitle: 'Alertas do Temporizador',
      beepSound: 'Bip Sonoro',
      beepSoundSub: 'Aviso sonoro nos últimos 5 segundos e ao finalizar o descanso',
      hapticVibration: 'Vibração Háptica',
      hapticVibrationSub: 'Pulso de vibração no aparelho ao zerar o cronômetro',
      testAlertNow: 'Testar Alerta Agora',
      appearanceTitle: 'Aparência e Início',
      visualTheme: 'Tema Visual',
      accentColor: 'Cor de Destaque',
      accentColorVal: 'Verde Neon (#00FF00)',
      exerciseAnimations: 'Animações de Exercício',
      exerciseAnimationsVal: 'WebP Offline Embutido',
      close: 'Fechar',
      aboutTitle: 'Sobre o GymTracker PRO',
      version: 'Versão',
      architecture: 'Arquitetura',
      architectureVal: '100% Offline (SQLite Local)',
      embeddedCatalog: 'Catálogo Embutido',
      exercisesCount: (count) => `${count} exercícios`,
      savedRoutines: 'Rotinas Salvas',
      routinesCount: (count) => `${count} ${count === 1 ? 'rotina' : 'rotinas'}`,
      closeModalA11y: 'Fechar janela',
    },
    workout: {
      restLabel: 'DESCANSO',
      closeRest: 'Fechar',
      addRestA11y: 'Adicionar 15 segundos ao descanso',
      closeRestA11y: 'Encerrar temporizador de descanso',
      exitWorkoutA11y: 'Sair da sessão de treino',
      plateCalcA11y: 'Abrir calculadora de anilhas',
      finishWorkout: 'Concluir',
      finishWorkoutA11y: 'Concluir e salvar sessão de treino',
      tapSetHint: 'Toque no nº da série:',
      normal: 'Normal',
      warmup: 'Aquec.',
      dropset: 'Drop',
      failure: 'Falha',
      newPr: 'NOVO PR',
      plates: 'Anilhas',
      setCol: 'SÉRIE',
      previousCol: 'ANTERIOR',
      repsCol: 'REPS',
      okCol: 'OK',
      inspectExerciseA11y: (name) => `Ver detalhes e execução de ${name}`,
      moveUpA11y: (name) => `Mover ${name} para cima`,
      moveDownA11y: (name) => `Mover ${name} para baixo`,
      editTargetsA11y: (name) => `Editar metas de ${name}`,
      removeExerciseA11y: (name) => `Remover ${name} do treino`,
      setTypeA11y: (setNum, typeLabel) =>
        `Série ${setNum}, tipo ${typeLabel}. Toque para alternar tipo`,
      applyPrevA11y: (weight, unit, reps) =>
        `Aplicar série anterior: ${weight} ${unit} por ${reps} repetições`,
      weightInputA11y: (setNum, unit) => `Carga da série ${setNum} em ${unit}`,
      repsInputA11y: (setNum) => `Repetições da série ${setNum}`,
      completeSetA11y: (setNum, completed) =>
        completed ? `Série ${setNum} concluída` : `Marcar série ${setNum} como concluída`,
      emptySessionTitle: 'Sessão Vazia',
      emptySessionMsg: 'Marque pelo menos uma série como concluída antes de finalizar.',
      workoutDoneTitle: 'Treino Concluído! 🎉',
      workoutDoneMsg: 'Sua sessão foi registrada no histórico.',
      saveErrorTitle: 'Erro',
      saveErrorMsg: 'Não foi possível registrar o treino.',
      inProgressTitle: 'Treino em Andamento',
      inProgressMsg: (activeName, newName) =>
        `Você possui um treino não finalizado de "${activeName}". Deseja retomá-lo ou descartá-lo para iniciar "${newName}"?`,
      resumePrevious: 'Retomar Anterior',
      startThisWorkout: 'Iniciar Este Treino',
      exitTitle: 'Sair do Treino',
      exitMsg: 'Deseja manter o progresso salvo para retomar depois ou descartar este treino?',
      continueTraining: 'Continuar Treinando',
      saveAndExit: 'Salvar e Sair',
      discardWorkout: 'Descartar Treino',
      removeExerciseTitle: 'Remover Exercício',
      removeExerciseMsg: (name) => `Deseja remover "${name}" deste treino?`,
      remove: 'Remover',
      cancel: 'Cancelar',
      updateTargetsError: 'Não foi possível salvar as alterações.',
    },
    notifications: {
      restDoneTitle: 'Descanso concluído! 💪',
      restDoneBody: 'Hora de voltar para a próxima série.',
    },
    common: {
      cancel: 'Cancelar',
      delete: 'Excluir',
      save: 'Salvar',
      close: 'Fechar',
      errorTitle: 'Erro',
      attentionTitle: 'Atenção',
      successTitle: 'Sucesso',
      all: 'Todos',
      ok: 'OK',
    },
    notFound: {
      headerTitle: 'Página não encontrada',
      title: 'Esta tela não existe.',
      backHome: 'Voltar para o início',
    },
    categories: {
      Peito: 'Peito',
      Costas: 'Costas',
      Ombros: 'Ombros',
      Bíceps: 'Bíceps',
      Tríceps: 'Tríceps',
      Quadríceps: 'Quadríceps',
      Glúteos: 'Glúteos',
      Posteriores: 'Posteriores',
      Abdômen: 'Abdômen',
      Adutores: 'Adutores',
      Abdutores: 'Abdutores',
      Panturrilhas: 'Panturrilhas',
      Trapézio: 'Trapézio',
      Antebraços: 'Antebraços',
      Oblíquos: 'Oblíquos',
      Lombar: 'Lombar',
      Cardio: 'Cardio',
      Pernas: 'Pernas',
      Outro: 'Outro',
      Geral: 'Geral',
    },
    equipments: {
      Barra: 'Barra',
      Halteres: 'Halteres',
      Máquina: 'Máquina',
      Polia: 'Polia',
      'Peso Corporal': 'Peso Corporal',
      Smith: 'Smith',
      Kettlebell: 'Kettlebell',
      Cardio: 'Cardio',
      Livre: 'Livre',
    },
    dbError: {
      storageUnavailableMsg: 'Armazenamento inacessível para exportar o diagnóstico.',
      shareDbDialogTitle: 'Exportar Banco SQLite Bruto (GymTracker)',
      shareDiagDialogTitle: 'Exportar Diagnóstico do GymTracker',
      diagSavedTitle: 'Diagnóstico Salvo',
      diagSavedMsg: (uri) => `Arquivo salvo em: ${uri}`,
      exportErrorMsg: 'Não foi possível exportar o arquivo de diagnóstico.',
      title: 'Não foi possível abrir seus dados',
      subtitle:
        'Ocorreu uma falha ao inicializar ou migrar o banco de dados local. Seus dados originais foram preservados pela transação.',
      technicalDetail: 'DETALHE TÉCNICO',
      retry: 'Tentar novamente',
      exportBtn: 'Exportar banco / diagnóstico',
    },
    routines: {
      headerTitle: 'Minhas Rotinas de Treino',
      deleteTitle: 'Excluir Treino',
      deleteMsg: (name) => `Deseja apagar a rotina "${name}"?`,
      emptyExercises: 'Nenhum exercício vinculado.',
      exercisesBtn: 'Exercícios',
      startBtn: 'Iniciar',
      emptyList: 'Nenhuma rotina cadastrada ainda.',
    },
    createRoutine: {
      headerTitle: 'Novo Treino',
      nameLabel: 'NOME DO TREINO',
      namePlaceholder: 'Ex: Treino A - Peito e Tríceps',
      descLabel: 'DESCRIÇÃO (OPCIONAL)',
      descPlaceholder: 'Ex: Foco em hipertrofia com descanso de 60s',
      submitBtn: 'Criar Treino',
      nameRequiredMsg: 'Por favor, informe o nome do treino.',
      createdMsg: 'Treino criado com sucesso!',
      saveErrorTitle: 'Erro ao Salvar',
    },
    createExercise: {
      headerTitle: 'Novo Exercício',
      nameLabel: 'NOME DO EXERCÍCIO',
      namePlaceholder: 'Ex: Leg Press 45°',
      categoryLabel: 'CATEGORIA',
      submitBtn: 'Criar Exercício',
      nameRequiredMsg: 'Por favor, informe o nome do exercício.',
      createdMsg: 'Exercício cadastrado com sucesso!',
      saveErrorTitle: 'Erro ao Salvar',
    },
    dataBackup: {
      backSettings: 'Configurações',
      pageTitle: 'Dados e backup',
      backupSection: 'Fazer backup',
      exportRowTitle: 'Exportar backup (JSON)',
      importSection: 'Trazer dados',
      importRowTitle: 'Importar backup (JSON)',
      importOtherTitle: 'Importar de outro aplicativo',
      importOtherSub: 'FitNotes, Strong, Hevy ou Apple Saúde',
      resetRowTitle: 'Redefinir tudo',
      storageErrorTitle: 'Erro de Armazenamento',
      storageErrorMsg: 'Não foi possível acessar a pasta de arquivos do dispositivo.',
      exportDialogTitle: 'Exportar Backup do GymTracker',
      backupCreatedTitle: 'Backup Criado',
      backupCreatedMsg: (uri) => `Arquivo salvo em: ${uri}`,
      exportErrorMsg: 'Não foi possível gerar o arquivo de backup.',
      restoreConfirmTitle: 'Restaurar Backup',
      restoreConfirmMsg:
        'A importação irá substituir os exercícios, rotinas e histórico atuais. Um backup automático de segurança do estado atual será salvo antes da restauração. Deseja continuar?',
      restoreConfirmBtn: 'Restaurar',
      restoreCancelledTitle: 'Restauração Cancelada',
      safetyBackupErrorMsg:
        'Não foi possível criar o arquivo de backup de segurança antes de restaurar. Seus dados atuais não foram alterados.',
      restoreSuccessTitle: 'Backup Restaurado',
      restoreSuccessMsg: (uri) =>
        `Seus dados foram restaurados com sucesso.\n\nBackup de segurança salvo em:\n${uri}`,
      importErrorTitle: 'Erro na Importação',
      invalidFormatMsg: 'O arquivo selecionado não contém um formato de backup válido.',
      readErrorMsg: 'Falha ao ler o arquivo JSON de backup selecionado.',
      resetConfirmTitle: 'Redefinir Tudo',
      resetConfirmMsg:
        'Tem certeza que deseja apagar TODOS os exercícios, treinos e históricos do aplicativo? Esta ação não pode ser desfeita.',
      resetConfirmBtn: 'Apagar Todos os Dados',
      resetSuccessTitle: 'Banco Limpo',
      resetSuccessMsg: 'Todos os dados foram excluídos.',
      resetErrorMsg: 'Falha ao resetar os dados.',
      comingSoonTitle: 'Em Breve',
      comingSoonMsg:
        'A importação direta de outros apps estará disponível nas próximas versões.',
    },
    history: {
      headerTitle: 'Histórico de Treinos',
      completedWorkoutFallback: 'Treino Concluído',
      setPrefix: 'Série',
      noLogs: 'Nenhum registro de carga salvo nesta sessão.',
      emptyList: 'Nenhum treino concluído ainda.',
    },
    bodyWeight: {
      headerTitle: 'Peso Corporal',
      formTitle: 'REGISTRAR PESAGEM',
      addBtn: 'Registrar',
      notesPlaceholder: 'Observação opcional (ex.: Em jejum, Pós-treino)',
      kpiCurrent: 'ATUAL',
      kpiDelta: 'VARIAÇÃO',
      kpiMinMax: 'MÍN / MÁX',
      chartTitle: (unit) => `Histórico Corporal (${unit})`,
      historySectionTitle: 'HISTÓRICO DE PESAGENS',
      emptyText:
        'Nenhuma pesagem registrada ainda. Adicione seu peso acima para acompanhar a evolução.',
      invalidValueTitle: 'Valor Inválido',
      invalidValueMsg: (unit) => `Informe um peso válido em ${unit}.`,
      saveErrorMsg: 'Não foi possível salvar a pesagem.',
      deleteTitle: 'Excluir Registro',
      deleteMsg: 'Deseja remover esta pesagem do histórico?',
      removeBtn: 'Remover',
    },
    exercises: {
      headerTitle: 'Exercícios',
      catalogCount: (count) => `${count} no catálogo`,
      exerciseCount: (count) => (count === 1 ? '1 exercício' : `${count} exercícios`),
      searchInGroup: (group) => `Buscar em ${group}...`,
      searchAll: 'Buscar em todos os exercícios...',
      targetLabel: (muscle) => `Alvo: ${muscle}`,
      emptyFiltered: 'Nenhum exercício encontrado com os filtros atuais.',
      clearEquipmentFilter: 'Limpar filtro de equipamento',
      editModalTitle: 'Editar Exercício',
      nameLabel: 'NOME DO EXERCÍCIO',
      namePlaceholder: 'Ex: Supino Reto',
      muscleGroupLabel: 'GRUPO MUSCULAR',
      equipmentLabel: 'EQUIPAMENTO',
      nameBlankMsg: 'O nome do exercício não pode ficar em branco.',
      updateErrorMsg: 'Não foi possível atualizar o exercício.',
      deleteTitle: 'Excluir Exercício',
      deleteMsg: (name) => `Tem certeza que deseja apagar "${name}"?`,
      deleteErrorFallback: 'Erro ao excluir.',
    },
    addToRoutine: {
      headerTitle: 'Adicionar à Rotina',
      availableCount: (count) =>
        count === 1 ? '1 exercício disponível' : `${count} exercícios disponíveis`,
      newBtn: 'Novo',
      searchPlaceholder: 'Buscar exercício por nome ou músculo...',
      alreadyInRoutine: 'Já na rotina',
      setsLabel: 'SÉRIES',
      repsLabel: 'REPS',
      restLabel: 'DESCANSO (S)',
      confirmAdd: (count) =>
        count === 1 ? 'Adicionar 1 Exercício' : `Adicionar ${count} Exercícios`,
      addErrorMsg: 'Não foi possível adicionar os exercícios selecionados.',
    },
    workoutHistory: {
      setTypeLabels: {
        normal: 'Normal',
        warmup: 'Aquec.',
        dropset: 'Drop',
        failure: 'Falha',
      },
      minOneSetMsg:
        'A sessão precisa ter pelo menos uma série. Para apagar o treino completo, use o botão de lixeira no topo.',
      saveSuccessTitle: 'Alterações Salvas',
      saveSuccessMsg: 'Os registros deste treino foram atualizados.',
      saveErrorMsg: 'Não foi possível salvar as alterações.',
      deleteTitle: 'Excluir Treino',
      deleteMsg:
        'Deseja apagar permanentemente esta sessão do histórico? Esta ação não pode ser desfeita.',
      deleteErrorMsg: 'Não foi possível excluir a sessão.',
      sessionNotFound: 'Sessão não encontrada.',
      backBtn: 'Voltar',
      headerTitleFallback: 'Detalhes do Treino',
      kpiDuration: 'DURAÇÃO',
      kpiVolume: 'VOLUME',
      kpiWorkingSets: 'SÉRIES VÁLIDAS',
      legendTitle: 'Toque na tag da série para alterar:',
      colType: 'TIPO',
      colReps: 'REPS',
    },
    progress: {
      headerTitle: 'Progresso',
      exercisesWithHistory: (count) =>
        count === 1 ? '1 exercício com histórico' : `${count} exercícios com histórico`,
      emptyTitle: 'Nenhum dado de treino ainda',
      emptySubtitle:
        'Inicie e conclua uma sessão de treino na aba Treinos para desbloquear os gráficos de carga, 1RM estimado e volume.',
      exerciseFallback: 'Exercício',
      selectedExerciseEyebrow: 'EXERCÍCIO SELECIONADO',
      sessionsRecorded: (count) =>
        count === 1 ? '1 sessão registrada' : `${count} sessões registradas`,
      tabMaxWeight: 'Carga Máx.',
      tabEstimated1Rm: '1RM Est.',
      tabVolume: 'Volume',
      chartTitleMaxWeight: 'Carga Máxima',
      chartTitle1Rm: (formulaLabel) => `1RM Estimado (${formulaLabel})`,
      chartTitleVolume: 'Volume Total da Sessão',
      kpiMaxPr: 'PR MÁXIMO',
      kpiMaxVol: 'VOL. MÁX',
      historySectionTitle: 'HISTÓRICO DE SESSÕES',
      growthSinceStart: (pct) => `${pct > 0 ? '+' : ''}${pct}% desde o início`,
      historyEntryMeta: (est1Rm, volume, unit) =>
        `1RM est.: ${est1Rm} ${unit} • Volume: ${volume} ${unit}`,
      pickerTitle: 'Selecionar Exercício',
      pickerSearchPlaceholder: 'Buscar exercício com histórico...',
      sessionCountShort: (count) => (count === 1 ? '1 sessão' : `${count} sessões`),
      chartSetsCount: (count) => (count === 1 ? '1 série' : `${count} séries`),
      chartEmptyTitle: 'Sem registros para este exercício',
      chartEmptySubtitle:
        'Conclua pelo menos uma sessão com este exercício para acompanhar sua evolução.',
      chartSinglePointHint:
        'Registre mais uma sessão deste exercício para traçar a linha de evolução.',
    },
    progression: {
      headerTitle: 'Estatísticas & Evolução',
      headerSubtitle: 'Análises do GymTracker',
      periodLabels: {
        '1M': '1M',
        '3M': '3M',
        '1A': '1A',
        Geral: 'Geral',
      },
      allExercisesLabel: 'Todos (Visão Geral)',
      allExercisesSubtitle: 'Métricas consolidadas de todos os treinos',
      kpiMaxWeightAll: 'MAIOR CARGA GERAL',
      kpiMaxWeight: 'CARGA MÁXIMA',
      kpiEstimated1Rm: '1RM ESTIMADO',
      kpiTotalVolume: 'VOLUME TOTAL',
      kpiSetsWorkouts: 'SÉRIES / TREINOS',
      historyTitleAll: 'Histórico Geral Unificado',
      historyTitleExercise: 'Histórico do Exercício',
      emptyText: 'Nenhum treino registrado para o período e exercício selecionados.',
      freeWorkoutFallback: 'Treino Livre',
      filterModalTitle: 'Filtrar Exercício',
      searchPlaceholder: 'Pesquisar exercício ou categoria...',
      viewLabel: 'VISUALIZAÇÃO:',
      sortCategories: 'Categorias',
      noCategoriesFound: 'Nenhuma categoria encontrada.',
    },
    editRoutineExercise: {
      title: 'Editar Exercício',
      setsLabel: 'SÉRIES',
      repsLabel: 'REPETIÇÕES',
      restLabel: 'DESCANSO (SEGUNDOS)',
      cancel: 'Cancelar',
      save: 'Salvar',
    },
    exerciseDetail: {
      tabOverview: 'VISÃO GERAL',
      tabInstructions: 'INSTRUÇÕES',
      musclesSection: 'MÚSCULOS',
      primaryBadge: 'PRIMÁRIO',
      summarySection: 'RESUMO',
      defaultSummary:
        'Execute o movimento com amplitude completa e controle na fase excêntrica.',
      defaultInstructions:
        '1. Posicione-se com postura estável e escápulas encaixadas.\n2. Execute a fase concêntrica com controle.\n3. Retorne devagar mantendo tensão no músculo alvo.',
    },
    plateCalculator: {
      title: 'Calculadora de Anilhas',
      subtitle: 'Montagem simétrica por lado da barra',
      targetLabel: (unit) => `CARGA TOTAL ALVO (${unit})`,
      barWeightLabel: 'PESO DA BARRA',
      barPresetLabel: (label) => label,
      perSideTitle: 'MONTAGEM EM CADA LADO',
      perSideBadge: (weight, unit) => `${weight} ${unit} / lado`,
      belowBarMessage: (barWeight, unit) => `Carga menor que a barra (${barWeight} ${unit})`,
      barOnlyMessage: 'Apenas a barra (sem anilhas)',
      remainderWarning: (achieved, remainder, unit) =>
        `Carga atingida: ${achieved} ${unit} (diferença de ${remainder} ${unit} com as anilhas selecionadas)`,
      availablePlatesLabel: 'ANILHAS DISPONÍVEIS (TOQUE PARA ATIVAR/DESATIVAR)',
      applyWeightBtn: (weight, unit) => `Aplicar ${weight} ${unit} na Série`,
      close: 'Fechar',
    },
    oneRmEquations: {
      epley: 'carga × (1 + reps ÷ 30)',
      brzycki: 'carga × 36 ÷ (37 − repetições)',
      lander: '(100 × carga) ÷ (101,3 − 2,67123 × repetições)',
    },
    exerciseErrors: {
      linkedToRoutine:
        'Este exercício está vinculado a uma rotina de treino ativa. Remova-o da rotina antes de excluir.',
      deleteDbError: 'Erro de banco de dados ao excluir exercício.',
    },
  },
  en: {
    tabs: {
      home: 'Home',
      exercises: 'Exercises',
      routines: 'Workouts',
      progress: 'Progress',
    },
    home: {
      welcome: 'WELCOME TO',
      helloPrefix: 'HELLO',
      historyA11y: 'Open workout history',
      progressionA11y: 'Open statistics and progression',
      settingsA11y: 'Open settings',
      workoutInProgress: 'WORKOUT IN PROGRESS',
      startedMinsAgo: (mins) => `Started ${mins}m ago`,
      startedHoursMinsAgo: (hrs, mins) => `Started ${hrs}h ${mins}m ago`,
      resumeWorkout: 'Resume Workout',
      discardDraftA11y: 'Discard workout in progress',
      discardDraftTitle: 'Discard Workout in Progress',
      discardDraftMsg: 'Do you want to discard the unfinished sets of this workout?',
      cancel: 'Cancel',
      discard: 'Discard',
      weeklyGoal: 'WEEKLY GOAL',
      workoutsUnit: 'workouts',
      weekDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      bodyWeight: 'BODY WEIGHT',
      logFirstWeight: 'Log first weigh-in',
      bodyWeightCardA11y: 'Open body weight tracking',
      lastSession: 'Last Session',
      seeHistory: 'See History',
      workoutCompleted: 'Completed Workout',
      tapForDetails: 'Tap for details',
      repeat: 'Repeat',
      duration: 'DURATION',
      totalVolume: 'TOTAL VOLUME',
      sets: 'SETS',
      noCompletedWorkouts: 'No workouts completed yet.',
      quickStart: 'Quick Start',
      newWorkout: '+ New Workout',
      createFirstRoutine: 'Create My First Routine',
      linkedExercises: (count) => `${count} exercises linked`,
      startRoutineA11y: (name) => `Start workout ${name}`,
    },
    settings: {
      backHome: 'Home',
      title: 'Settings',
      searchPlaceholder: 'Search...',
      clearSearchA11y: 'Clear search',
      noResults: (query) => `No settings found for "${query}"`,
      goalSummary: (goal) => `Goal: ${goal}× per week • Offline-first`,
      workout: 'Workout',
      restStatus: (formattedTime, isAuto) =>
        `${formattedTime} rest • ${isAuto ? 'Auto' : 'Manual'}`,
      timerAlerts: 'Timer alerts',
      soundAndVibration: 'Sound & Vibration',
      soundOnly: 'Sound',
      vibrationOnly: 'Vibration',
      silent: 'Silent',
      weightUnit: 'Weight unit',
      oneRmFormula: '1RM formula',
      language: 'Language',
      languageDisplayName: 'English',
      appearanceAndHome: 'Appearance & Home',
      darkGreen: 'Dark • Green',
      dataAndBackup: 'Data & backup',
      aboutAndUpdates: 'About & updates',
      alertsSilencedTitle: 'Alerts Muted',
      alertsSilencedMsg: 'Enable beep sound or vibration above to test the timer alert.',
      unitModalTitle: 'Weight Unit',
      formulaModalTitle: '1RM Formula',
      languageModalTitle: 'App Language',
      unitKgSub: 'Kilograms',
      unitLbSub: 'Pounds',
    },
    modals: {
      athleteProfile: 'Athlete Profile',
      displayName: 'DISPLAY NAME',
      namePlaceholder: 'Your name or nickname',
      weeklyWorkoutGoal: (goal) => `WEEKLY WORKOUT GOAL (${goal}× / WEEK)`,
      saveProfile: 'Save Profile',
      workoutPreferences: 'Workout Preferences',
      defaultRestBetweenSets: 'DEFAULT REST BETWEEN SETS',
      autoStartRest: 'Auto-Start Rest Timer',
      autoStartRestSub: 'Automatically starts the timer as soon as you complete a set',
      done: 'Done',
      timerAlertsTitle: 'Timer Alerts',
      beepSound: 'Beep Sound',
      beepSoundSub: 'Audio alert during the last 5 seconds and when rest ends',
      hapticVibration: 'Haptic Vibration',
      hapticVibrationSub: 'Device vibration pulse when the timer reaches zero',
      testAlertNow: 'Test Alert Now',
      appearanceTitle: 'Appearance & Home',
      visualTheme: 'Visual Theme',
      accentColor: 'Accent Color',
      accentColorVal: 'Neon Green (#00FF00)',
      exerciseAnimations: 'Exercise Animations',
      exerciseAnimationsVal: 'Embedded Offline WebP',
      close: 'Close',
      aboutTitle: 'About GymTracker PRO',
      version: 'Version',
      architecture: 'Architecture',
      architectureVal: '100% Offline (Local SQLite)',
      embeddedCatalog: 'Built-in Catalog',
      exercisesCount: (count) => `${count} exercises`,
      savedRoutines: 'Saved Routines',
      routinesCount: (count) => `${count} ${count === 1 ? 'routine' : 'routines'}`,
      closeModalA11y: 'Close modal',
    },
    workout: {
      restLabel: 'REST',
      closeRest: 'Close',
      addRestA11y: 'Add 15 seconds to rest',
      closeRestA11y: 'Dismiss rest timer',
      exitWorkoutA11y: 'Exit workout session',
      plateCalcA11y: 'Open plate calculator',
      finishWorkout: 'Finish',
      finishWorkoutA11y: 'Finish and save workout session',
      tapSetHint: 'Tap set #:',
      normal: 'Normal',
      warmup: 'Warmup',
      dropset: 'Drop',
      failure: 'Failure',
      newPr: 'NEW PR',
      plates: 'Plates',
      setCol: 'SET',
      previousCol: 'PREV',
      repsCol: 'REPS',
      okCol: 'OK',
      inspectExerciseA11y: (name) => `Inspect details and form for ${name}`,
      moveUpA11y: (name) => `Move ${name} up`,
      moveDownA11y: (name) => `Move ${name} down`,
      editTargetsA11y: (name) => `Edit targets for ${name}`,
      removeExerciseA11y: (name) => `Remove ${name} from workout`,
      setTypeA11y: (setNum, typeLabel) =>
        `Set ${setNum}, type ${typeLabel}. Tap to cycle type`,
      applyPrevA11y: (weight, unit, reps) =>
        `Apply previous set: ${weight} ${unit} for ${reps} reps`,
      weightInputA11y: (setNum, unit) => `Weight for set ${setNum} in ${unit}`,
      repsInputA11y: (setNum) => `Reps for set ${setNum}`,
      completeSetA11y: (setNum, completed) =>
        completed ? `Set ${setNum} completed` : `Mark set ${setNum} as completed`,
      emptySessionTitle: 'Empty Session',
      emptySessionMsg: 'Mark at least one set as completed before finishing.',
      workoutDoneTitle: 'Workout Completed! 🎉',
      workoutDoneMsg: 'Your session has been saved to history.',
      saveErrorTitle: 'Error',
      saveErrorMsg: 'Could not save the workout session.',
      inProgressTitle: 'Workout in Progress',
      inProgressMsg: (activeName, newName) =>
        `You have an unfinished workout for "${activeName}". Would you like to resume it or discard it to start "${newName}"?`,
      resumePrevious: 'Resume Previous',
      startThisWorkout: 'Start This Workout',
      exitTitle: 'Exit Workout',
      exitMsg:
        'Do you want to keep your progress saved to resume later or discard this workout?',
      continueTraining: 'Continue Training',
      saveAndExit: 'Save & Exit',
      discardWorkout: 'Discard Workout',
      removeExerciseTitle: 'Remove Exercise',
      removeExerciseMsg: (name) => `Do you want to remove "${name}" from this workout?`,
      remove: 'Remove',
      cancel: 'Cancel',
      updateTargetsError: 'Could not save changes.',
    },
    notifications: {
      restDoneTitle: 'Rest complete! 💪',
      restDoneBody: 'Time to get back for your next set.',
    },
    common: {
      cancel: 'Cancel',
      delete: 'Delete',
      save: 'Save',
      close: 'Close',
      errorTitle: 'Error',
      attentionTitle: 'Attention',
      successTitle: 'Success',
      all: 'All',
      ok: 'OK',
    },
    notFound: {
      headerTitle: 'Page not found',
      title: 'This screen does not exist.',
      backHome: 'Go back home',
    },
    categories: {
      Peito: 'Chest',
      Costas: 'Back',
      Ombros: 'Shoulders',
      Bíceps: 'Biceps',
      Tríceps: 'Triceps',
      Quadríceps: 'Quads',
      Glúteos: 'Glutes',
      Posteriores: 'Hamstrings',
      Abdômen: 'Abs',
      Adutores: 'Adductors',
      Abdutores: 'Abductors',
      Panturrilhas: 'Calves',
      Trapézio: 'Traps',
      Antebraços: 'Forearms',
      Oblíquos: 'Obliques',
      Lombar: 'Lower Back',
      Cardio: 'Cardio',
      Pernas: 'Legs',
      Outro: 'Other',
      Geral: 'General',
    },
    equipments: {
      Barra: 'Barbell',
      Halteres: 'Dumbbells',
      Máquina: 'Machine',
      Polia: 'Cable',
      'Peso Corporal': 'Bodyweight',
      Smith: 'Smith Machine',
      Kettlebell: 'Kettlebell',
      Cardio: 'Cardio',
      Livre: 'Free Weight',
    },
    dbError: {
      storageUnavailableMsg: 'Storage is unavailable to export diagnostics.',
      shareDbDialogTitle: 'Export Raw SQLite Database (GymTracker)',
      shareDiagDialogTitle: 'Export GymTracker Diagnostics',
      diagSavedTitle: 'Diagnostics Saved',
      diagSavedMsg: (uri) => `File saved to: ${uri}`,
      exportErrorMsg: 'Could not export the diagnostic file.',
      title: 'Could not open your data',
      subtitle:
        'An error occurred while initializing or migrating the local database. Your original data was preserved by the transaction.',
      technicalDetail: 'TECHNICAL DETAIL',
      retry: 'Try again',
      exportBtn: 'Export database / diagnostics',
    },
    routines: {
      headerTitle: 'My Workout Routines',
      deleteTitle: 'Delete Workout',
      deleteMsg: (name) => `Do you want to delete the routine "${name}"?`,
      emptyExercises: 'No exercises linked.',
      exercisesBtn: 'Exercises',
      startBtn: 'Start',
      emptyList: 'No routines created yet.',
    },
    createRoutine: {
      headerTitle: 'New Workout',
      nameLabel: 'WORKOUT NAME',
      namePlaceholder: 'e.g. Workout A - Chest & Triceps',
      descLabel: 'DESCRIPTION (OPTIONAL)',
      descPlaceholder: 'e.g. Hypertrophy focus with 60s rest',
      submitBtn: 'Create Workout',
      nameRequiredMsg: 'Please enter a workout name.',
      createdMsg: 'Workout created successfully!',
      saveErrorTitle: 'Save Error',
    },
    createExercise: {
      headerTitle: 'New Exercise',
      nameLabel: 'EXERCISE NAME',
      namePlaceholder: 'e.g. 45° Leg Press',
      categoryLabel: 'CATEGORY',
      submitBtn: 'Create Exercise',
      nameRequiredMsg: 'Please enter an exercise name.',
      createdMsg: 'Exercise created successfully!',
      saveErrorTitle: 'Save Error',
    },
    dataBackup: {
      backSettings: 'Settings',
      pageTitle: 'Data & backup',
      backupSection: 'Back up',
      exportRowTitle: 'Export backup (JSON)',
      importSection: 'Import data',
      importRowTitle: 'Import backup (JSON)',
      importOtherTitle: 'Import from another app',
      importOtherSub: 'FitNotes, Strong, Hevy, or Apple Health',
      resetRowTitle: 'Reset everything',
      storageErrorTitle: 'Storage Error',
      storageErrorMsg: 'Could not access the device storage folder.',
      exportDialogTitle: 'Export GymTracker Backup',
      backupCreatedTitle: 'Backup Created',
      backupCreatedMsg: (uri) => `File saved to: ${uri}`,
      exportErrorMsg: 'Could not generate the backup file.',
      restoreConfirmTitle: 'Restore Backup',
      restoreConfirmMsg:
        'Importing will replace your current exercises, routines, and history. An automatic safety backup of your current state will be saved before restoring. Do you want to continue?',
      restoreConfirmBtn: 'Restore',
      restoreCancelledTitle: 'Restore Cancelled',
      safetyBackupErrorMsg:
        'Could not create the safety backup file before restoring. Your current data has not been changed.',
      restoreSuccessTitle: 'Backup Restored',
      restoreSuccessMsg: (uri) =>
        `Your data has been restored successfully.\n\nSafety backup saved to:\n${uri}`,
      importErrorTitle: 'Import Error',
      invalidFormatMsg: 'The selected file does not contain a valid backup format.',
      readErrorMsg: 'Failed to read the selected backup JSON file.',
      resetConfirmTitle: 'Reset Everything',
      resetConfirmMsg:
        'Are you sure you want to delete ALL exercises, workouts, and history from the app? This action cannot be undone.',
      resetConfirmBtn: 'Delete All Data',
      resetSuccessTitle: 'Database Cleared',
      resetSuccessMsg: 'All data has been deleted.',
      resetErrorMsg: 'Failed to reset data.',
      comingSoonTitle: 'Coming Soon',
      comingSoonMsg: 'Direct import from other apps will be available in future versions.',
    },
    history: {
      headerTitle: 'Workout History',
      completedWorkoutFallback: 'Completed Workout',
      setPrefix: 'Set',
      noLogs: 'No weight logs saved in this session.',
      emptyList: 'No completed workouts yet.',
    },
    bodyWeight: {
      headerTitle: 'Body Weight',
      formTitle: 'LOG WEIGH-IN',
      addBtn: 'Log',
      notesPlaceholder: 'Optional note (e.g. Fasted, Post-workout)',
      kpiCurrent: 'CURRENT',
      kpiDelta: 'CHANGE',
      kpiMinMax: 'MIN / MAX',
      chartTitle: (unit) => `Body Weight History (${unit})`,
      historySectionTitle: 'WEIGH-IN HISTORY',
      emptyText: 'No weigh-ins logged yet. Add your weight above to track progress.',
      invalidValueTitle: 'Invalid Value',
      invalidValueMsg: (unit) => `Enter a valid weight in ${unit}.`,
      saveErrorMsg: 'Could not save the weigh-in.',
      deleteTitle: 'Delete Entry',
      deleteMsg: 'Remove this weigh-in from history?',
      removeBtn: 'Remove',
    },
    exercises: {
      headerTitle: 'Exercises',
      catalogCount: (count) => `${count} in catalog`,
      exerciseCount: (count) => (count === 1 ? '1 exercise' : `${count} exercises`),
      searchInGroup: (group) => `Search in ${group}...`,
      searchAll: 'Search all exercises...',
      targetLabel: (muscle) => `Target: ${muscle}`,
      emptyFiltered: 'No exercises found with the current filters.',
      clearEquipmentFilter: 'Clear equipment filter',
      editModalTitle: 'Edit Exercise',
      nameLabel: 'EXERCISE NAME',
      namePlaceholder: 'e.g. Barbell Bench Press',
      muscleGroupLabel: 'MUSCLE GROUP',
      equipmentLabel: 'EQUIPMENT',
      nameBlankMsg: 'Exercise name cannot be blank.',
      updateErrorMsg: 'Could not update the exercise.',
      deleteTitle: 'Delete Exercise',
      deleteMsg: (name) => `Are you sure you want to delete "${name}"?`,
      deleteErrorFallback: 'Error deleting exercise.',
    },
    addToRoutine: {
      headerTitle: 'Add to Routine',
      availableCount: (count) =>
        count === 1 ? '1 exercise available' : `${count} exercises available`,
      newBtn: 'New',
      searchPlaceholder: 'Search exercise by name or muscle...',
      alreadyInRoutine: 'Already in routine',
      setsLabel: 'SETS',
      repsLabel: 'REPS',
      restLabel: 'REST (S)',
      confirmAdd: (count) => (count === 1 ? 'Add 1 Exercise' : `Add ${count} Exercises`),
      addErrorMsg: 'Could not add the selected exercises.',
    },
    workoutHistory: {
      setTypeLabels: {
        normal: 'Normal',
        warmup: 'Warm-up',
        dropset: 'Drop',
        failure: 'Failure',
      },
      minOneSetMsg:
        'The session must have at least one set. To delete the entire workout, use the trash button at the top.',
      saveSuccessTitle: 'Changes Saved',
      saveSuccessMsg: 'The logs for this workout have been updated.',
      saveErrorMsg: 'Could not save the changes.',
      deleteTitle: 'Delete Workout',
      deleteMsg: 'Permanently delete this session from history? This action cannot be undone.',
      deleteErrorMsg: 'Could not delete the session.',
      sessionNotFound: 'Session not found.',
      backBtn: 'Back',
      headerTitleFallback: 'Workout Details',
      kpiDuration: 'DURATION',
      kpiVolume: 'VOLUME',
      kpiWorkingSets: 'WORKING SETS',
      legendTitle: 'Tap the set tag to change it:',
      colType: 'TYPE',
      colReps: 'REPS',
    },
    progress: {
      headerTitle: 'Progress',
      exercisesWithHistory: (count) =>
        count === 1 ? '1 exercise with history' : `${count} exercises with history`,
      emptyTitle: 'No workout data yet',
      emptySubtitle:
        'Start and finish a workout session on the Workouts tab to unlock weight, estimated 1RM, and volume charts.',
      exerciseFallback: 'Exercise',
      selectedExerciseEyebrow: 'SELECTED EXERCISE',
      sessionsRecorded: (count) =>
        count === 1 ? '1 session logged' : `${count} sessions logged`,
      tabMaxWeight: 'Max Weight',
      tabEstimated1Rm: 'Est. 1RM',
      tabVolume: 'Volume',
      chartTitleMaxWeight: 'Max Weight',
      chartTitle1Rm: (formulaLabel) => `Estimated 1RM (${formulaLabel})`,
      chartTitleVolume: 'Total Session Volume',
      kpiMaxPr: 'MAX PR',
      kpiMaxVol: 'MAX VOL.',
      historySectionTitle: 'SESSION HISTORY',
      growthSinceStart: (pct) => `${pct > 0 ? '+' : ''}${pct}% since start`,
      historyEntryMeta: (est1Rm, volume, unit) =>
        `Est. 1RM: ${est1Rm} ${unit} • Volume: ${volume} ${unit}`,
      pickerTitle: 'Select Exercise',
      pickerSearchPlaceholder: 'Search exercise with history...',
      sessionCountShort: (count) => (count === 1 ? '1 session' : `${count} sessions`),
      chartSetsCount: (count) => (count === 1 ? '1 set' : `${count} sets`),
      chartEmptyTitle: 'No records for this exercise',
      chartEmptySubtitle:
        'Finish at least one session with this exercise to track your progress.',
      chartSinglePointHint: 'Log one more session for this exercise to draw the trend line.',
    },
    progression: {
      headerTitle: 'Stats & Progression',
      headerSubtitle: 'GymTracker Analytics',
      periodLabels: {
        '1M': '1M',
        '3M': '3M',
        '1A': '1Y',
        Geral: 'All',
      },
      allExercisesLabel: 'All (Overview)',
      allExercisesSubtitle: 'Consolidated metrics across all workouts',
      kpiMaxWeightAll: 'OVERALL MAX WEIGHT',
      kpiMaxWeight: 'MAX WEIGHT',
      kpiEstimated1Rm: 'ESTIMATED 1RM',
      kpiTotalVolume: 'TOTAL VOLUME',
      kpiSetsWorkouts: 'SETS / WORKOUTS',
      historyTitleAll: 'Unified Workout History',
      historyTitleExercise: 'Exercise History',
      emptyText: 'No workouts logged for the selected period and exercise.',
      freeWorkoutFallback: 'Free Workout',
      filterModalTitle: 'Filter Exercise',
      searchPlaceholder: 'Search exercise or category...',
      viewLabel: 'VIEW:',
      sortCategories: 'Categories',
      noCategoriesFound: 'No categories found.',
    },
    editRoutineExercise: {
      title: 'Edit Exercise',
      setsLabel: 'SETS',
      repsLabel: 'REPS',
      restLabel: 'REST (SECONDS)',
      cancel: 'Cancel',
      save: 'Save',
    },
    exerciseDetail: {
      tabOverview: 'OVERVIEW',
      tabInstructions: 'INSTRUCTIONS',
      musclesSection: 'MUSCLES',
      primaryBadge: 'PRIMARY',
      summarySection: 'SUMMARY',
      defaultSummary:
        'Perform the movement with full range of motion and control on the eccentric phase.',
      defaultInstructions:
        '1. Set up with a stable posture and retracted scapulae.\n2. Perform the concentric phase with control.\n3. Return slowly while keeping tension on the target muscle.',
    },
    plateCalculator: {
      title: 'Plate Calculator',
      subtitle: 'Symmetric plate setup per side of the bar',
      targetLabel: (unit) => `TARGET TOTAL WEIGHT (${unit})`,
      barWeightLabel: 'BAR WEIGHT',
      barPresetLabel: (label) =>
        label
          .replace(/\(Olímpica\)/g, '(Olympic)')
          .replace(/\(Técnica\)/g, '(Technique)')
          .replace(/\(Reta\)/g, '(Straight)')
          .replace(/\(Barra W\)/g, '(EZ Bar)')
          .replace(/\(Sem barra\)/g, '(No bar)'),
      perSideTitle: 'SETUP PER SIDE',
      perSideBadge: (weight, unit) => `${weight} ${unit} / side`,
      belowBarMessage: (barWeight, unit) =>
        `Target is below bar weight (${barWeight} ${unit})`,
      barOnlyMessage: 'Bar only (no plates)',
      remainderWarning: (achieved, remainder, unit) =>
        `Achieved weight: ${achieved} ${unit} (${remainder} ${unit} short with selected plates)`,
      availablePlatesLabel: 'AVAILABLE PLATES (TAP TO TOGGLE)',
      applyWeightBtn: (weight, unit) => `Apply ${weight} ${unit} to Set`,
      close: 'Close',
    },
    oneRmEquations: {
      epley: 'weight × (1 + reps ÷ 30)',
      brzycki: 'weight × 36 ÷ (37 − reps)',
      lander: '(100 × weight) ÷ (101.3 − 2.67123 × reps)',
    },
    exerciseErrors: {
      linkedToRoutine:
        'This exercise is linked to an active workout routine. Remove it from the routine before deleting.',
      deleteDbError: 'Database error while deleting exercise.',
    },
  },
};

export const getTranslations = (lang?: string | null): TranslationDictionary => {
  return TRANSLATIONS[normalizeLanguage(lang)];
};

export const translateCategory = (category: string, lang?: string | null): string => {
  const dict = getTranslations(lang);
  return Object.prototype.hasOwnProperty.call(dict.categories, category)
    ? dict.categories[category]
    : category;
};

export const translateEquipment = (equipment: string, lang?: string | null): string => {
  const dict = getTranslations(lang);
  return Object.prototype.hasOwnProperty.call(dict.equipments, equipment)
    ? dict.equipments[equipment]
    : equipment;
};

const BACKUP_ERROR_MESSAGES_EN: Record<string, string> = {
  'O arquivo JSON não contém um objeto de backup válido.':
    'The JSON file does not contain a valid backup object.',
  'A versão do arquivo de backup é inválida ou está ausente.':
    'The backup file version is invalid or missing.',
  'Este backup foi criado por uma versão mais nova do app':
    'This backup was created by a newer version of the app.',
  'A data de exportação do backup é inválida.': 'The backup export date is invalid.',
  'O backup precisa conter uma lista válida de exercícios.':
    'The backup must contain a valid list of exercises.',
  'Existem exercícios com campos obrigatórios inválidos no arquivo.':
    'There are exercises with invalid required fields in the file.',
  'A lista de rotinas do backup está corrompida.': 'The backup routines list is corrupted.',
  'Existem rotinas inválidas no arquivo de backup.':
    'There are invalid routines in the backup file.',
  'A lista de exercícios das rotinas está corrompida.':
    'The routine exercises list is corrupted.',
  'Existem vínculos de rotina inválidos no arquivo de backup.':
    'There are invalid routine links in the backup file.',
  'O histórico de sessões do backup está corrompido.':
    'The backup session history is corrupted.',
  'Existem sessões de treino inválidas no backup.':
    'There are invalid workout sessions in the backup.',
  'Existem sessões de treino com ID ou data inválida no backup.':
    'There are workout sessions with an invalid ID or date in the backup.',
  'Os registros de séries do backup estão corrompidos.':
    'The backup set records are corrupted.',
  'Existem séries inválidas no arquivo de backup.':
    'There are invalid sets in the backup file.',
  'Os registros de peso corporal estão corrompidos.': 'The body weight records are corrupted.',
  'Existem registros de peso corporal inválidos no backup.':
    'There are invalid body weight records in the backup.',
  'Existem registros de peso corporal com data ou valor inválido no backup.':
    'There are body weight records with an invalid date or value in the backup.',
  'Falha na integridade referencial dos dados importados (PRAGMA foreign_key_check).':
    'Referential integrity check failed for the imported data (PRAGMA foreign_key_check).',
  'Falha ao gravar os dados do backup. Seus dados anteriores foram preservados.':
    'Failed to write backup data. Your previous data has been preserved.',
};

const BACKUP_ERROR_PATTERNS_EN: [RegExp, (match: RegExpMatchArray) => string][] = [
  [
    /^Existem exercícios com ID duplicado \((.+)\) no arquivo de backup\.$/,
    (m) => `There are exercises with duplicate ID (${m[1] ?? ''}) in the backup file.`,
  ],
  [
    /^Existem rotinas com ID duplicado \((.+)\) no arquivo de backup\.$/,
    (m) => `There are routines with duplicate ID (${m[1] ?? ''}) in the backup file.`,
  ],
  [
    /^Existem vínculos de rotina com ID duplicado \((.+)\) no backup\.$/,
    (m) => `There are routine links with duplicate ID (${m[1] ?? ''}) in the backup.`,
  ],
  [
    /^Vínculo de rotina \((.+)\) referencia uma rotina inexistente \((.+)\)\.$/,
    (m) => `Routine link (${m[1] ?? ''}) references a non-existent routine (${m[2] ?? ''}).`,
  ],
  [
    /^Vínculo de rotina \((.+)\) referencia um exercício inexistente \((.+)\)\.$/,
    (m) => `Routine link (${m[1] ?? ''}) references a non-existent exercise (${m[2] ?? ''}).`,
  ],
  [
    /^Existem sessões de treino com ID duplicado \((.+)\) no backup\.$/,
    (m) => `There are workout sessions with duplicate ID (${m[1] ?? ''}) in the backup.`,
  ],
  [
    /^A sessão de treino \((.+)\) referencia uma rotina inexistente \((.+)\)\.$/,
    (m) =>
      `Workout session (${m[1] ?? ''}) references a non-existent routine (${m[2] ?? ''}).`,
  ],
  [
    /^Existem séries com ID duplicado \((.+)\) no arquivo de backup\.$/,
    (m) => `There are sets with duplicate ID (${m[1] ?? ''}) in the backup file.`,
  ],
  [
    /^A série \((.+)\) pertence a uma sessão inexistente \((.+)\)\.$/,
    (m) => `Set (${m[1] ?? ''}) belongs to a non-existent session (${m[2] ?? ''}).`,
  ],
  [
    /^Número de série inválido \((.+)\) no registro (.+)\.$/,
    (m) => `Invalid set number (${m[1] ?? ''}) in record ${m[2] ?? ''}.`,
  ],
  [
    /^Repetições negativas \((.+)\) no registro (.+)\.$/,
    (m) => `Negative reps (${m[1] ?? ''}) in record ${m[2] ?? ''}.`,
  ],
  [
    /^Carga negativa \((.+)\) no registro (.+)\.$/,
    (m) => `Negative weight (${m[1] ?? ''}) in record ${m[2] ?? ''}.`,
  ],
  [
    /^Existem registros de peso corporal com ID duplicado \((.+)\) no backup\.$/,
    (m) => `There are body weight records with duplicate ID (${m[1] ?? ''}) in the backup.`,
  ],
  [
    /^Peso corporal negativo \((.+)\) no registro (.+)\.$/,
    (m) => `Negative body weight (${m[1] ?? ''}) in record ${m[2] ?? ''}.`,
  ],
];

export function translateBackupError(error: string, language: AppLanguage): string {
  if (language !== 'en') return error;
  if (Object.prototype.hasOwnProperty.call(BACKUP_ERROR_MESSAGES_EN, error)) {
    return BACKUP_ERROR_MESSAGES_EN[error];
  }
  for (const [pattern, format] of BACKUP_ERROR_PATTERNS_EN) {
    const match = error.match(pattern);
    if (match) return format(match);
  }
  return error;
}
