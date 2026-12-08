import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Construction,
  Hammer,
  HardHat,
  MapPin,
  Pause,
  Play,
  Ruler,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  SEGA_CONTACT,
  STAGE_LABELS,
} from '../data/segaCatalog';
import { formatBRL } from '../lib/adminApi';
import { ProjectCategory, ProjectItem } from '../types/sega';
import { ArchitecturalVisual } from './ArchitecturalVisual';

interface PortfolioShowcaseProps {
  projects: ProjectItem[];
  onSelectForContract: (project: ProjectItem) => void;
  onSelectForPortal: (mode: 'client' | 'investor', project?: ProjectItem) => void;
  onGoToHistory: () => void;
}

type CategoryFilter = 'all' | ProjectCategory;

interface PresentationChapter {
  id: string;
  stepLabel: string;
  title: string;
  subtitle: string;
  description: string;
  imagePath?: string;
}

const PRESENTATION_CHAPTERS: PresentationChapter[] = [
  {
    id: 'chap-1',
    stepLabel: 'Etapa 01 de 05',
    title: 'SEGA Empreendimentos Imobiliários · Santa Catarina',
    subtitle: 'Diretoria Executiva Paulo Sega · Balneário Camboriú & Região',
    description:
      'Construção de alto desempenho para empreendedores e investidores em Balneário Camboriú, Camboriú e eixo logístico de Itajaí. Contato direto: (47) 99782-6000 · (47) 9931-5497.',
    imagePath: SEGA_CONTACT.logoCardPath,
  },
  {
    id: 'chap-2',
    stepLabel: 'Etapa 02 de 05',
    title: 'Execução e Montagem de Galpões em Painéis Estruturais',
    subtitle: 'Divisão Industrial & Logística · Eixo BR-101',
    description:
      'Galpões empresariais com vãos livres ampliados, pé-direito de 10m e piso industrial de alta sobrecarga. Montagem mecanizada que acelera o início da operação e a rentabilidade por locação.',
    imagePath: SEGA_CONTACT.coverSlidePath,
  },
  {
    id: 'chap-3',
    stepLabel: 'Etapa 03 de 05',
    title: 'Obras em Andamento — Módulos 36 & 25 em Concreto Armado',
    subtitle: 'Engenharia Pré-Moldada de Precisão',
    description:
      'Painéis estruturais fabricados com controle rigoroso, escoramento técnico calibrado, drenagem pluvial e fechamento rápido de canteiro sem desperdício de material.',
    imagePath: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_38_f6c91619.jpg',
  },
  {
    id: 'chap-4',
    stepLabel: 'Etapa 04 de 05',
    title: 'Casas Pré-Moldadas em 3 Dias & Edifícios Verticais SPE',
    subtitle: '1 Dia Fundação · 3 Dias Montagem · Impermeabilização',
    description:
      'Do residencial unifamiliar montado em 3 dias de estrutura às torres verticais em Balneário Camboriú com participação de investidores em regime de Sociedade de Propósito Específico.',
    imagePath: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_26_0237aaa6.jpg',
  },
  {
    id: 'chap-5',
    stepLabel: 'Etapa 05 de 05',
    title: 'Mesa Contratante & Cláusulas Jurídicas na Lei',
    subtitle: 'Art. 618 CC · Lei nº 4.591/64 · CREA-SC · Foro BC',
    description:
      'Todo empreendimento conta com minuta contratual transparente, garantia estrutural quinquenal, cronograma físico-financeiro corrigido pelo INCC-M e registro de ART.',
  },
];

interface FloatingPhotoSlide {
  id: string;
  title: string;
  caption: string;
  src: string;
}

const FLOATING_PHOTO_SLIDES: FloatingPhotoSlide[] = [
  {
    id: 'slide-36',
    title: 'Complexo de Galpões · Módulo 36',
    caption:
      'Painéis pré-moldados em concreto armado com vão livre ampliado, escoramento técnico e montagem mecanizada no eixo BR-101.',
    src: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_38_f6c91619.jpg',
  },
  {
    id: 'slide-25',
    title: 'Condomínio Empresarial · Módulo 25',
    caption:
      'Implantação completa de obra industrial em múltiplos módulos com infraestrutura subterrânea e drenagem dimensionada.',
    src: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_26_0237aaa6.jpg',
  },
  {
    id: 'slide-cover',
    title: 'Execução e Montagem de Galpões',
    caption:
      'Divisão industrial da SEGA Empreendimentos focada em prazo previsível e rentabilidade para empresários e investidores.',
    src: SEGA_CONTACT.coverSlidePath,
  },
  {
    id: 'slide-logo',
    title: 'SEGA Empreendimentos · Diretoria Paulo',
    caption:
      'Atendimento executivo direto em Balneário Camboriú e Santa Catarina pelos telefones (47) 99782-6000 e (47) 9931-5497.',
    src: SEGA_CONTACT.logoCardPath,
  },
];

interface PlatformGuideStep {
  step: string;
  title: string;
  detail: string;
  actionLabel: string;
  target: 'portal-client' | 'portal-investor' | 'contract' | 'history';
}

const PLATFORM_WALKTHROUGH_STEPS: PlatformGuideStep[] = [
  {
    step: 'Passo 01',
    title: 'Explore Casas, Prédios & Galpões',
    detail:
      'Use as abas de categoria abaixo para ver obras entregues, prédios em Balneário Camboriú e galpões com metragem, valor e prazo.',
    actionLabel: 'Ver Biografia SC',
    target: 'history',
  },
  {
    step: 'Passo 02',
    title: 'Faça seu Cadastro de Cliente',
    detail:
      'No portal do cliente você informa seus dados e terreno/projeto para vincular sua conta e acompanhar suas obras em andamento.',
    actionLabel: 'Ir para Cadastro Cliente',
    target: 'portal-client',
  },
  {
    step: 'Passo 03',
    title: 'Simule Cotas como Investidor',
    detail:
      'Empreendedores e investidores podem simular aportes SPE, visualizar retorno estimado e registrar dossiê de captação.',
    actionLabel: 'Abrir Portal Investidor',
    target: 'portal-investor',
  },
  {
    step: 'Passo 04',
    title: 'Mesa Contratante & Cláusulas na Lei',
    detail:
      'Monte e imprima minutas contratuais com garantia quinquenal (Art. 618 CC), INCC-M, CREA-SC e Foro de Balneário Camboriú.',
    actionLabel: 'Abrir Mesa Contratante',
    target: 'contract',
  },
];

export const PortfolioShowcase: React.FC<PortfolioShowcaseProps> = ({
  projects,
  onSelectForContract,
  onSelectForPortal,
  onGoToHistory,
}) => {
  const [activeTab, setActiveTab] = useState<CategoryFilter>('all');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [floatingTab, setFloatingTab] = useState<'video' | 'photos' | 'guide'>('video');

  // Center Movie video: autoplay immediately, wait 10s after end, then replay continuously
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [videoWaiting10s, setVideoWaiting10s] = useState(false);
  const [videoWaitLeft, setVideoWaitLeft] = useState(10);
  const [videoCycleEnabled, setVideoCycleEnabled] = useState(true);

  // Floating photo movie / play rolante state
  const [photoSlideIdx, setPhotoSlideIdx] = useState(0);
  const [photoAutoPlay, setPhotoAutoPlay] = useState(true);
  const [guideStepIdx, setGuideStepIdx] = useState(0);
  const [guideAutoPlay, setGuideAutoPlay] = useState(true);
  const guideScrollRef = useRef<HTMLDivElement | null>(null);
  const guideItemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Step-by-step scrollable presentation state (10s auto-play -> 10s pause -> continuous loop)
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [cyclePhase, setCyclePhase] = useState<'playing' | 'paused_10s'>('playing');
  const [cycleSecondsLeft, setCycleSecondsLeft] = useState(10);
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);

  const tabs: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: 'Todas as Obras' },
    { id: 'casa', label: 'Casas' },
    { id: 'predio', label: 'Prédios & Edifícios' },
    { id: 'galpao', label: 'Galpões' },
    { id: 'obra', label: 'Obras de Construção' },
  ];

  const filteredProjects =
    activeTab === 'all'
      ? projects
      : projects.filter((project) => project.category === activeTab);

  // Continuous 10s play -> 10s pause -> 10s play loop
  useEffect(() => {
    if (manualPaused) return;
    const timer = window.setTimeout(() => {
      if (cycleSecondsLeft <= 1) {
        if (cyclePhase === 'playing') {
          setCyclePhase('paused_10s');
        } else {
          setCyclePhase('playing');
          setActiveChapterIdx((c) => (c + 1) % PRESENTATION_CHAPTERS.length);
        }
        setCycleSecondsLeft(10);
      } else {
        const nextSec = cycleSecondsLeft - 1;
        setCycleSecondsLeft(nextSec);
        if (cyclePhase === 'playing' && (nextSec === 6 || nextSec === 2)) {
          setActiveChapterIdx((c) => (c + 1) % PRESENTATION_CHAPTERS.length);
        }
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [manualPaused, cyclePhase, cycleSecondsLeft]);

  useEffect(() => {
    const container = scrollBoxRef.current;
    const target = chapterRefs.current[activeChapterIdx];
    if (container && target) {
      const offsetTop = target.offsetTop - container.offsetTop;
      container.scrollTo({ top: offsetTop, behavior: 'smooth' });
    }
  }, [activeChapterIdx]);

  // Auto-play movie of photos when on photos tab
  useEffect(() => {
    if (!photoAutoPlay || floatingTab !== 'photos') return;
    const timer = window.setInterval(() => {
      setPhotoSlideIdx((prev) => (prev + 1) % FLOATING_PHOTO_SLIDES.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [photoAutoPlay, floatingTab]);

  // Auto-play rolling platform guide
  useEffect(() => {
    if (!guideAutoPlay || floatingTab !== 'guide') return;
    const timer = window.setInterval(() => {
      setGuideStepIdx((prev) => (prev + 1) % PLATFORM_WALKTHROUGH_STEPS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [guideAutoPlay, floatingTab]);

  useEffect(() => {
    if (floatingTab !== 'guide') return;
    const box = guideScrollRef.current;
    const item = guideItemRefs.current[guideStepIdx];
    if (box && item) {
      box.scrollTo({ top: item.offsetTop - box.offsetTop, behavior: 'smooth' });
    }
  }, [guideStepIdx, floatingTab]);

  // Auto-start center video whenever on video tab
  useEffect(() => {
    if (floatingTab !== 'video' || videoWaiting10s) return;
    const vid = heroVideoRef.current;
    if (vid && vid.paused) {
      void vid.play().catch(() => {
        // Browser may require gesture if unmuted; video stays muted for autoplay
      });
    }
  }, [floatingTab, videoWaiting10s]);

  // 10-second wait countdown after video ends, then play continuously
  useEffect(() => {
    if (!videoWaiting10s || !videoCycleEnabled) return;
    const timer = window.setTimeout(() => {
      if (videoWaitLeft <= 1) {
        setVideoWaiting10s(false);
        setVideoWaitLeft(10);
        const vid = heroVideoRef.current;
        if (vid) {
          vid.currentTime = 0;
          void vid.play().catch(() => {});
        }
      } else {
        setVideoWaitLeft((prev) => prev - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [videoWaiting10s, videoWaitLeft, videoCycleEnabled]);

  const currentChapter = PRESENTATION_CHAPTERS[activeChapterIdx];
  const currentPhotoSlide = FLOATING_PHOTO_SLIDES[photoSlideIdx];

  function handleGuideAction(target: PlatformGuideStep['target']) {
    if (target === 'history') onGoToHistory();
    else if (target === 'portal-client') onSelectForPortal('client');
    else if (target === 'portal-investor') onSelectForPortal('investor');
    else if (target === 'contract' && projects[0]) {
      onSelectForContract(projects[0]);
    }
  }

  const renderFloatingVideoContent = (compact = false) => (
    <div className="flex flex-col">
      {/* Floating Tab Header */}
      <div className="flex items-center justify-between px-3 py-2.5 bg-[#18201D] border-b-[3px] border-[#6E7573] gap-2">
        <div className="flex items-center gap-1 bg-black/35 p-1 rounded border-[3px] border-[#6E7573] overflow-x-auto">
          <button
            type="button"
            onClick={() => setFloatingTab('video')}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border-[3px] transition-colors cursor-pointer whitespace-nowrap ${
              floatingTab === 'video'
                ? 'bg-[#F8F7F4] text-[#181E1C] font-semibold border-[#C8A878]'
                : 'text-[#C5CCC8] border-[#6E7573] hover:text-white'
            }`}
          >
            <span>Movie</span>
            <ChevronDown className="w-3 h-3 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => setFloatingTab('photos')}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border-[3px] transition-colors cursor-pointer whitespace-nowrap ${
              floatingTab === 'photos'
                ? 'bg-[#F8F7F4] text-[#181E1C] font-semibold border-[#C8A878]'
                : 'text-[#C5CCC8] border-[#6E7573] hover:text-white'
            }`}
          >
            <span>Fotos</span>
            <ChevronDown className="w-3 h-3 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => setFloatingTab('guide')}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border-[3px] transition-colors cursor-pointer whitespace-nowrap ${
              floatingTab === 'guide'
                ? 'bg-[#F8F7F4] text-[#181E1C] font-semibold border-[#C8A878]'
                : 'text-[#C5CCC8] border-[#6E7573] hover:text-white'
            }`}
          >
            <span>Play Rolante</span>
            <ChevronDown className="w-3 h-3 shrink-0" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setVideoCycleEnabled((prev) => {
              const next = !prev;
              if (!next) setVideoWaiting10s(false);
              return next;
            });
          }}
          className="font-mono text-[10px] text-[#E5C896] hover:text-white border border-[#6E7573] rounded px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {videoCycleEnabled ? 'Ciclo 10s Ativo' : 'Ciclo Pausado'}
        </button>
      </div>

      {/* Tab Body */}
      {floatingTab === 'video' && (
        <div className="flex flex-col">
          <div
            className={`relative w-full bg-black ${
              compact ? 'aspect-[9/12]' : 'aspect-[9/11] max-h-[340px]'
            }`}
          >
            <video
              ref={heroVideoRef}
              src="/assets/aistudio/VID-20261201-WA0022_2__47bc3457.mp4"
              autoPlay
              muted
              controls
              playsInline
              preload="auto"
              onPlay={() => {
                setVideoWaiting10s(false);
                setVideoWaitLeft(10);
              }}
              onEnded={() => {
                if (videoCycleEnabled) {
                  setVideoWaiting10s(true);
                  setVideoWaitLeft(10);
                }
              }}
              className="w-full h-full object-cover"
            />
            {videoWaiting10s && (
              <div className="absolute inset-0 bg-[#121816]/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4 text-center">
                <p className="font-mono text-xs text-[#E5C896] uppercase tracking-wider">
                  Espera programada de 10 segundos
                </p>
                <p className="font-display text-2xl font-semibold text-white tabular-nums">
                  Voltando ao play em {videoWaitLeft}s
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setVideoWaiting10s(false);
                    setVideoWaitLeft(10);
                    const vid = heroVideoRef.current;
                    if (vid) {
                      vid.currentTime = 0;
                      void vid.play().catch(() => {});
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F8F7F4] text-[#181E1C] text-xs font-semibold rounded-md border-[3px] border-[#C8A878] hover:bg-[#E7E3DA] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Dar Play Agora</span>
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Description inside the Floating Video Tab */}
          <div
            className={`sega-scroll overflow-y-auto px-4 py-3 bg-[#151C19] border-t-[3px] border-[#6E7573] text-xs text-[#D5D1C8] space-y-2 ${
              compact ? 'max-h-28' : 'max-h-36'
            }`}
          >
            <p className="font-semibold text-white">
              Cronograma Real — Casa Pré-Moldada SEGA
            </p>
            <p className="leading-relaxed">
              <strong>Dia 1:</strong> Execução da fundação nivelada em radier
              armado de alta resistência.
            </p>
            <p className="leading-relaxed">
              <strong>Dias 2 a 4:</strong> Içamento e montagem completa das
              paredes estruturais pré-moldadas com caminhão munck.
            </p>
            <p className="leading-relaxed">
              <strong>Dias 5 a 7:</strong> Impermeabilização técnica,
              grauteamento estrutural e preparação final de cobertura.
            </p>
            <p className="leading-relaxed text-[#E5C896]">
              Diretoria: {SEGA_CONTACT.director} · {SEGA_CONTACT.phones}
            </p>
          </div>
        </div>
      )}

      {floatingTab === 'photos' && (
        <div className="flex flex-col bg-[#151C19]">
          <div className="relative bg-[#FAF9F6] h-64 flex items-center justify-center p-2 border-b-[3px] border-[#6E7573]">
            <img
              src={currentPhotoSlide.src}
              alt={currentPhotoSlide.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-[#18201D]/90 border border-[#6E7573] rounded px-2 py-1 text-[11px] text-white">
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() => {
                  setPhotoAutoPlay(false);
                  setPhotoSlideIdx((prev) =>
                    prev === 0 ? FLOATING_PHOTO_SLIDES.length - 1 : prev - 1
                  );
                }}
                className="p-0.5 hover:text-[#E5C896] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={photoAutoPlay ? 'Pausar fotos' : 'Reproduzir fotos'}
                onClick={() => setPhotoAutoPlay((v) => !v)}
                className="p-0.5 text-[#E5C896] cursor-pointer"
              >
                {photoAutoPlay ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={() => {
                  setPhotoAutoPlay(false);
                  setPhotoSlideIdx(
                    (prev) => (prev + 1) % FLOATING_PHOTO_SLIDES.length
                  );
                }}
                className="p-0.5 hover:text-[#E5C896] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            className={`sega-scroll overflow-y-auto p-4 text-xs text-[#D5D1C8] space-y-2 ${
              compact ? 'max-h-32' : 'max-h-44'
            }`}
          >
            <p className="font-mono text-[11px] text-[#E5C896]">
              Movie de Fotos · {photoSlideIdx + 1} de{' '}
              {FLOATING_PHOTO_SLIDES.length}
            </p>
            <p className="font-semibold text-sm text-white">
              {currentPhotoSlide.title}
            </p>
            <p className="leading-relaxed">{currentPhotoSlide.caption}</p>
          </div>
        </div>
      )}

      {floatingTab === 'guide' && (
        <div className="flex flex-col bg-[#151C19]">
          <div className="px-4 py-2.5 bg-[#1A221F] border-b border-[#6E7573] flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-[#E5C896]">
              Play Rolante · Guia do Cliente
            </span>
            <button
              type="button"
              onClick={() => setGuideAutoPlay((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#6E7573] text-[11px] text-white cursor-pointer"
            >
              {guideAutoPlay ? (
                <>
                  <Pause className="w-3 h-3 text-[#E5C896]" /> Pausar
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 text-[#E5C896]" /> Play
                </>
              )}
            </button>
          </div>

          <div
            ref={guideScrollRef}
            className={`sega-scroll overflow-y-auto p-3.5 space-y-3 ${
              compact ? 'max-h-64' : 'max-h-[410px]'
            }`}
          >
            {PLATFORM_WALKTHROUGH_STEPS.map((item, idx) => {
              const active = idx === guideStepIdx;
              return (
                <div
                  key={item.step}
                  ref={(el) => {
                    guideItemRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    setGuideAutoPlay(false);
                    setGuideStepIdx(idx);
                  }}
                  className={`p-3 rounded-lg border-[3px] transition-colors cursor-pointer space-y-1.5 ${
                    active
                      ? 'bg-[#1F2925] border-[#C8A878]'
                      : 'bg-[#121816] border-[#6E7573]/70'
                  }`}
                >
                  <p className="font-mono text-[11px] text-[#E5C896]">
                    {item.step}
                  </p>
                  <p className="text-xs font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#D0D6D3] leading-relaxed">
                    {item.detail}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleGuideAction(item.target);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E5C896] hover:underline pt-1 cursor-pointer"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-10">
      {/* Unified Architectural Backdrop: Video/Movie Card + Scrollable Step-by-Step Presentation + Category Tabs */}
      <section className="sega-arch-backdrop text-[#F8F7F4] border-b-[3px] border-[#6E7573]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 pb-8 lg:pt-10 lg:pb-10 space-y-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* TOP-LEFT: Floating Tab Panel with Video + Scrollable Description */}
            <div className="lg:col-span-5">
              <div className="bg-[#121816] border-[3px] border-[#6E7573] rounded-xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] overflow-hidden">
                {renderFloatingVideoContent(false)}
              </div>
            </div>

            {/* TOP-RIGHT: Headline + Scrollable Step-by-Step Presentation Brought from Below */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              {/* Moldura Executiva SEGA Empreendimentos: Fundo Construção Zoom-In + Brilho Luz Transparente + Ícones de Construção */}
              <div className="bg-[#111614] border-[3px] border-[#6E7573] rounded-xl p-1.5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)]">
                <div className="relative overflow-hidden rounded-lg border-[3px] border-[#C8A878] p-6 space-y-5 bg-[#141B18]">
                  {/* Construction Background with Zoom-In Animation */}
                  <img
                    src="/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_26_0237aaa6.jpg"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-45 sega-zoom-in-bg pointer-events-none"
                  />

                  {/* Contrast Scrim */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-br from-[#0F1513]/88 via-[#18221E]/75 to-[#0F1513]/92 pointer-events-none"
                  />

                  {/* Moving Transparent Light Sweep */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-2/3 pointer-events-none sega-moving-glow"
                  />

                  {/* Architectural Frame Corner Accents */}
                  <span aria-hidden="true" className="absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-[#E5C896] pointer-events-none" />
                  <span aria-hidden="true" className="absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-[#E5C896] pointer-events-none" />
                  <span aria-hidden="true" className="absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-[#E5C896] pointer-events-none" />
                  <span aria-hidden="true" className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-[#E5C896] pointer-events-none" />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                    <p className="text-xs font-medium tracking-wide text-[#E5C896]">
                      Balneário Camboriú &amp; Litoral Norte · Santa Catarina
                    </p>
                    <button
                      type="button"
                      onClick={onGoToHistory}
                      className="text-xs font-medium text-[#E5E2DA] hover:text-white transition-colors cursor-pointer"
                    >
                      Biografia Completa SC →
                    </button>
                  </div>

                  <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                    <div className="shrink-0 p-1.5 rounded-xl bg-[#101614]/90 border-[3px] border-[#C8A878] shadow-[0_14px_34px_rgba(0,0,0,0.7)]">
                      <img
                        src={SEGA_CONTACT.founderPhotoPath}
                        alt="Paulo Sega — Empresário Dono do Empreendimento SEGA Construtora"
                        referrerPolicy="no-referrer"
                        className="w-40 h-52 sm:w-44 sm:h-56 rounded-lg object-cover object-top"
                      />
                    </div>

                    <div className="space-y-3 min-w-0">
                      <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#101614]/95 border-[2px] border-[#C8A878]">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#F3D9A8]">
                          Empresário Dono do Empreendimento
                        </span>
                        <span aria-hidden="true" className="text-[#C8A878]">·</span>
                        <span className="text-xs font-bold uppercase tracking-wider text-white">
                          SEGA Construtora
                        </span>
                      </div>

                      <h1 className="font-display text-3xl sm:text-4xl xl:text-5xl font-semibold tracking-tight leading-[1.06] text-balance">
                        <span className="sega-light-sweep drop-shadow-sm">
                          SEGA Empreendimentos
                        </span>{' '}
                        <span className="text-white">
                          para executivos e investidores.
                        </span>
                      </h1>

                      <p className="text-sm text-[#E2E6E4] leading-relaxed max-w-2xl">
                        Direção de <strong className="text-white">{SEGA_CONTACT.director}</strong> ·
                        Casas pré-moldadas em 3 dias, edifícios residenciais e galpões industriais.
                      </p>
                    </div>
                  </div>

                  {/* Crew & Construction Action Icons Strip */}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 py-2.5 px-3.5 rounded-lg bg-[#101614]/80 border border-white/15">
                    <div className="flex items-center gap-3 text-[#E5C896]" aria-label="Equipe de engenharia e construção em obra">
                      <HardHat className="w-4 h-4 shrink-0" />
                      <Hammer className="w-4 h-4 shrink-0" />
                      <Wrench className="w-4 h-4 shrink-0" />
                      <Construction className="w-4 h-4 shrink-0" />
                      <Compass className="w-4 h-4 shrink-0" />
                      <Ruler className="w-4 h-4 shrink-0" />
                      <Users className="w-4 h-4 shrink-0" />
                      <span className="text-[11px] font-medium text-[#D5D1C8] pl-1">
                        Engenharia, Montagem e Execução em Campo
                      </span>
                    </div>

                    {/* Custom Architectural Crew Silhouette SVG */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 120 28"
                      className="w-28 h-7 text-[#E5C896] shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    >
                      {/* Worker 1 with helmet & beam */}
                      <circle cx="14" cy="7" r="2.6" />
                      <path d="M11 6.5 C11 4.2, 17 4.2, 17 6.5" />
                      <path d="M14 10 L14 19 M14 13 L21 11 M14 19 L11 26 M14 19 L17 26" />
                      {/* Precast panel & crane cable */}
                      <rect x="28" y="8" width="22" height="17" strokeOpacity="0.85" />
                      <line x1="39" y1="1" x2="39" y2="8" strokeDasharray="2 1" />
                      {/* Worker 2 aligning panel */}
                      <circle cx="62" cy="7" r="2.6" />
                      <path d="M59 6.5 C59 4.2, 65 4.2, 65 6.5" />
                      <path d="M62 10 L62 19 M62 13 L52 14 M62 19 L59 26 M62 19 L65 26" />
                      {/* Worker 3 with blueprint/measurement */}
                      <circle cx="88" cy="7" r="2.6" />
                      <path d="M85 6.5 C85 4.2, 91 4.2, 91 6.5" />
                      <path d="M88 10 L88 19 M88 13 L95 14 M88 19 L85 26 M88 19 L91 26" />
                      <line x1="4" y1="26" x2="116" y2="26" strokeOpacity="0.5" />
                    </svg>
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectForPortal('investor')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F8F7F4] text-[#181E1C] text-xs sm:text-sm font-semibold rounded-md border-[3px] border-[#6E7573] hover:bg-[#E7E3DA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Cadastrar Cliente / Investidor
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const defaultProject = projects[0];
                        if (defaultProject) onSelectForContract(defaultProject);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1C2421]/90 border-[3px] border-[#6E7573] text-white text-xs sm:text-sm font-medium rounded-md hover:bg-[#26312D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Mesa Contratante &amp; Leis
                    </button>
                  </div>
                </div>
              </div>

              {/* Scrollable Presentation Brought Up from Below with Step Notification */}
              <div className="bg-[#121816]/95 border-[3px] border-[#6E7573] rounded-xl overflow-hidden">
                {/* Live Presentation Notification Header */}
                <div className="px-4 py-3 bg-[#1A221F] border-b-[3px] border-[#6E7573] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 text-[#E5C896] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-[#E5C896] truncate flex items-center gap-1">
                        <span>Apresentação ao Vivo · {currentChapter.stepLabel}</span>
                        <ArrowDown className="w-3 h-3 shrink-0" />
                      </p>
                      <p className="text-xs font-semibold text-white truncate">
                        {currentChapter.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11px] text-[#D5D1C8] tabular-nums hidden sm:inline">
                      {manualPaused
                        ? 'Pausado'
                        : cyclePhase === 'playing'
                          ? `Play · ${cycleSecondsLeft}s`
                          : `Pausa 10s · ${cycleSecondsLeft}s`}
                    </span>
                    <button
                      type="button"
                      aria-label="Etapa anterior"
                      onClick={() => {
                        setManualPaused(true);
                        setActiveChapterIdx((prev) =>
                          prev === 0
                            ? PRESENTATION_CHAPTERS.length - 1
                            : prev - 1
                        );
                      }}
                      className="p-1.5 rounded border-[2px] border-[#6E7573] text-[#D5D1C8] hover:text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={
                        !manualPaused && cyclePhase === 'playing'
                          ? 'Pausar apresentação'
                          : 'Ligar play contínuo (10s)'
                      }
                      onClick={() => {
                        if (manualPaused) {
                          setManualPaused(false);
                          setCyclePhase('playing');
                          setCycleSecondsLeft(10);
                        } else if (cyclePhase === 'paused_10s') {
                          setCyclePhase('playing');
                          setCycleSecondsLeft(10);
                        } else {
                          setManualPaused(true);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded border-[2px] border-[#C8A878] bg-[#232E2A] text-[#E5C896] hover:text-white cursor-pointer"
                    >
                      {!manualPaused && cyclePhase === 'playing' ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Próxima etapa"
                      onClick={() => {
                        setManualPaused(true);
                        setActiveChapterIdx(
                          (prev) => (prev + 1) % PRESENTATION_CHAPTERS.length
                        );
                      }}
                      className="p-1.5 rounded border-[2px] border-[#6E7573] text-[#D5D1C8] hover:text-white cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Scrollable Step-by-Step Content Feed */}
                <div
                  ref={scrollBoxRef}
                  className="sega-scroll overflow-y-auto max-h-[250px] p-4 space-y-4"
                >
                  {PRESENTATION_CHAPTERS.map((chapter, idx) => {
                    const isActive = idx === activeChapterIdx;
                    return (
                      <div
                        key={chapter.id}
                        ref={(el) => {
                          chapterRefs.current[idx] = el;
                        }}
                        onClick={() => {
                          setManualPaused(true);
                          setActiveChapterIdx(idx);
                        }}
                        className={`p-4 rounded-lg border-[3px] transition-colors cursor-pointer grid grid-cols-1 sm:grid-cols-12 gap-4 items-center ${
                          isActive
                            ? 'bg-[#1F2925] border-[#C8A878]'
                            : 'bg-[#171E1B] border-[#6E7573]/70 hover:border-[#8D9492]'
                        }`}
                      >
                        {chapter.imagePath && (
                          <div className="sm:col-span-4 bg-[#FAF9F6] rounded overflow-hidden h-24 flex items-center justify-center p-1.5">
                            <img
                              src={chapter.imagePath}
                              alt={chapter.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}
                        <div
                          className={
                            chapter.imagePath
                              ? 'sm:col-span-8 space-y-1'
                              : 'sm:col-span-12 space-y-1'
                          }
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-[#E5C896]">
                              {chapter.stepLabel}
                            </span>
                            <span className="text-[#B8C0BC] truncate">
                              {chapter.subtitle}
                            </span>
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
                            {chapter.title}
                          </h3>
                          <p className="text-xs text-[#D0D6D3] leading-relaxed">
                            {chapter.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Integrated Category Tabs Menu with Behavior Smooth & 3px Gray Border */}
          <div className="bg-[#121816]/95 border-[3px] border-[#6E7573] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#E5C896] flex items-center gap-1.5">
                <span>Apresentação por Categoria</span>
                <ArrowDown className="w-3.5 h-3.5 shrink-0" />
              </p>
              <p className="font-display text-xl sm:text-2xl font-semibold text-white">
                Casas, Prédios, Galpões e Obras de Construção
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Categorias de empreendimentos"
              className="flex flex-wrap items-center gap-2 p-2 bg-black/40 rounded-lg border-[3px] border-[#6E7573] scroll-smooth"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#F8F7F4] text-[#181E1C] font-semibold border-[#C8A878]'
                        : 'bg-[#18201D] text-[#C5CCC8] border-[#6E7573] hover:text-white hover:border-[#8D9492]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#3E4D48]' : 'text-[#8D9492]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Project Cards Grid */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="bg-white border-[3px] border-[#969B99] rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#6E7573]"
            >
              <div>
                <div className="h-56 w-full border-b border-[#E2DFD7]">
                  <ArchitecturalVisual
                    title={project.title}
                    category={project.category}
                    location={project.location}
                    imageUrl={project.imageUrl}
                    videoUrl={project.videoUrl}
                    compact
                  />
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-[#5A6662] mb-2">
                    <span>{CATEGORY_LABELS[project.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{STAGE_LABELS[project.status]}</span>
                  </div>

                  <h3 className="font-display text-2xl font-semibold text-[#181E1C] leading-snug mb-2">
                    {project.title}
                  </h3>

                  <p className="text-xs text-[#5A6662] flex items-center gap-1.5 mb-3">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{project.location}</span>
                  </p>

                  <p className="text-sm text-[#4A5350] leading-relaxed line-clamp-3 mb-5">
                    {project.summary}
                  </p>

                  {/* Physical Progress */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#5A6662]">Andamento Físico</span>
                      <span className="font-mono font-semibold text-[#181E1C] tabular-nums">
                        {project.progressPercent}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#EFECE6] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#3E4D48]"
                        style={{ width: `${project.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Tabular Specs */}
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E2DFD7] text-xs">
                    <div>
                      <span className="block text-[#6B7571]">Área</span>
                      <span className="font-mono font-medium text-[#181E1C] tabular-nums">
                        {project.areaM2.toLocaleString('pt-BR')} m²
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6B7571]">Valor Est.</span>
                      <span className="font-mono font-medium text-[#181E1C] tabular-nums">
                        {formatBRL(project.estimatedValue)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6B7571]">Prazo</span>
                      <span className="font-mono font-medium text-[#181E1C] tabular-nums">
                        {project.durationDays} dias
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-[#FAF9F6] border-t border-[#E2DFD7] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  className="text-xs font-semibold text-[#181E1C] hover:text-[#3E4D48] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ficha Técnica
                </button>
                <button
                  type="button"
                  onClick={() => onSelectForContract(project)}
                  className="px-3.5 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Fechar Obra / Contrato
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Project Executive Detail Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-[#181E1C]/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <div className="bg-white border-[3px] border-[#6E7573] rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto sega-scroll">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2DFD7]">
              <div className="flex items-center gap-2 text-xs text-[#5A6662]">
                <span>{CATEGORY_LABELS[selectedProject.category]}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedProject.location}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Fechar ficha técnica"
                className="p-2 text-[#4A5350] hover:text-[#181E1C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="h-64 sm:h-80 w-full border-b border-[#E2DFD7]">
              <ArchitecturalVisual
                title={selectedProject.title}
                category={selectedProject.category}
                location={selectedProject.location}
                imageUrl={selectedProject.imageUrl}
                videoUrl={selectedProject.videoUrl}
              />
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h3
                  id="project-modal-title"
                  className="font-display text-3xl font-semibold text-[#181E1C] mb-3"
                >
                  {selectedProject.title}
                </h3>
                <p className="text-sm text-[#4A5350] leading-relaxed">
                  {selectedProject.summary}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#E2DFD7] text-xs">
                <div>
                  <span className="text-[#6B7571] block mb-1">Área Projetada</span>
                  <span className="font-mono text-base font-semibold text-[#181E1C] tabular-nums flex items-center gap-1">
                    <Ruler className="w-3.5 h-3.5 text-[#5A6662]" />
                    {selectedProject.areaM2.toLocaleString('pt-BR')} m²
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7571] block mb-1">VGV / Orçamento</span>
                  <span className="font-mono text-base font-semibold text-[#181E1C] tabular-nums">
                    {formatBRL(selectedProject.estimatedValue)}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7571] block mb-1">Prazo Estimado</span>
                  <span className="font-mono text-base font-semibold text-[#181E1C] tabular-nums">
                    {selectedProject.durationDays} dias
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7571] block mb-1">Retorno Est. (ROI)</span>
                  <span className="font-mono text-base font-semibold text-[#3E4D48] tabular-nums">
                    {selectedProject.expectedRoiPercent ?? 25}% a.a.
                  </span>
                </div>
              </div>

              <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded-md p-4">
                <p className="text-xs font-semibold text-[#181E1C] mb-2">
                  Especificações Técnicas &amp; Engenharia
                </p>
                <p className="text-sm text-[#4A5350] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#3E4D48] shrink-0 mt-0.5" />
                  <span>{selectedProject.specs}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const proj = selectedProject;
                    setSelectedProject(null);
                    onSelectForPortal('investor', proj);
                  }}
                  className="px-4 py-2.5 border border-[#D4CFC4] text-[#181E1C] text-xs font-medium rounded-md hover:bg-[#EFECE6] transition-colors cursor-pointer"
                >
                  Aportar como Investidor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const proj = selectedProject;
                    setSelectedProject(null);
                    onSelectForContract(proj);
                  }}
                  className="px-5 py-2.5 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] transition-colors cursor-pointer"
                >
                  Ir para Mesa Contratante
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
