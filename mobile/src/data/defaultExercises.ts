export interface DefaultExerciseItem {
  name: string;
  category: string;
  equipment: string;
  target_muscle: string;
  instructions: string;
}

export const EXERCISE_CATEGORIES = [
  'Peito',
  'Costas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Quadríceps',
  'Glúteos',
  'Posteriores',
  'Abdômen',
  'Adutores',
  'Abdutores',
  'Panturrilhas',
  'Trapézio',
  'Antebraços',
  'Oblíquos',
  'Lombar',
  'Cardio',
] as const;

export const EQUIPMENT_TYPES = [
  'Barra',
  'Halteres',
  'Máquina',
  'Polia',
  'Peso Corporal',
  'Smith',
  'Kettlebell',
  'Cardio',
  'Livre',
] as const;

export const DEFAULT_EXERCISES: DefaultExerciseItem[] = [
  // ==================== PEITO (22) ====================
  {
    name: 'Supino Reto',
    category: 'Peito',
    equipment: 'Barra',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Deite no banco com os pés firmes no chão e escápulas retraídas.\n2. Desça a barra controladamente até a linha média do peito.\n3. Empurre para cima mantendo os cotovelos a ~45° do tronco.',
  },
  {
    name: 'Supino Reto com Halteres',
    category: 'Peito',
    equipment: 'Halteres',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Deite no banco plano segurando um halter em cada mão acima do peito.\n2. Desça os halteres lateralmente até alongar bem o peitoral.\n3. Suba aproximando os halteres sem bater um no outro.',
  },
  {
    name: 'Supino Reto na Máquina',
    category: 'Peito',
    equipment: 'Máquina',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Ajuste o banco para que as manoplas fiquem alinhadas ao meio do peito.\n2. Mantenha os ombros encaixados atrás e empurre até quase estender os cotovelos.\n3. Retorne devagar sem deixar as placas baterem.',
  },
  {
    name: 'Supino Reto no Smith',
    category: 'Peito',
    equipment: 'Smith',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Posicione o banco plano de modo que a barra desça sobre a linha mamilar.\n2. Destrave a barra, desça em 2–3 segundos e empurre de forma explosiva.',
  },
  {
    name: 'Supino Inclinado com Barra',
    category: 'Peito',
    equipment: 'Barra',
    target_muscle: 'Peitoral Superior',
    instructions:
      '1. Ajuste o banco entre 30° e 45°.\n2. Desça a barra em direção à parte alta do peito (próximo à clavícula).\n3. Empurre mantendo os punhos neutros e escápulas fixas.',
  },
  {
    name: 'Supino Inclinado com Halteres',
    category: 'Peito',
    equipment: 'Halteres',
    target_muscle: 'Peitoral Superior',
    instructions:
      '1. Com o banco inclinado a 30°–45°, inicie com os halteres acima dos ombros.\n2. Desça com controle até a linha do peitoral superior.\n3. Empurre mantendo o peito estufado durante toda a série.',
  },
  {
    name: 'Supino Inclinado Máquina',
    category: 'Peito',
    equipment: 'Máquina',
    target_muscle: 'Peitoral Superior',
    instructions:
      '1. Ajuste o assento para alinhar as pegadas ao peitoral superior.\n2. Empurre mantendo os ombros baixos e longe das orelhas.\n3. Controle a fase excêntrica na volta.',
  },
  {
    name: 'Supino Inclinado no Smith',
    category: 'Peito',
    equipment: 'Smith',
    target_muscle: 'Peitoral Superior',
    instructions:
      '1. Posicione o banco inclinado (30°–45°) alinhando a barra à parte alta do peito.\n2. Desça até próximo ao tórax e suba sem travar totalmente os cotovelos.',
  },
  {
    name: 'Supino Declinado com Barra',
    category: 'Peito',
    equipment: 'Barra',
    target_muscle: 'Peitoral Inferior',
    instructions:
      '1. Prenda os pés no apoio do banco declinado e retraia as escápulas.\n2. Desça a barra até a base do peitoral.\n3. Empurre para cima mantendo o controle da trajetória.',
  },
  {
    name: 'Supino Declinado com Halteres',
    category: 'Peito',
    equipment: 'Halteres',
    target_muscle: 'Peitoral Inferior',
    instructions:
      '1. Deite no banco declinado com os halteres alinhados ao peitoral inferior.\n2. Desça abrindo os cotovelos em ~45° e suba contraindo o peito.',
  },
  {
    name: 'Supino Declinado na Máquina',
    category: 'Peito',
    equipment: 'Máquina',
    target_muscle: 'Peitoral Inferior',
    instructions:
      '1. Ajuste o assento alto para que o movimento empurre levemente para baixo.\n2. Empurre com foco na porção inferior do peitoral e retorne devagar.',
  },
  {
    name: 'Crucifixo Reto com Halteres',
    category: 'Peito',
    equipment: 'Halteres',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Deite no banco plano com halteres acima do peito e cotovelos semiflexionados.\n2. Abra os braços em arco até sentir alongamento no peitoral.\n3. Feche o movimento como se estivesse abraçando um tronco.',
  },
  {
    name: 'Crucifixo Inclinado com Halteres',
    category: 'Peito',
    equipment: 'Halteres',
    target_muscle: 'Peitoral Superior',
    instructions:
      '1. No banco a 30°–45°, abra os braços mantendo uma leve flexão fixa nos cotovelos.\n2. Retorne ao topo contraindo a porção clavicular do peito.',
  },
  {
    name: 'Crucifixo na Máquina (Peck Deck)',
    category: 'Peito',
    equipment: 'Máquina',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Ajuste o banco para que os braços fiquem paralelos ao solo.\n2. Feche os braços à frente contraindo o peito por 1 segundo.\n3. Abra devagar sem deixar os ombros projetarem para frente.',
  },
  {
    name: 'Crossover Polia Alta',
    category: 'Peito',
    equipment: 'Polia',
    target_muscle: 'Peitoral Inferior',
    instructions:
      '1. Ajuste as polias no topo e dê um passo à frente para estabilizar o tronco.\n2. Puxe os cabos para baixo e para frente até cruzar ou unir as mãos na linha do quadril.',
  },
  {
    name: 'Crossover Polia Média',
    category: 'Peito',
    equipment: 'Polia',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Ajuste as polias na altura dos ombros.\n2. Feche os braços à frente do peito com cotovelos levemente flexionados e retorne com controle.',
  },
  {
    name: 'Crossover Polia Baixa',
    category: 'Peito',
    equipment: 'Polia',
    target_muscle: 'Peitoral Superior',
    instructions:
      '1. Ajuste as polias na base da torre.\n2. Eleve os braços à frente e para cima até a altura do queixo, focando no peitoral superior.',
  },
  {
    name: 'Crucifixo Unilateral na Polia',
    category: 'Peito',
    equipment: 'Polia',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Posicione-se de lado para a polia na altura do peito.\n2. Traga o cabo cruzando a linha média do tronco para máxima contração.',
  },
  {
    name: 'Paralelas para Peito (Mergulho Inclinado)',
    category: 'Peito',
    equipment: 'Peso Corporal',
    target_muscle: 'Peitoral Inferior',
    instructions:
      '1. Incline o tronco levemente à frente e afaste um pouco os cotovelos.\n2. Desça até os ombros ficarem alinhados aos cotovelos e empurre de volta.',
  },
  {
    name: 'Flexão de Braços Tradicional',
    category: 'Peito',
    equipment: 'Peso Corporal',
    target_muscle: 'Peitoral Médio',
    instructions:
      '1. Apoie as mãos um pouco além da largura dos ombros com o corpo alinhado.\n2. Desça até o peito quase tocar o chão e empurre mantendo o abdômen contraído.',
  },
  {
    name: 'Flexão Declinada (Pés Elevados)',
    category: 'Peito',
    equipment: 'Peso Corporal',
    target_muscle: 'Peitoral Superior',
    instructions:
      '1. Apoie os pés sobre um banco e as mãos no chão.\n2. Desça controladamente focando na porção superior do peito.',
  },
  {
    name: 'Pullover com Halter',
    category: 'Peito',
    equipment: 'Halteres',
    target_muscle: 'Peitoral / Serrátil',
    instructions:
      '1. Apoie as costas no banco segurando um halter com as duas mãos acima do peito.\n2. Leve o halter atrás da cabeça mantendo os cotovelos semiflexionados e retorne.',
  },

  // ==================== COSTAS (21) ====================
  {
    name: 'Puxada Alta',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Segure a barra em pegada pronada aberta e prenda as coxas no apoio.\n2. Puxe a barra até a parte superior do peito levando os cotovelos para baixo.\n3. Retorne estendendo totalmente os braços sem soltar os ombros.',
  },
  {
    name: 'Puxada Alta Pegada Supinada',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Latíssimo Inferior',
    instructions:
      '1. Segure a barra com as palmas voltadas para você na largura dos ombros.\n2. Puxe até o peito mantendo os cotovelos próximos ao tronco.',
  },
  {
    name: 'Puxada Alta com Triângulo',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Encaixe o puxador triângulo (pegada neutra) e incline levemente o tronco.\n2. Puxe em direção ao esterno apertando as escápulas.',
  },
  {
    name: 'Puxada Alta Unilateral na Polia',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Use um estribo na polia alta com uma mão.\n2. Puxe o cotovelo em direção ao quadril mantendo o tronco estável.',
  },
  {
    name: 'Puxada Articulada na Máquina',
    category: 'Costas',
    equipment: 'Máquina',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Ajuste o assento e o apoio das coxas.\n2. Puxe as alavancas para baixo unindo as escápulas no final do movimento.',
  },
  {
    name: 'Barra Fixa Pegada Pronada',
    category: 'Costas',
    equipment: 'Peso Corporal',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Segure a barra um pouco além da largura dos ombros.\n2. Suba o peito em direção à barra puxando os cotovelos para baixo e desça devagar.',
  },
  {
    name: 'Barra Fixa Pegada Supinada (Chin-up)',
    category: 'Costas',
    equipment: 'Peso Corporal',
    target_muscle: 'Latíssimo / Bíceps',
    instructions:
      '1. Segure a barra com as palmas voltadas para você na largura dos ombros.\n2. Suba até o queixo ultrapassar a barra e controle a descida.',
  },
  {
    name: 'Barra Fixa Pegada Neutra',
    category: 'Costas',
    equipment: 'Peso Corporal',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Segure as pegadas paralelas com as palmas frente a frente.\n2. Puxe o tronco para cima mantendo o peito aberto.',
  },
  {
    name: 'Graviton (Barra Fixa Assistida)',
    category: 'Costas',
    equipment: 'Máquina',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Selecione o contrapeso desejado e apoie os joelhos na plataforma.\n2. Execute a puxada completa até o queixo passar a linha das mãos.',
  },
  {
    name: 'Remada Curvada',
    category: 'Costas',
    equipment: 'Barra',
    target_muscle: 'Dorsais / Romboides',
    instructions:
      '1. Incline o tronco a ~45° mantendo a coluna neutra e joelhos semiflexionados.\n2. Puxe a barra em direção ao umbigo apertando as costas.\n3. Desça controladamente sem arredondar a lombar.',
  },
  {
    name: 'Remada Curvada Pegada Supinada',
    category: 'Costas',
    equipment: 'Barra',
    target_muscle: 'Latíssimo / Romboides',
    instructions:
      '1. Segure a barra com palmas para cima na largura dos ombros.\n2. Puxe a barra rente às coxas até a linha da cintura.',
  },
  {
    name: 'Remada Cavalinho (Barra T)',
    category: 'Costas',
    equipment: 'Barra',
    target_muscle: 'Espessura Dorsal',
    instructions:
      '1. Posicione-se sobre a barra T com o tronco inclinado e coluna reta.\n2. Puxe a carga até o peito mantendo os cotovelos próximos ao corpo.',
  },
  {
    name: 'Remada Cavalinho Apoiada no Peito',
    category: 'Costas',
    equipment: 'Máquina',
    target_muscle: 'Romboides / Dorsais',
    instructions:
      '1. Apoie o tórax no encosto da máquina para isolar a lombar.\n2. Puxe as alças para trás contraindo o meio das costas.',
  },
  {
    name: 'Remada Unilateral com Halter (Serrote)',
    category: 'Costas',
    equipment: 'Halteres',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Apoie um joelho e uma mão no banco mantendo as costas paralelas ao chão.\n2. Puxe o halter em direção ao quadril e alongue bem na descida.',
  },
  {
    name: 'Remada Baixa na Polia com Triângulo',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Latíssimo / Romboides',
    instructions:
      '1. Sente-se com os joelhos semiflexionados e coluna ereta.\n2. Puxe o triângulo até o abdômen sem balançar o tronco.',
  },
  {
    name: 'Remada Baixa Pegada Aberta Pronada',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Romboides / Posterior de Ombro',
    instructions:
      '1. Use uma barra reta na polia baixa com pegada aberta.\n2. Puxe em direção à base do peito abrindo os cotovelos.',
  },
  {
    name: 'Remada Articulada na Máquina',
    category: 'Costas',
    equipment: 'Máquina',
    target_muscle: 'Latíssimo / Romboides',
    instructions:
      '1. Encoste o peito no apoio frontal da máquina.\n2. Puxe as alavancas para trás segurando 1 segundo na contração.',
  },
  {
    name: 'Remada Pendlay',
    category: 'Costas',
    equipment: 'Barra',
    target_muscle: 'Explosão Dorsal',
    instructions:
      '1. Com o tronco quase paralelo ao solo, cada repetição parte com a barra apoiada no chão.\n2. Puxe explosivamente até o tórax e devolva ao solo com controle.',
  },
  {
    name: 'Remada Invertida na Barra',
    category: 'Costas',
    equipment: 'Peso Corporal',
    target_muscle: 'Romboides / Dorsais',
    instructions:
      '1. Posicione-se abaixo de uma barra baixa com o corpo estendido.\n2. Puxe o peito até tocar a barra mantendo o core firme.',
  },
  {
    name: 'Pulldown na Polia Alta com Corda',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Incline levemente o tronco à frente segurando a corda com braços quase estendidos.\n2. Puxe a corda em arco até as coxas abrindo as mãos no final.',
  },
  {
    name: 'Pulldown na Polia Alta com Barra Reta',
    category: 'Costas',
    equipment: 'Polia',
    target_muscle: 'Latíssimo do Dorso',
    instructions:
      '1. Segure a barra reta na largura dos ombros com cotovelos semiflexionados.\n2. Abaixe a barra até a frente das coxas mantendo o peito aberto.',
  },

  // ==================== OMBROS (20) ====================
  {
    name: 'Desenvolvimento Militar com Barra em Pé',
    category: 'Ombros',
    equipment: 'Barra',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Segure a barra na altura dos ombros com abdômen e glúteos contraídos.\n2. Empurre a barra verticalmente acima da cabeça sem hiperestender a lombar.',
  },
  {
    name: 'Desenvolvimento Sentado com Barra',
    category: 'Ombros',
    equipment: 'Barra',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Sente-se com as costas apoiadas no banco a 80°–90°.\n2. Desça a barra até a altura do queixo e empurre acima da cabeça.',
  },
  {
    name: 'Desenvolvimento com Halteres Sentado',
    category: 'Ombros',
    equipment: 'Halteres',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Sente-se segurando os halteres na altura das orelhas com cotovelos levemente à frente.\n2. Empurre para cima até quase estender os braços.',
  },
  {
    name: 'Desenvolvimento Arnold',
    category: 'Ombros',
    equipment: 'Halteres',
    target_muscle: 'Deltóide Anterior e Lateral',
    instructions:
      '1. Inicie com os halteres à frente do rosto e palmas voltadas para você.\n2. Gire os punhos para fora enquanto empurra os halteres acima da cabeça.',
  },
  {
    name: 'Desenvolvimento na Máquina',
    category: 'Ombros',
    equipment: 'Máquina',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Ajuste o banco para que as pegadas iniciem na linha dos ombros.\n2. Empurre para cima de forma controlada sem desencostar a lombar.',
  },
  {
    name: 'Desenvolvimento no Smith',
    category: 'Ombros',
    equipment: 'Smith',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Posicione o banco a 80° alinhando a barra à frente do rosto.\n2. Desça até o queixo e empurre mantendo os cotovelos alinhados.',
  },
  {
    name: 'Elevação Lateral',
    category: 'Ombros',
    equipment: 'Halteres',
    target_muscle: 'Deltóide Lateral',
    instructions:
      '1. Em pé, segure os halteres ao lado do corpo com cotovelos semiflexionados.\n2. Eleve os braços lateralmente até a altura dos ombros.\n3. Desça controladamente sem usar impulso do tronco.',
  },
  {
    name: 'Elevação Lateral Sentado com Halteres',
    category: 'Ombros',
    equipment: 'Halteres',
    target_muscle: 'Deltóide Lateral',
    instructions:
      '1. Sentado na ponta do banco para eliminar o balanço das pernas.\n2. Eleve os halteres lateralmente até a linha dos ombros.',
  },
  {
    name: 'Elevação Lateral Unilateral Inclinado',
    category: 'Ombros',
    equipment: 'Halteres',
    target_muscle: 'Deltóide Lateral',
    instructions:
      '1. Segure na estrutura do rack com uma mão e incline o corpo lateralmente.\n2. Eleve o halter com o braço livre aumentando a tensão no ponto inicial.',
  },
  {
    name: 'Elevação Lateral na Polia Baixa',
    category: 'Ombros',
    equipment: 'Polia',
    target_muscle: 'Deltóide Lateral',
    instructions:
      '1. Posicione o cabo passando por trás ou pela frente do corpo.\n2. Eleve o braço lateralmente até a altura do ombro com tensão contínua.',
  },
  {
    name: 'Elevação Lateral na Máquina',
    category: 'Ombros',
    equipment: 'Máquina',
    target_muscle: 'Deltóide Lateral',
    instructions:
      '1. Apoie os cotovelos nas almofadas laterais com ombros relaxados.\n2. Eleve até a linha horizontal e segure 1 segundo no topo.',
  },
  {
    name: 'Elevação Frontal com Halteres',
    category: 'Ombros',
    equipment: 'Halteres',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Segure os halteres à frente das coxas.\n2. Eleve um ou ambos os braços à frente até a altura dos ombros.',
  },
  {
    name: 'Elevação Frontal com Barra',
    category: 'Ombros',
    equipment: 'Barra',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Segure a barra na largura dos ombros com pegada pronada.\n2. Eleve à frente até a linha dos olhos sem balançar o quadril.',
  },
  {
    name: 'Elevação Frontal na Polia com Corda',
    category: 'Ombros',
    equipment: 'Polia',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. De costas para a polia baixa, passe a corda entre as pernas.\n2. Eleve os braços à frente até a linha dos ombros.',
  },
  {
    name: 'Elevação Frontal com Anilha',
    category: 'Ombros',
    equipment: 'Livre',
    target_muscle: 'Deltóide Anterior',
    instructions:
      '1. Segure uma anilha pelas laterais com as duas mãos.\n2. Eleve até a altura do rosto mantendo os ombros encaixados.',
  },
  {
    name: 'Crucifixo Invertido com Halteres',
    category: 'Ombros',
    equipment: 'Halteres',
    target_muscle: 'Deltóide Posterior',
    instructions:
      '1. Incline o tronco à frente mantendo a coluna neutra.\n2. Abra os braços lateralmente focando na parte de trás dos ombros.',
  },
  {
    name: 'Crucifixo Invertido na Máquina',
    category: 'Ombros',
    equipment: 'Máquina',
    target_muscle: 'Deltóide Posterior',
    instructions:
      '1. Sente-se de frente para o encosto do Peck Deck.\n2. Abra os braços para trás mantendo os cotovelos na altura dos ombros.',
  },
  {
    name: 'Crucifixo Invertido na Polia Cruzada',
    category: 'Ombros',
    equipment: 'Polia',
    target_muscle: 'Deltóide Posterior',
    instructions:
      '1. Segure os cabos opostos das polias altas sem puxador.\n2. Abra os braços em diagonal para trás contraindo o posterior de ombro.',
  },
  {
    name: 'Face Pull na Polia com Corda',
    category: 'Ombros',
    equipment: 'Polia',
    target_muscle: 'Deltóide Posterior / Manguito',
    instructions:
      '1. Ajuste a polia na altura do rosto e segure a corda.\n2. Puxe em direção à testa abrindo os cotovelos e rotacionando os punhos para trás.',
  },
  {
    name: 'Remada Alta com Barra',
    category: 'Ombros',
    equipment: 'Barra',
    target_muscle: 'Deltóide Lateral / Trapézio',
    instructions:
      '1. Segure a barra um pouco além da largura dos ombros.\n2. Puxe os cotovelos para cima até a barra chegar na altura do peito.',
  },

  // ==================== BÍCEPS (16) ====================
  {
    name: 'Rosca Direta',
    category: 'Bíceps',
    equipment: 'Barra',
    target_muscle: 'Bíceps Braquial',
    instructions:
      '1. Em pé, segure a barra reta na largura dos ombros com palmas para cima.\n2. Flexione os cotovelos mantendo-os fixos ao lado do tronco.\n3. Desça controladamente até quase estender os braços.',
  },
  {
    name: 'Rosca Direta com Barra W',
    category: 'Bíceps',
    equipment: 'Barra',
    target_muscle: 'Bíceps Braquial',
    instructions:
      '1. Segure a barra W na angulação anatômica para aliviar os punhos.\n2. Suba a carga contraindo o bíceps no topo e desça em 2–3 segundos.',
  },
  {
    name: 'Rosca Alternada com Halteres',
    category: 'Bíceps',
    equipment: 'Halteres',
    target_muscle: 'Bíceps Braquial',
    instructions:
      '1. Inicie com os halteres ao lado do corpo.\n2. Suba um braço de cada vez realizando a supinação (girando a palma para cima).',
  },
  {
    name: 'Rosca Simultânea com Halteres',
    category: 'Bíceps',
    equipment: 'Halteres',
    target_muscle: 'Bíceps Braquial',
    instructions:
      '1. Flexione ambos os braços ao mesmo tempo mantendo os cotovelos parados.\n2. Evite inclinar o tronco para trás na subida.',
  },
  {
    name: 'Rosca Martelo com Halteres',
    category: 'Bíceps',
    equipment: 'Halteres',
    target_muscle: 'Braquial / Braquiorradial',
    instructions:
      '1. Segure os halteres com pegada neutra (palmas voltadas uma para a outra).\n2. Flexione os cotovelos mantendo o punho firme.',
  },
  {
    name: 'Rosca Martelo na Polia com Corda',
    category: 'Bíceps',
    equipment: 'Polia',
    target_muscle: 'Braquial / Braquiorradial',
    instructions:
      '1. Encaixe a corda na polia baixa.\n2. Puxe mantendo as palmas frente a frente e tensão constante na descida.',
  },
  {
    name: 'Rosca Scott com Barra W',
    category: 'Bíceps',
    equipment: 'Barra',
    target_muscle: 'Cabeça Curta do Bíceps',
    instructions:
      '1. Apoie totalmente a parte posterior dos braços no banco Scott.\n2. Flexione até o topo e desça sem hiperestender os cotovelos no final.',
  },
  {
    name: 'Rosca Scott com Halter Unilateral',
    category: 'Bíceps',
    equipment: 'Halteres',
    target_muscle: 'Cabeça Curta do Bíceps',
    instructions:
      '1. Apoie um braço de cada vez no banco Scott.\n2. Execute o movimento completo com foco na contração máxima.',
  },
  {
    name: 'Rosca Scott na Máquina',
    category: 'Bíceps',
    equipment: 'Máquina',
    target_muscle: 'Cabeça Curta do Bíceps',
    instructions:
      '1. Ajuste o assento para alinhar os cotovelos ao eixo de rotação da máquina.\n2. Flexione e retorne devagar.',
  },
  {
    name: 'Rosca Inclinada no Banco 45°',
    category: 'Bíceps',
    equipment: 'Halteres',
    target_muscle: 'Cabeça Longa do Bíceps',
    instructions:
      '1. Sente-se no banco inclinado a 45° deixando os braços caírem verticalmente.\n2. Flexione os cotovelos sem levá-los para frente.',
  },
  {
    name: 'Rosca Concentrada',
    category: 'Bíceps',
    equipment: 'Halteres',
    target_muscle: 'Pico do Bíceps',
    instructions:
      '1. Sentado, apoie a parte de trás do braço na parte interna da coxa.\n2. Suba o halter em direção ao ombro isolando completamente o bíceps.',
  },
  {
    name: 'Rosca Direta na Polia Baixa',
    category: 'Bíceps',
    equipment: 'Polia',
    target_muscle: 'Bíceps Braquial',
    instructions:
      '1. Use a barra reta ou W conectada à polia baixa.\n2. Mantenha os cotovelos colados ao tronco e suba até a contração máxima.',
  },
  {
    name: 'Rosca Bayesian na Polia',
    category: 'Bíceps',
    equipment: 'Polia',
    target_muscle: 'Cabeça Longa do Bíceps',
    instructions:
      '1. Fique de costas para a polia baixa segurando o estribo com o braço estendido atrás do tronco.\n2. Flexione o cotovelo mantendo-o atrás da linha do corpo.',
  },
  {
    name: 'Rosca Cruzada na Polia Alta',
    category: 'Bíceps',
    equipment: 'Polia',
    target_muscle: 'Cabeça Curta do Bíceps',
    instructions:
      '1. Fique no centro do crossover com as polias no topo.\n2. Puxe os estribos em direção às orelhas mantendo os cotovelos elevados.',
  },
  {
    name: 'Rosca Spider no Banco Inclinado',
    category: 'Bíceps',
    equipment: 'Barra',
    target_muscle: 'Cabeça Curta do Bíceps',
    instructions:
      '1. Apoie o peito no encosto de um banco a 45° com os braços pendurados à frente.\n2. Flexione a barra sem mover os ombros.',
  },
  {
    name: 'Rosca 21 com Barra',
    category: 'Bíceps',
    equipment: 'Barra',
    target_muscle: 'Resistência de Bíceps',
    instructions:
      '1. Faça 7 reps da base até 90°, 7 reps de 90° até o topo e 7 reps completas sem descanso.',
  },

  // ==================== TRÍCEPS (17) ====================
  {
    name: 'Tríceps Corda',
    category: 'Tríceps',
    equipment: 'Polia',
    target_muscle: 'Cabeça Lateral do Tríceps',
    instructions:
      '1. Segure a corda na polia alta com os cotovelos colados ao tronco.\n2. Estenda os braços para baixo abrindo as pontas da corda no final.\n3. Retorne até 90° sem elevar os cotovelos.',
  },
  {
    name: 'Tríceps Pulley com Barra Reta',
    category: 'Tríceps',
    equipment: 'Polia',
    target_muscle: 'Tríceps Braquial',
    instructions:
      '1. Segure a barra reta com pegada pronada na largura dos ombros.\n2. Empurre até estender totalmente os cotovelos e suba devagar.',
  },
  {
    name: 'Tríceps Pulley com Barra V',
    category: 'Tríceps',
    equipment: 'Polia',
    target_muscle: 'Tríceps Braquial',
    instructions:
      '1. Encaixe a barra V na polia alta para maior conforto nos punhos.\n2. Estenda os braços mantendo o tronco levemente inclinado.',
  },
  {
    name: 'Tríceps Pulley Unilateral',
    category: 'Tríceps',
    equipment: 'Polia',
    target_muscle: 'Cabeça Lateral do Tríceps',
    instructions:
      '1. Segure o estribo ou direto a bolinha do cabo com uma mão.\n2. Estenda o cotovelo completamente mantendo o braço imóvel.',
  },
  {
    name: 'Tríceps Testa com Barra W',
    category: 'Tríceps',
    equipment: 'Barra',
    target_muscle: 'Cabeça Longa do Tríceps',
    instructions:
      '1. Deitado no banco plano, segure a barra W acima do peito.\n2. Flexione apenas os cotovelos levando a barra em direção à testa e estenda de volta.',
  },
  {
    name: 'Tríceps Testa com Halteres',
    category: 'Tríceps',
    equipment: 'Halteres',
    target_muscle: 'Cabeça Longa do Tríceps',
    instructions:
      '1. Deitado no banco plano com pegada neutra nos halteres.\n2. Desça os halteres ao lado da cabeça e estenda os cotovelos.',
  },
  {
    name: 'Tríceps Testa na Polia',
    category: 'Tríceps',
    equipment: 'Polia',
    target_muscle: 'Cabeça Longa do Tríceps',
    instructions:
      '1. De costas para a polia baixa ou média, incline o tronco à frente.\n2. Estenda os cotovelos à frente da cabeça com tensão constante.',
  },
  {
    name: 'Tríceps Francês Bilateral com Halter',
    category: 'Tríceps',
    equipment: 'Halteres',
    target_muscle: 'Cabeça Longa do Tríceps',
    instructions:
      '1. Segure um halter pelas duas mãos acima da cabeça.\n2. Desça atrás da nuca mantendo os cotovelos apontados para cima e estenda.',
  },
  {
    name: 'Tríceps Francês Unilateral com Halter',
    category: 'Tríceps',
    equipment: 'Halteres',
    target_muscle: 'Cabeça Longa do Tríceps',
    instructions:
      '1. Segure o halter acima da cabeça com uma mão.\n2. Desça atrás da cabeça com controle e estenda completamente.',
  },
  {
    name: 'Tríceps Francês na Polia com Corda',
    category: 'Tríceps',
    equipment: 'Polia',
    target_muscle: 'Cabeça Longa do Tríceps',
    instructions:
      '1. De costas para a polia baixa, segure a corda atrás da cabeça.\n2. Estenda os braços para cima e para frente.',
  },
  {
    name: 'Tríceps Coice com Halter',
    category: 'Tríceps',
    equipment: 'Halteres',
    target_muscle: 'Cabeça Lateral do Tríceps',
    instructions:
      '1. Incline o tronco com o cotovelo elevado e alinhado às costas.\n2. Estenda o antebraço para trás até alinhar com o tronco.',
  },
  {
    name: 'Tríceps Coice na Polia',
    category: 'Tríceps',
    equipment: 'Polia',
    target_muscle: 'Cabeça Lateral do Tríceps',
    instructions:
      '1. Sem puxador na polia baixa, incline o tronco e mantenha o cotovelo alto.\n2. Estenda o braço para trás contraindo o tríceps.',
  },
  {
    name: 'Mergulho nas Paralelas (Foco Tríceps)',
    category: 'Tríceps',
    equipment: 'Peso Corporal',
    target_muscle: 'Tríceps Geral',
    instructions:
      '1. Mantenha o tronco mais vertical e os cotovelos fechados junto ao corpo.\n2. Desça até 90° nos cotovelos e empurre para cima.',
  },
  {
    name: 'Mergulho no Banco',
    category: 'Tríceps',
    equipment: 'Peso Corporal',
    target_muscle: 'Tríceps Braquial',
    instructions:
      '1. Apoie as mãos na borda do banco atrás do corpo.\n2. Desça o quadril próximo ao banco até formar 90° nos cotovelos e suba.',
  },
  {
    name: 'Tríceps Máquina (Pressão)',
    category: 'Tríceps',
    equipment: 'Máquina',
    target_muscle: 'Tríceps Geral',
    instructions:
      '1. Sente-se mantendo as costas apoiadas e cotovelos junto ao tronco.\n2. Empurre as alavancas para baixo até a extensão completa.',
  },
  {
    name: 'Supino Fechado com Barra',
    category: 'Tríceps',
    equipment: 'Barra',
    target_muscle: 'Tríceps / Peitoral Interno',
    instructions:
      '1. Segure a barra na largura dos ombros com cotovelos próximos ao tronco.\n2. Desça até a base do peito e empurre focando na extensão dos cotovelos.',
  },
  {
    name: 'Flexão Diamante',
    category: 'Tríceps',
    equipment: 'Peso Corporal',
    target_muscle: 'Tríceps Braquial',
    instructions:
      '1. Una os polegares e indicadores formando um losango no chão.\n2. Desça o peito em direção às mãos e empurre.',
  },

  // ==================== QUADRÍCEPS (18) ====================
  {
    name: 'Agachamento Livre',
    category: 'Quadríceps',
    equipment: 'Barra',
    target_muscle: 'Quadríceps Geral',
    instructions:
      '1. Apoie a barra no trapézio, pés na largura dos ombros levemente abertos.\n2. Desça quebrando quadril e joelhos até passar de 90° mantendo a coluna neutra.\n3. Empurre o chão com o pé inteiro para subir.',
  },
  {
    name: 'Agachamento Frontal com Barra',
    category: 'Quadríceps',
    equipment: 'Barra',
    target_muscle: 'Quadríceps / Core',
    instructions:
      '1. Apoie a barra sobre os deltóides anteriores com cotovelos altos.\n2. Agache mantendo o tronco o mais vertical possível.',
  },
  {
    name: 'Agachamento no Smith',
    category: 'Quadríceps',
    equipment: 'Smith',
    target_muscle: 'Quadríceps',
    instructions:
      '1. Posicione os pés ligeiramente à frente da linha da barra.\n2. Desça até 90° ou mais e suba sem travar os joelhos.',
  },
  {
    name: 'Agachamento Hack Machine',
    category: 'Quadríceps',
    equipment: 'Máquina',
    target_muscle: 'Vasto Lateral / Reto Femoral',
    instructions:
      '1. Apoie totalmente as costas e ombros no encosto da máquina.\n2. Desça controladamente até a amplitude máxima sem tirar a lombar do apoio.',
  },
  {
    name: 'Agachamento Búlgaro com Halteres',
    category: 'Quadríceps',
    equipment: 'Halteres',
    target_muscle: 'Quadríceps / Glúteo',
    instructions:
      '1. Apoie o peito do pé de trás em um banco e dê um passo largo à frente.\n2. Desça o joelho de trás em direção ao chão e empurre com a perna da frente.',
  },
  {
    name: 'Agachamento Búlgaro no Smith',
    category: 'Quadríceps',
    equipment: 'Smith',
    target_muscle: 'Quadríceps / Glúteo',
    instructions:
      '1. Posicione o pé de trás sobre o banco atrás da barra do Smith.\n2. Desça verticalmente mantendo o equilíbrio e empurre pelo calcanhar.',
  },
  {
    name: 'Agachamento Goblet com Halter',
    category: 'Quadríceps',
    equipment: 'Halteres',
    target_muscle: 'Quadríceps',
    instructions:
      '1. Segure um halter verticalmente junto ao peito com as duas mãos.\n2. Agache fundo mantendo os cotovelos por dentro dos joelhos.',
  },
  {
    name: 'Agachamento Sissy',
    category: 'Quadríceps',
    equipment: 'Peso Corporal',
    target_muscle: 'Reto Femoral',
    instructions:
      '1. Segure um apoio lateral para equilíbrio e eleve os calcanhares.\n2. Projete os joelhos à frente enquanto inclina o tronco para trás.',
  },
  {
    name: 'Agachamento Sumô com Halter',
    category: 'Quadríceps',
    equipment: 'Halteres',
    target_muscle: 'Quadríceps / Adutores',
    instructions:
      '1. Afaste bem os pés com pontas voltadas para fora segurando um halter ao centro.\n2. Desça mantendo o tronco ereto e joelhos alinhados aos pés.',
  },
  {
    name: 'Leg Press 45°',
    category: 'Quadríceps',
    equipment: 'Máquina',
    target_muscle: 'Quadríceps Geral',
    instructions:
      '1. Apoie os pés na plataforma na largura dos ombros e lombar colada no banco.\n2. Destrave e desça até os joelhos formarem ~90°.\n3. Empurre sem estender completamente os joelhos.',
  },
  {
    name: 'Leg Press Horizontal',
    category: 'Quadríceps',
    equipment: 'Máquina',
    target_muscle: 'Quadríceps',
    instructions:
      '1. Ajuste o encosto para permitir boa flexão de joelhos sem levantar o quadril.\n2. Empurre a plataforma de forma controlada.',
  },
  {
    name: 'Leg Press Unilateral 45°',
    category: 'Quadríceps',
    equipment: 'Máquina',
    target_muscle: 'Quadríceps',
    instructions:
      '1. Posicione apenas um pé no centro da plataforma.\n2. Desça com controle e empurre mantendo o joelho alinhado.',
  },
  {
    name: 'Cadeira Extensora',
    category: 'Quadríceps',
    equipment: 'Máquina',
    target_muscle: 'Reto Femoral / Vastos',
    instructions:
      '1. Ajuste o encosto para que o joelho fique alinhado ao eixo da máquina.\n2. Estenda as pernas até o topo, segure 1 segundo e desça devagar.',
  },
  {
    name: 'Cadeira Extensora Unilateral',
    category: 'Quadríceps',
    equipment: 'Máquina',
    target_muscle: 'Quadríceps',
    instructions:
      '1. Execute a extensão com uma perna de cada vez para corrigir assimetrias.\n2. Controle a descida sem soltar o peso.',
  },
  {
    name: 'Afundo com Halteres (Passada Estática)',
    category: 'Quadríceps',
    equipment: 'Halteres',
    target_muscle: 'Quadríceps / Glúteo',
    instructions:
      '1. Com uma perna à frente e outra atrás, desça até ambos os joelhos formarem 90°.\n2. Suba mantendo o tronco alinhado.',
  },
  {
    name: 'Avanço Caminhando (Walking Lunge)',
    category: 'Quadríceps',
    equipment: 'Halteres',
    target_muscle: 'Quadríceps / Glúteo',
    instructions:
      '1. Dê passos longos alternados à frente flexionando o joelho até próximo ao chão.\n2. Mantenha o core firme para não oscilar o tronco.',
  },
  {
    name: 'Passada no Smith',
    category: 'Quadríceps',
    equipment: 'Smith',
    target_muscle: 'Quadríceps',
    instructions:
      '1. Posicione a barra nos ombros e um pé à frente.\n2. Desça verticalmente e empurre pelo calcanhar frontal.',
  },
  {
    name: 'Step-Up no Banco com Halteres',
    category: 'Quadríceps',
    equipment: 'Halteres',
    target_muscle: 'Quadríceps / Glúteo',
    instructions:
      '1. Apoie um pé inteiro sobre um banco firme.\n2. Suba impulsionando apenas com a perna de cima e desça devagar.',
  },

  // ==================== GLÚTEOS (10) ====================
  {
    name: 'Elevação Pélvica com Barra (Hip Thrust)',
    category: 'Glúteos',
    equipment: 'Barra',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Apoie a base das escápulas no banco e a barra acolchoada sobre o quadril.\n2. Suba o quadril até alinhar tronco e coxas, contraindo os glúteos no topo por 1 segundo.',
  },
  {
    name: 'Elevação Pélvica na Máquina',
    category: 'Glúteos',
    equipment: 'Máquina',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Prenda o cinto ou apoio pélvico e posicione os pés na largura dos ombros.\n2. Estenda o quadril até o topo mantendo o queixo levemente recolhido.',
  },
  {
    name: 'Elevação Pélvica no Smith',
    category: 'Glúteos',
    equipment: 'Smith',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Posicione o banco atrás da barra do Smith com almofada protetora.\n2. Empurre pelos calcanhares contraindo o glúteo no topo.',
  },
  {
    name: 'Elevação Pélvica Unilateral',
    category: 'Glúteos',
    equipment: 'Peso Corporal',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Apoie as escápulas no banco com apenas um pé no chão.\n2. Eleve o quadril mantendo a pelve nivelada.',
  },
  {
    name: 'Ponte de Glúteo no Solo com Barra',
    category: 'Glúteos',
    equipment: 'Barra',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Deitado totalmente no colchonete com joelhos flexionados.\n2. Eleve o quadril apertando fortemente os glúteos no topo.',
  },
  {
    name: 'Coice na Polia Baixa (Glute Kickback)',
    category: 'Glúteos',
    equipment: 'Polia',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Prenda a tornozeleira na polia baixa e incline levemente o tronco.\n2. Estenda a perna para trás sem girar o quadril nem arquear a lombar.',
  },
  {
    name: 'Coice na Máquina de Glúteo',
    category: 'Glúteos',
    equipment: 'Máquina',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Apoie os cotovelos e o joelho de base na máquina.\n2. Empurre a plataforma para trás e para cima contraindo o glúteo.',
  },
  {
    name: 'Agachamento Sumô com Barra',
    category: 'Glúteos',
    equipment: 'Barra',
    target_muscle: 'Glúteo / Adutores',
    instructions:
      '1. Pés bem afastados e apontados para fora.\n2. Desça empurrando os joelhos para fora e suba contraindo os glúteos.',
  },
  {
    name: 'Kettlebell Swing',
    category: 'Glúteos',
    equipment: 'Kettlebell',
    target_muscle: 'Glúteos / Cadeia Posterior',
    instructions:
      '1. Projete o quadril para trás passando o kettlebell entre as pernas.\n2. Estenda o quadril explosivamente impulsionando o peso até a altura do peito.',
  },
  {
    name: 'Coice com Caneleira (4 Apoios)',
    category: 'Glúteos',
    equipment: 'Livre',
    target_muscle: 'Glúteo Máximo',
    instructions:
      '1. Em quatro apoios no colchonete, mantenha o abdômen contraído.\n2. Empurre o calcanhar em direção ao teto sem arquear a lombar.',
  },

  // ==================== POSTERIORES (11) ====================
  {
    name: 'Mesa Flexora (Flexão Deitado)',
    category: 'Posteriores',
    equipment: 'Máquina',
    target_muscle: 'Isquiotibiais',
    instructions:
      '1. Deite de bruços alinhando os joelhos ao eixo da máquina.\n2. Flexione as pernas trazendo o rolo em direção aos glúteos sem levantar o quadril.',
  },
  {
    name: 'Cadeira Flexora (Flexão Sentado)',
    category: 'Posteriores',
    equipment: 'Máquina',
    target_muscle: 'Isquiotibiais',
    instructions:
      '1. Prenda bem o apoio sobre as coxas e ajuste o rolo nos tornozelos.\n2. Flexione até o máximo e retorne devagar alongando os posteriores.',
  },
  {
    name: 'Flexora Vertical Unilateral (Em Pé)',
    category: 'Posteriores',
    equipment: 'Máquina',
    target_muscle: 'Isquiotibiais',
    instructions:
      '1. Apoie o tronco e a coxa na máquina.\n2. Flexione uma perna de cada vez levando o calcanhar ao glúteo.',
  },
  {
    name: 'Stiff com Barra',
    category: 'Posteriores',
    equipment: 'Barra',
    target_muscle: 'Isquiotibiais / Glúteos',
    instructions:
      '1. Joelhos quase estendidos e coluna rigorosamente neutra.\n2. Empurre o quadril para trás descendo a barra rente às pernas até sentir alongar os posteriores.',
  },
  {
    name: 'Stiff com Halteres',
    category: 'Posteriores',
    equipment: 'Halteres',
    target_muscle: 'Isquiotibiais / Glúteos',
    instructions:
      '1. Segure os halteres à frente das coxas com escápulas retraídas.\n2. Projete o quadril para trás e suba contraindo glúteos e posteriores.',
  },
  {
    name: 'Levantamento Terra Romeno (RDL)',
    category: 'Posteriores',
    equipment: 'Barra',
    target_muscle: 'Isquiotibiais / Glúteo Máximo',
    instructions:
      '1. Flexione levemente os joelhos (ângulo fixo) e empurre o quadril para trás.\n2. Desça a barra até abaixo dos joelhos e retorne estendendo o quadril.',
  },
  {
    name: 'RDL Unilateral com Halter',
    category: 'Posteriores',
    equipment: 'Halteres',
    target_muscle: 'Isquiotibiais',
    instructions:
      '1. Equilibre-se sobre uma perna enquanto inclina o tronco e eleva a perna livre atrás.\n2. Retorne mantendo o quadril alinhado.',
  },
  {
    name: 'Bom Dia com Barra (Good Morning)',
    category: 'Posteriores',
    equipment: 'Barra',
    target_muscle: 'Isquiotibiais / Eretores',
    instructions:
      '1. Apoie a barra nas costas como no agachamento.\n2. Empurre o quadril para trás inclinando o tronco à frente com coluna reta.',
  },
  {
    name: 'Flexão Nórdica',
    category: 'Posteriores',
    equipment: 'Peso Corporal',
    target_muscle: 'Isquiotibiais Excêntrico',
    instructions:
      '1. Prenda os tornozelos em um apoio fixo.\n2. Desça o corpo à frente o mais devagar possível segurando com os posteriores.',
  },
  {
    name: 'Flexão de Pernas na Bola Suíça',
    category: 'Posteriores',
    equipment: 'Peso Corporal',
    target_muscle: 'Isquiotibiais',
    instructions:
      '1. Deitado de costas, apoie os calcanhares na bola e eleve o quadril.\n2. Puxe a bola em direção aos glúteos flexionando os joelhos.',
  },
  {
    name: 'Pull-Through na Polia Baixa',
    category: 'Posteriores',
    equipment: 'Polia',
    target_muscle: 'Isquiotibiais / Glúteos',
    instructions:
      '1. De costas para a polia baixa, segure a corda entre as pernas.\n2. Projete o quadril para trás e estenda à frente apertando os glúteos.',
  },

  // ==================== ABDÔMEN (11) ====================
  {
    name: 'Abdominal Supra no Solo (Crunch)',
    category: 'Abdômen',
    equipment: 'Peso Corporal',
    target_muscle: 'Reto Abdominal Superior',
    instructions:
      '1. Deitado com joelhos flexionados, enrole a coluna tirando os ombros do chão.\n2. Solte o ar na contração e desça sem relaxar totalmente.',
  },
  {
    name: 'Abdominal Supra na Polia Alta',
    category: 'Abdômen',
    equipment: 'Polia',
    target_muscle: 'Reto Abdominal',
    instructions:
      '1. Ajoelhado de frente ou costas para a polia alta segurando a corda junto à cabeça.\n2. Flexione o tronco levando os cotovelos em direção às coxas.',
  },
  {
    name: 'Abdominal na Máquina',
    category: 'Abdômen',
    equipment: 'Máquina',
    target_muscle: 'Reto Abdominal',
    instructions:
      '1. Ajuste o assento e segure as alças superiores.\n2. Enrole o tronco para frente contraindo o abdômen.',
  },
  {
    name: 'Abdominal Infra Elevação de Pernas',
    category: 'Abdômen',
    equipment: 'Peso Corporal',
    target_muscle: 'Reto Abdominal Inferior',
    instructions:
      '1. Deitado no solo com as mãos sob o quadril para apoiar a lombar.\n2. Eleve as pernas estendidas até 90° e desça devagar sem tirar a lombar do chão.',
  },
  {
    name: 'Elevação de Pernas Suspenso na Barra',
    category: 'Abdômen',
    equipment: 'Peso Corporal',
    target_muscle: 'Reto Abdominal Inferior',
    instructions:
      '1. Pendurado na barra fixa, eleve as pernas até a linha horizontal.\n2. Controle a descida para evitar balanço.',
  },
  {
    name: 'Elevação de Joelhos na Paralela',
    category: 'Abdômen',
    equipment: 'Peso Corporal',
    target_muscle: 'Abdômen Inferior',
    instructions:
      '1. Apoie os antebraços nas almofadas da cadeira abdominal.\n2. Eleve os joelhos em direção ao peito enrolando levemente a pelve.',
  },
  {
    name: 'Abdominal Remador',
    category: 'Abdômen',
    equipment: 'Peso Corporal',
    target_muscle: 'Abdômen Completo',
    instructions:
      '1. Inicie totalmente estendido no colchonete.\n2. Suba o tronco simultaneamente enquanto abraça os joelhos.',
  },
  {
    name: 'Pallof Press na Polia (Anti-Rotação)',
    category: 'Abdômen',
    equipment: 'Polia',
    target_muscle: 'Core / Estabilizadores',
    instructions:
      '1. De lado para a polia na altura do peito, segure o estribo junto ao esterno.\n2. Empurre os braços à frente resistindo à rotação do cabo.',
  },
  {
    name: 'Prancha Isométrica Frontal',
    category: 'Abdômen',
    equipment: 'Peso Corporal',
    target_muscle: 'Transverso / Core',
    instructions:
      '1. Apoie antebraços e ponta dos pés mantendo o corpo em linha reta.\n2. Contraia abdômen e glúteos durante todo o tempo.',
  },
  {
    name: 'Roda Abdominal (Ab Wheel Rollout)',
    category: 'Abdômen',
    equipment: 'Livre',
    target_muscle: 'Core Completo',
    instructions:
      '1. Ajoelhado, role a roda à frente mantendo o abdômen travado e glúteos contraídos.\n2. Retorne puxando com o core sem dobrar o quadril primeiro.',
  },
  {
    name: 'Vacuum Abdominal',
    category: 'Abdômen',
    equipment: 'Peso Corporal',
    target_muscle: 'Transverso do Abdômen',
    instructions:
      '1. Solte todo o ar dos pulmões e sugue o umbigo em direção às costas.\n2. Segure de 15 a 30 segundos respirando curto.',
  },

  // ==================== ADUTORES (5) ====================
  {
    name: 'Cadeira Adutora',
    category: 'Adutores',
    equipment: 'Máquina',
    target_muscle: 'Adutores da Coxa',
    instructions:
      '1. Ajuste a abertura inicial confortável nas almofadas internas.\n2. Feche as pernas contraindo a parte interna das coxas e abra devagar.',
  },
  {
    name: 'Adução de Quadril na Polia Baixa',
    category: 'Adutores',
    equipment: 'Polia',
    target_muscle: 'Adutor Magno e Longo',
    instructions:
      '1. De lado para a polia baixa com tornozeleira na perna mais próxima da torre.\n2. Puxe a perna cruzando à frente da perna de apoio.',
  },
  {
    name: 'Adução de Quadril no Solo com Caneleira',
    category: 'Adutores',
    equipment: 'Livre',
    target_muscle: 'Adutores da Coxa',
    instructions:
      '1. Deitado de lado com a perna de cima apoiada à frente.\n2. Eleve a perna estendida de baixo em direção ao teto.',
  },
  {
    name: 'Agachamento Cossaco (Lateral)',
    category: 'Adutores',
    equipment: 'Peso Corporal',
    target_muscle: 'Adutores / Mobilidade',
    instructions:
      '1. Afaste bem os pés e desça agachando sobre uma perna enquanto a outra fica estendida lateralmente.\n2. Alterne os lados com controle.',
  },
  {
    name: 'Prancha Lateral com Adução (Copenhagen)',
    category: 'Adutores',
    equipment: 'Peso Corporal',
    target_muscle: 'Adutores / Core',
    instructions:
      '1. Apoie a parte interna do pé de cima sobre um banco em posição de prancha lateral.\n2. Eleve o quadril e a perna de baixo mantendo o alinhamento.',
  },

  // ==================== ABDUTORES (6) ====================
  {
    name: 'Cadeira Abdutora',
    category: 'Abdutores',
    equipment: 'Máquina',
    target_muscle: 'Glúteo Médio e Mínimo',
    instructions:
      '1. Apoie as costas no encosto e posicione a parte externa das coxas nas almofadas.\n2. Abra as pernas com controle e segure 1 segundo na abertura máxima.',
  },
  {
    name: 'Cadeira Abdutora Inclinada à Frente',
    category: 'Abdutores',
    equipment: 'Máquina',
    target_muscle: 'Glúteo Médio / Superior',
    instructions:
      '1. Incline o tronco à frente segurando na estrutura da máquina.\n2. Execute a abdução mantendo o foco na lateral do quadril.',
  },
  {
    name: 'Abdução de Quadril na Polia Baixa',
    category: 'Abdutores',
    equipment: 'Polia',
    target_muscle: 'Glúteo Médio',
    instructions:
      '1. De lado para a polia baixa com tornozeleira, afaste a perna lateralmente.\n2. Retorne devagar sem encostar o pé no chão entre repetições.',
  },
  {
    name: 'Abdução de Quadril com Caneleira',
    category: 'Abdutores',
    equipment: 'Livre',
    target_muscle: 'Glúteo Médio',
    instructions:
      '1. Deitado de lado com o corpo alinhado, eleve a perna de cima.\n2. Controle a descida mantendo a ponta do pé apontada para frente.',
  },
  {
    name: 'Abdução de Quadril em Pé na Máquina',
    category: 'Abdutores',
    equipment: 'Máquina',
    target_muscle: 'Glúteo Médio e Tensor',
    instructions:
      '1. Apoie a lateral da coxa no rolo da máquina mantendo o tronco ereto.\n2. Empurre lateralmente até a amplitude máxima.',
  },
  {
    name: 'Caminhada Lateral com Mini Band',
    category: 'Abdutores',
    equipment: 'Livre',
    target_muscle: 'Glúteo Médio',
    instructions:
      '1. Posicione a faixa elástica acima dos joelhos ou nos tornozelos e semiflexione os joelhos.\n2. Dê passos laterais mantendo tensão constante na banda.',
  },

  // ==================== PANTURRILHAS (7) ====================
  {
    name: 'Panturrilha em Pé na Máquina',
    category: 'Panturrilhas',
    equipment: 'Máquina',
    target_muscle: 'Gastrocnêmio',
    instructions:
      '1. Apoie a ponta dos pés no degrau e os ombros nas almofadas.\n2. Desça os calcanhares alongando bem e suba até a ponta dos pés segurando 1 segundo.',
  },
  {
    name: 'Panturrilha em Pé no Smith',
    category: 'Panturrilhas',
    equipment: 'Smith',
    target_muscle: 'Gastrocnêmio',
    instructions:
      '1. Use um step abaixo da barra do Smith.\n2. Execute amplitude máxima sem dar quiques no fundo.',
  },
  {
    name: 'Panturrilha Unilateral no Degrau',
    category: 'Panturrilhas',
    equipment: 'Halteres',
    target_muscle: 'Gastrocnêmio',
    instructions:
      '1. Segure um halter de um lado e apoie a outra mão na parede/rack.\n2. Trabalhe uma perna de cada vez com pausa de 1 segundo embaixo e em cima.',
  },
  {
    name: 'Panturrilha Sentado (Gêmeos Sentado)',
    category: 'Panturrilhas',
    equipment: 'Máquina',
    target_muscle: 'Sóleo',
    instructions:
      '1. Ajuste o apoio sobre os joelhos flexionados a 90°.\n2. Eleve os calcanhares ao máximo e desça controladamente.',
  },
  {
    name: 'Panturrilha no Leg Press 45°',
    category: 'Panturrilhas',
    equipment: 'Máquina',
    target_muscle: 'Gastrocnêmio',
    instructions:
      '1. Apoie apenas a ponta dos pés na borda inferior da plataforma.\n2. Mantenha os joelhos semiflexionados e empurre com os tornozelos.',
  },
  {
    name: 'Panturrilha no Leg Press Horizontal',
    category: 'Panturrilhas',
    equipment: 'Máquina',
    target_muscle: 'Gastrocnêmio',
    instructions:
      '1. Posicione a ponta dos pés na base da placa.\n2. Realize a flexão plantar completa de forma controlada.',
  },
  {
    name: 'Dorsiflexão Tibial Anterior',
    category: 'Panturrilhas',
    equipment: 'Livre',
    target_muscle: 'Tibial Anterior',
    instructions:
      '1. Encoste as costas na parede com os calcanhares um passo à frente.\n2. Eleve a ponta dos pés em direção às canelas.',
  },

  // ==================== TRAPÉZIO (7) ====================
  {
    name: 'Encolhimento de Ombros com Barra',
    category: 'Trapézio',
    equipment: 'Barra',
    target_muscle: 'Trapézio Superior',
    instructions:
      '1. Segure a barra à frente do corpo com braços estendidos.\n2. Eleve os ombros em direção às orelhas, segure 1 segundo e desça devagar.',
  },
  {
    name: 'Encolhimento de Ombros com Halteres',
    category: 'Trapézio',
    equipment: 'Halteres',
    target_muscle: 'Trapézio Superior',
    instructions:
      '1. Segure os halteres ao lado do corpo.\n2. Eleve os ombros verticalmente sem girar a articulação.',
  },
  {
    name: 'Encolhimento no Smith',
    category: 'Trapézio',
    equipment: 'Smith',
    target_muscle: 'Trapézio Superior',
    instructions:
      '1. Destrave a barra à frente das coxas.\n2. Execute o encolhimento vertical mantendo a cabeça alinhada.',
  },
  {
    name: 'Encolhimento por Trás com Barra',
    category: 'Trapézio',
    equipment: 'Barra',
    target_muscle: 'Trapézio Superior e Médio',
    instructions:
      '1. Segure a barra atrás dos glúteos com pegada pronada.\n2. Eleve os ombros contraindo a parte alta e média do trapézio.',
  },
  {
    name: 'Encolhimento na Polia Baixa',
    category: 'Trapézio',
    equipment: 'Polia',
    target_muscle: 'Trapézio Superior',
    instructions:
      '1. Use a barra reta na polia baixa.\n2. Puxe os ombros para cima mantendo tensão contínua na descida.',
  },
  {
    name: 'Remada Alta na Polia',
    category: 'Trapézio',
    equipment: 'Polia',
    target_muscle: 'Trapézio / Deltóide Lateral',
    instructions:
      '1. Use a barra reta na polia baixa.\n2. Eleve liderando o movimento pelos cotovelos até a linha do peito.',
  },
  {
    name: 'Y-Raise no Banco Inclinado',
    category: 'Trapézio',
    equipment: 'Halteres',
    target_muscle: 'Trapézio Inferior e Médio',
    instructions:
      '1. Deitado de bruços no banco a 30°–45°, eleve os halteres formando um Y com os braços.\n2. Foque em deprimir e unir as escápulas.',
  },

  // ==================== ANTEBRAÇOS (7) ====================
  {
    name: 'Rosca Inversa com Barra Reta',
    category: 'Antebraços',
    equipment: 'Barra',
    target_muscle: 'Braquiorradial / Extensores',
    instructions:
      '1. Segure a barra com pegada pronada (palmas para baixo).\n2. Flexione os cotovelos mantendo os punhos firmes e retos.',
  },
  {
    name: 'Rosca Inversa com Barra W',
    category: 'Antebraços',
    equipment: 'Barra',
    target_muscle: 'Braquiorradial',
    instructions:
      '1. Segure a barra W com palmas voltadas para baixo.\n2. Flexione os cotovelos com controle evitando dobrar os punhos.',
  },
  {
    name: 'Rosca Inversa na Polia',
    category: 'Antebraços',
    equipment: 'Polia',
    target_muscle: 'Braquiorradial',
    instructions:
      '1. Use a barra reta na polia baixa com palmas voltadas para baixo.\n2. Suba até a contração máxima e controle a descida.',
  },
  {
    name: 'Rosca de Punho com Barra',
    category: 'Antebraços',
    equipment: 'Barra',
    target_muscle: 'Flexores do Punho',
    instructions:
      '1. Apoie os antebraços nas coxas ou banco com palmas para cima.\n2. Deixe a barra rolar até os dedos e flexione os punhos para cima.',
  },
  {
    name: 'Rosca de Punho Inversa com Barra',
    category: 'Antebraços',
    equipment: 'Barra',
    target_muscle: 'Extensores do Punho',
    instructions:
      '1. Apoie os antebraços nas coxas com palmas voltadas para baixo.\n2. Eleve o dorso das mãos estendendo os punhos.',
  },
  {
    name: 'Caminhada do Fazendeiro (Farmer Walk)',
    category: 'Antebraços',
    equipment: 'Halteres',
    target_muscle: 'Preensão / Antebraços',
    instructions:
      '1. Segure dois halteres pesados ao lado do corpo com postura ereta.\n2. Caminhe por distância ou tempo mantendo os ombros encaixados.',
  },
  {
    name: 'Rolo de Punho (Wrist Roller)',
    category: 'Antebraços',
    equipment: 'Livre',
    target_muscle: 'Flexores e Extensores',
    instructions:
      '1. Com os braços estendidos à frente, enrole a corda girando o bastão.\n2. Desenrole devagar controlando o peso.',
  },

  // ==================== OBLÍQUOS (7) ====================
  {
    name: 'Abdominal Bicicleta',
    category: 'Oblíquos',
    equipment: 'Peso Corporal',
    target_muscle: 'Oblíquos / Reto Abdominal',
    instructions:
      '1. Alterne levando o cotovelo direito em direção ao joelho esquerdo e vice-versa.\n2. Mantenha o ritmo controlado sem puxar o pescoço.',
  },
  {
    name: 'Rotação Russa (Russian Twist)',
    category: 'Oblíquos',
    equipment: 'Livre',
    target_muscle: 'Oblíquos Externos e Internos',
    instructions:
      '1. Sentado com o tronco levemente inclinado atrás, gire o tronco de um lado ao outro.\n2. Pode ser feito com anilha, halter ou peso corporal.',
  },
  {
    name: 'Flexão Lateral de Tronco na Polia',
    category: 'Oblíquos',
    equipment: 'Polia',
    target_muscle: 'Oblíquos',
    instructions:
      '1. De lado para a polia baixa, segure o estribo com uma mão.\n2. Incline o tronco para o lado oposto contraindo o oblíquo.',
  },
  {
    name: 'Flexão Lateral de Tronco com Halter',
    category: 'Oblíquos',
    equipment: 'Halteres',
    target_muscle: 'Oblíquos',
    instructions:
      '1. Segure apenas um halter de um lado do corpo com postura ereta.\n2. Desça lateralmente até a linha do joelho e retorne contraindo o lado oposto.',
  },
  {
    name: 'Prancha Lateral',
    category: 'Oblíquos',
    equipment: 'Peso Corporal',
    target_muscle: 'Oblíquos / Quadrado Lombar',
    instructions:
      '1. Apoie um antebraço no chão com os pés empilhados ou escalonados.\n2. Mantenha o quadril elevado sem deixar cair.',
  },
  {
    name: 'Woodchopper na Polia (Lenhador)',
    category: 'Oblíquos',
    equipment: 'Polia',
    target_muscle: 'Oblíquos / Core Rotacional',
    instructions:
      '1. Segure o estribo na polia alta com as duas mãos.\n2. Puxe em diagonal de cima para baixo girando o tronco e o quadril.',
  },
  {
    name: 'Abdominal Oblíquo Cruzado no Solo',
    category: 'Oblíquos',
    equipment: 'Peso Corporal',
    target_muscle: 'Oblíquos',
    instructions:
      '1. Apoie um tornozelo sobre o joelho oposto.\n2. Suba girando o ombro em direção ao joelho cruzado.',
  },

  // ==================== LOMBAR (6) ====================
  {
    name: 'Levantamento Terra Convencional',
    category: 'Lombar',
    equipment: 'Barra',
    target_muscle: 'Eretores da Espinha / Cadeia Posterior',
    instructions:
      '1. Pés na largura do quadril, barra próxima às canelas e coluna neutra.\n2. Empurre o chão com as pernas e estenda o quadril simultaneamente até ficar ereto.',
  },
  {
    name: 'Meio Terra (Rack Pull)',
    category: 'Lombar',
    equipment: 'Barra',
    target_muscle: 'Eretores / Trapézio',
    instructions:
      '1. Apoie a barra na altura dos joelhos no rack.\n2. Estenda o quadril e retraia os ombros no topo do movimento.',
  },
  {
    name: 'Hiperextensão Lombar (Banco Romano)',
    category: 'Lombar',
    equipment: 'Peso Corporal',
    target_muscle: 'Eretores da Espinha',
    instructions:
      '1. Ajuste o apoio logo abaixo do quadril.\n2. Desça o tronco mantendo a coluna alinhada e suba até a linha horizontal.',
  },
  {
    name: 'Extensão Lombar na Máquina',
    category: 'Lombar',
    equipment: 'Máquina',
    target_muscle: 'Eretores da Espinha',
    instructions:
      '1. Apoie a parte superior das costas no rolo da máquina.\n2. Empurre para trás estendendo o tronco de forma controlada.',
  },
  {
    name: 'Superman Isométrico no Solo',
    category: 'Lombar',
    equipment: 'Peso Corporal',
    target_muscle: 'Paravertebrais / Glúteos',
    instructions:
      '1. Deitado de bruços com braços estendidos à frente.\n2. Eleve simultaneamente peito e pernas do chão segurando a contração.',
  },
  {
    name: 'Perdigueiro (Bird-Dog)',
    category: 'Lombar',
    equipment: 'Peso Corporal',
    target_muscle: 'Estabilidade Lombar / Multífidos',
    instructions:
      '1. Em quatro apoios, estenda simultaneamente o braço direito e a perna esquerda.\n2. Mantenha o quadril nivelado sem girar e alterne os lados.',
  },

  // ==================== CARDIO (10) ====================
  {
    name: 'Esteira — Caminhada Inclinada',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Condicionamento Aeróbico',
    instructions:
      '1. Configure inclinação entre 8% e 15% em velocidade moderada.\n2. Caminhe sem segurar no painel para maximizar o gasto calórico.',
  },
  {
    name: 'Esteira — Corrida Contínua',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Resistência Cardiovascular',
    instructions:
      '1. Mantenha ritmo constante em zona aeróbica moderada.\n2. Aterrisse com o médio-pé mantendo passadas leves.',
  },
  {
    name: 'Esteira — Tiro HIIT',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Capacidade Anaeróbica',
    instructions:
      '1. Alterne períodos curtos de corrida intensa (20–30s) com recuperação caminhando (40–60s).',
  },
  {
    name: 'Bicicleta Ergométrica Vertical',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Cardiovascular / Membros Inferiores',
    instructions:
      '1. Ajuste o selim na altura do quadril para leve flexão no joelho.\n2. Mantenha cadência estável (70–90 RPM).',
  },
  {
    name: 'Bicicleta Spinning',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Alta Intensidade',
    instructions:
      '1. Ajuste altura e distância do guidão.\n2. Alterne subidas com carga alta e giros rápidos.',
  },
  {
    name: 'Simulador de Escadas',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Cardiovascular / Glúteos',
    instructions:
      '1. Mantenha postura ereta apoiando apenas a ponta dos dedos no corrimão.\n2. Pise com o pé inteiro no degrau.',
  },
  {
    name: 'Elíptico (Transport)',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Baixo Impacto Articular',
    instructions:
      '1. Coordene o movimento alternado de braços e pernas mantendo os calcanhares apoiados.',
  },
  {
    name: 'Remo Indoor (Ergômetro)',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Corpo Inteiro / Aeróbico',
    instructions:
      '1. Empurre primeiro com as pernas, incline levemente o tronco e puxe até o esterno.\n2. Retorne na ordem inversa: braços, tronco e pernas.',
  },
  {
    name: 'Pular Corda',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'Coordenação / Condicionamento',
    instructions: '1. Salte baixo (2–3 cm do chão) girando a corda apenas com os punhos.',
  },
  {
    name: 'Air Bike (Assault Bike)',
    category: 'Cardio',
    equipment: 'Cardio',
    target_muscle: 'HIIT Corpo Inteiro',
    instructions: '1. Empurre e puxe as alavancas dos braços em sincronia com a pedalada.',
  },
];
