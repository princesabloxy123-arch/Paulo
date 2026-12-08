import { LegalClause, ProjectCategory, ProjectItem, ProjectStage, ContractStatus } from '../types/sega';

export const SEGA_CONTACT = {
  director: 'Paulo Sega',
  founderRole: 'Empresário · Dono do Empreendimento · SEGA Construtora',
  company: 'SEGA Empreendimentos Imobiliários Ltda',
  phones: '(47) 99782-6000 · (47) 9931-5497',
  primaryPhone: '(47) 99782-6000',
  secondaryPhone: '(47) 9931-5497',
  region: 'Balneário Camboriú & Litoral Norte · Santa Catarina',
  foro: 'Comarca de Balneário Camboriú / SC',
  logoCardPath: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_46_1919be4e.jpg',
  coverSlidePath: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_1_e29dfbab.jpg',
  founderPhotoPath: '/assets/aistudio/FB_IMG_1796750989197_580c5054.jpg',
};

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  casa: 'Casas & Residências',
  predio: 'Prédios & Edifícios',
  galpao: 'Galpões Industriais',
  obra: 'Obras de Construção',
};

export const STAGE_LABELS: Record<ProjectStage, string> = {
  planejamento: 'Planejamento & Aprovação',
  fundacao: 'Fundação & Infraestrutura',
  montagem: 'Montagem Estrutural',
  acabamento: 'Impermeabilização & Acabamento',
  entregue: 'Obra Entregue',
};

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  rascunho: 'Rascunho Executivo',
  aguardando_cliente: 'Aguardando Aceite do Cliente',
  assinado_cliente: 'Assinado pelo Cliente',
  obra_fechada: 'Obra Fechada — Em Execução',
  encerrado: 'Contrato Encerrado',
};

export const SEGA_BASE_PROJECTS: ProjectItem[] = [
  {
    id: 'sega-casa-premoldada-bc',
    title: 'Residência Pré-Moldada Litoral SC',
    category: 'casa',
    location: 'Camboriú & Balneário Camboriú, SC',
    status: 'entregue',
    progressPercent: 100,
    areaM2: 148,
    estimatedValue: 540000,
    expectedRoiPercent: 24,
    durationDays: 45,
    summary:
      'Execução residencial de alta velocidade com painéis de concreto armado pré-moldado: 1 dia de fundação em radier protendido, 3 dias de montagem estrutural com caminhão munck, 3 dias de impermeabilização e grauteamento e entrega final com telhado termoacústico.',
    specs: 'Fundação em 1 dia · Montagem estrutural em 3 dias · Grauteamento e impermeabilização em 3 dias · Garantia estrutural 5 anos',
    videoUrl: '/assets/aistudio/VID-20261201-WA0022_2__47bc3457.mp4',
    featured: true,
    isCatalogFallback: true,
  },
  {
    id: 'sega-galpao-logistico-36',
    title: 'Complexo de Galpões Industriais — Módulo 36',
    category: 'galpao',
    location: 'Eixo BR-101 · Itajaí / Balneário Camboriú, SC',
    status: 'montagem',
    progressPercent: 78,
    areaM2: 2400,
    estimatedValue: 3850000,
    expectedRoiPercent: 29,
    durationDays: 120,
    summary:
      'Montagem de galpões industriais e logísticos em placas pré-fabricadas de alto desempenho com vão livre ampliado, escoramento técnico calibrado, piso industrial de alta sobrecarga e docas moduladas para operação empresarial.',
    specs: 'Painéis estruturais pré-moldados · Pé-direito 10m · Piso nivelado a laser 6 ton/m² · Montagem mecanizada por guindaste',
    imageUrl: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_38_f6c91619.jpg',
    featured: true,
    isCatalogFallback: true,
  },
  {
    id: 'sega-galpao-empresarial-25',
    title: 'Condomínio Empresarial & Galpões — Módulo 25',
    category: 'obra',
    location: 'Corredor Logístico SC-486 · Santa Catarina',
    status: 'acabamento',
    progressPercent: 86,
    areaM2: 3200,
    estimatedValue: 4920000,
    expectedRoiPercent: 31,
    durationDays: 150,
    summary:
      'Implantação completa de obra industrial em múltiplos módulos com fechamento em painéis estruturais de concreto aparente, infraestrutura subterrânea, drenagem pluvial dimensionada e preparação para cobertura metálica de alta resistência.',
    specs: 'Infraestrutura completa · Módulos expansíveis · Drenagem e fundação em sapatas armadas · Padrão SEGA de Engenharia',
    imageUrl: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_26_0237aaa6.jpg',
    featured: true,
    isCatalogFallback: true,
  },
  {
    id: 'sega-edificio-atlantica-bc',
    title: 'Residencial Sega Atlântica Tower',
    category: 'predio',
    location: 'Barra Sul · Balneário Camboriú, SC',
    status: 'fundacao',
    progressPercent: 38,
    areaM2: 6850,
    estimatedValue: 18500000,
    expectedRoiPercent: 34,
    durationDays: 720,
    summary:
      'Edifício residencial vertical de alto padrão projetado para investidores em regime de SPE e compradores finais em Balneário Camboriú. Estrutura em concreto de alta resistência, 18 pavimentos, fachada ventilada e área de lazer completa.',
    specs: '18 pavimentos · 2 apartamentos por andar · Fundação profunda em estacas hélice contínua · VGV R$ 18,5M',
    featured: true,
    isCatalogFallback: true,
  },
  {
    id: 'sega-predio-empresarial-centro',
    title: 'Edifício Corporativo SEGA Center',
    category: 'predio',
    location: 'Centro · Balneário Camboriú, SC',
    status: 'planejamento',
    progressPercent: 18,
    areaM2: 4100,
    estimatedValue: 11200000,
    expectedRoiPercent: 28,
    durationDays: 540,
    summary:
      'Torre boutique comercial e corporativa voltada a escritórios executivos, clínicas e sedes de empresas que atuam no eixo Balneário Camboriú–Itajaí, com lajes protendidas sem pilares internos e estacionamento rotativo.',
    specs: '12 pavimentos corporativos · Lajes protendidas · Eficiência energética e automação predial · Cotas SPE abertas',
    featured: false,
    isCatalogFallback: true,
  },
  {
    id: 'sega-casa-condominio-brava',
    title: 'Casa Contemporânea Praia Brava',
    category: 'casa',
    location: 'Praia Brava · Itajaí / Divisa BC, SC',
    status: 'acabamento',
    progressPercent: 91,
    areaM2: 310,
    estimatedValue: 1980000,
    expectedRoiPercent: 26,
    durationDays: 180,
    summary:
      'Residência unifamiliar de alto padrão com estrutura mista pré-moldada e vãos livres em aço, esquadrias minimalistas piso-teto, piscina aquecida e automação completa, unindo rapidez construtiva e acabamento boutique.',
    specs: '4 suítes · 310 m² privativos · Estrutura pré-fabricada de precisão · Entrega chave na mão',
    featured: false,
    isCatalogFallback: true,
  },
];

export const SEGA_BIOGRAPHY = {
  headline: 'Engenharia de precisão e velocidade construtiva no coração de Santa Catarina',
  subheadline:
    'A trajetória da SEGA Empreendimentos Imobiliários une a força da pré-fabricação estrutural à valorização imobiliária de Balneário Camboriú e do Litoral Norte Catarinense.',
  paragraphs: [
    'Sob a liderança direta de Paulo Sega, a SEGA Empreendimentos Imobiliários consolidou-se em Santa Catarina com uma visão objetiva para empreendedores e investidores: transformar prazos longos e imprevisíveis da construção tradicional em cronogramas industriais rigorosamente cumpridos.',
    'Com base estratégica na região de Balneário Camboriú, Camboriú e eixo portuário-logístico de Itajaí, nossa engenharia domina desde a montagem de casas residenciais pré-moldadas em apenas 3 dias de estrutura — após 1 dia de fundação e 3 dias de impermeabilização e grauteamento — até a execução de galpões industriais de grande porte e edifícios verticais de alto padrão.',
    'Cada empreendimento nasce com viabilidade jurídica e financeira transparente: contratos claros amparados na legislação brasileira, responsabilidade técnica registrada junto ao CREA-SC e acompanhamento direto do diretor Paulo do fechamento da mesa contratante até a entrega das chaves.',
  ],
  milestones: [
    {
      year: 'Fundação em SC',
      title: 'Raízes na Engenharia Pré-Moldada',
      detail: 'Início das operações em Santa Catarina focadas em racionalização estrutural, precisão industrial e redução drástica de desperdício em canteiro.',
    },
    {
      year: 'Expansão Litoral Norte',
      title: 'Consolidação em Balneário Camboriú & Itajaí',
      detail: 'Atuação estratégica no mercado de maior valorização imobiliária do Brasil, atendendo famílias, indústrias e investidores institucionais.',
    },
    {
      year: 'Modelo Executivo',
      title: 'Mesa Contratante & Parcerias SPE',
      detail: 'Estruturação de contratos transparentes com cláusulas legais completas para casas, prédios e galpões, garantindo segurança patrimonial em cada obra.',
    },
  ],
};

export const SEGA_LEGAL_CLAUSES: LegalClause[] = [
  {
    id: 'cl-objeto-nbr',
    numberLabel: 'Cláusula 1ª',
    title: 'Objeto, Memorial Descritivo e Normas Técnicas',
    legalBasis: 'Lei nº 4.591/64 · ABNT NBR 15575 & NBR 9062',
    applicableTo: ['casa', 'predio', 'galpao', 'obra'],
    body: 'A CONTRATADA (SEGA Empreendimentos Imobiliários Ltda) obriga-se a executar a obra objeto deste instrumento em estrita observância ao projeto arquitetônico, estrutural e memorial descritivo aprovado, obedecendo às normas técnicas da ABNT NBR 15575 (Desempenho) e NBR 9062 (Estruturas Pré-Moldadas de Concreto).',
  },
  {
    id: 'cl-prazo-premoldado',
    numberLabel: 'Cláusula 2ª',
    title: 'Prazo de Execução Acelerada e Caso Fortuito',
    legalBasis: 'Código Civil Art. 393 · Cronograma Físico SEGA',
    applicableTo: ['casa', 'galpao', 'obra'],
    body: 'O prazo de execução física compreende as etapas de fundação, içamento e montagem dos painéis pré-moldados, grauteamento estrutural e impermeabilização conforme cronograma acordado, ressalvadas paralisações por força maior, chuvas intensas impeditivas de içamento por guindaste ou atrasos de concessionárias públicas (Art. 393 do Código Civil).',
  },
  {
    id: 'cl-incorporacao-spe',
    numberLabel: 'Cláusula 3ª',
    title: 'Regime de Incorporação, Patrimônio de Afetação e Cotas',
    legalBasis: 'Lei nº 4.591/64 · Lei nº 10.931/2004',
    applicableTo: ['predio'],
    body: 'Nos empreendimentos verticais e edifícios corporativos, os recursos financeiros aportados por clientes e investidores são vinculados ao respectivo empreendimento sob regime de transparência contábil e patrimônio de afetação, assegurando destinação exclusiva à conclusão da obra e distribuição proporcional de resultados.',
  },
  {
    id: 'cl-preco-incc',
    numberLabel: 'Cláusula 4ª',
    title: 'Preço Global, Medições e Reajuste pelo INCC-M',
    legalBasis: 'Lei nº 10.192/2001 · Índice FGV INCC-M',
    applicableTo: ['casa', 'predio', 'galpao', 'obra'],
    body: 'O valor contratado será quitado conforme etapas de medição física (assinatura, fundação concluída, montagem estrutural, cobertura/impermeabilização e entrega das chaves). Parcelas vincendas acima de 12 meses ou saldos de obra sujeitam-se à atualização monetária mensal pelo INCC-M/FGV.',
  },
  {
    id: 'cl-garantia-quinquenal',
    numberLabel: 'Cláusula 5ª',
    title: 'Garantia Estrutural Quinquenal e Solidez da Obra',
    legalBasis: 'Art. 618 do Código Civil Brasileiro',
    applicableTo: ['casa', 'predio', 'galpao', 'obra'],
    body: 'Nos termos do artigo 618 do Código Civil, a CONTRATADA responde pelo prazo irredutível de 5 (cinco) anos pela solidez e segurança do trabalho estrutural, assim em razão dos materiais como do solo, desde que respeitadas pelo CONTRATANTE as especificações de uso, carga máxima e manutenção preventiva.',
  },
  {
    id: 'cl-crea-seguranca',
    numberLabel: 'Cláusula 6ª',
    title: 'Responsabilidade Técnica (ART/CREA-SC) e Segurança do Trabalho',
    legalBasis: 'Lei nº 6.496/77 · Portaria NR-18 e NR-35',
    applicableTo: ['casa', 'predio', 'galpao', 'obra'],
    body: 'Toda a execução será acompanhada por engenheiro civil responsável devidamente registrado no CREA-SC mediante emissão de ART de execução, mantendo a CONTRATADA integral responsabilidade trabalhista, previdenciária e de segurança em altura e movimentação de cargas (NR-18 e NR-35).',
  },
  {
    id: 'cl-distrato-rescisao',
    numberLabel: 'Cláusula 7ª',
    title: 'Inadimplemento, Rescisão Contratual e Lei do Distrato',
    legalBasis: 'Lei nº 13.786/2018 · Código Civil Art. 475',
    applicableTo: ['casa', 'predio', 'galpao', 'obra'],
    body: 'O inadimplemento de qualquer parcela por prazo superior a 30 dias após notificação faculta a suspensão da etapa construtiva. Em caso de rescisão imotivada por iniciativa do CONTRATANTE, aplicam-se os parâmetros da Lei nº 13.786/2018 com retenção dos custos já mobilizados de fabricação de painéis, projetos e multa compensatória de 10% sobre o saldo remanescente.',
  },
  {
    id: 'cl-foro-bc',
    numberLabel: 'Cláusula 8ª',
    title: 'Eleição de Foro — Comarca de Balneário Camboriú / SC',
    legalBasis: 'Código de Processo Civil Art. 63',
    applicableTo: ['casa', 'predio', 'galpao', 'obra'],
    body: 'Para dirimir quaisquer controvérsias oriundas do presente contrato de empreitada e investimento, as partes elegem o Foro da Comarca de Balneário Camboriú, Estado de Santa Catarina, com renúncia expressa a qualquer outro, por mais privilegiado que seja.',
  },
];
