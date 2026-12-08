import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { SEGA_CONTACT } from '../data/segaCatalog';
import { ActiveWorkspace } from './TopBar';

interface FloatingLeftBarProps {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  onNavigate: (target: ActiveWorkspace, portalTab?: 'client' | 'investor' | 'admin') => void;
}

const FLOATING_PHOTOS = [
  {
    id: 'fp-1',
    title: 'Galpão Industrial · Módulo 36',
    caption: 'Painéis pré-moldados em concreto armado com vão livre ampliado no eixo BR-101.',
    src: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_38_f6c91619.jpg',
  },
  {
    id: 'fp-2',
    title: 'Galpões Módulo 25 · SC',
    caption: 'Obra industrial modular com drenagem dimensionada e montagem mecanizada.',
    src: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_26_0237aaa6.jpg',
  },
  {
    id: 'fp-3',
    title: 'Execução & Montagem Galpões',
    caption: 'Cronograma previsível para empresários e investidores em Santa Catarina.',
    src: SEGA_CONTACT.coverSlidePath,
  },
  {
    id: 'fp-4',
    title: 'SEGA · Contato Direto Paulo',
    caption: 'Atendimento executivo em Balneário Camboriú: (47) 99782-6000 · (47) 9931-5497.',
    src: SEGA_CONTACT.logoCardPath,
  },
];

const PLATFORM_GUIDE_STEPS = [
  {
    step: '01 · Portfólio',
    title: 'Casas, Prédios & Galpões',
    detail: 'Apresentação completa das obras por abas com metragem, valor e prazo.',
    action: 'Ver Obras',
    workspace: 'showcase' as ActiveWorkspace,
  },
  {
    step: '02 · Biografia SC',
    title: 'História em Balneário Camboriú',
    detail: 'Conheça nossa engenharia pré-moldada e atuação no Litoral Norte de SC.',
    action: 'Ler História',
    workspace: 'history' as ActiveWorkspace,
  },
  {
    step: '03 · Clientes',
    title: 'Cadastro & Obra em Andamento',
    detail: 'Cadastre seus dados para vincular e acompanhar andamento e contratos.',
    action: 'Cadastro Cliente',
    workspace: 'portal' as ActiveWorkspace,
    portalTab: 'client' as const,
  },
  {
    step: '04 · Investidores',
    title: 'Captação & Simulador SPE',
    detail: 'Simule aportes em empreendimentos e registre sua ficha de investidor.',
    action: 'Portal Investidor',
    workspace: 'portal' as ActiveWorkspace,
    portalTab: 'investor' as const,
  },
  {
    step: '05 · Leis & Contrato',
    title: 'Mesa Contratante',
    detail: 'Cláusulas na lei (Art. 618 CC, Lei 4.591/64, CREA-SC) e minuta imprimível.',
    action: 'Mesa Contratante',
    workspace: 'contracting' as ActiveWorkspace,
  },
  {
    step: '06 · Diretoria',
    title: 'Painel Administrativo Paulo',
    detail: 'Gestão de obras, cadastros captados e fechamento final de contratos.',
    action: 'Painel Paulo',
    workspace: 'admin' as ActiveWorkspace,
  },
];

export const FloatingLeftBar: React.FC<FloatingLeftBarProps> = ({
  isOpen,
  onToggleOpen,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'movie' | 'photos'>('guide');
  const [guideIdx, setGuideIdx] = useState(0);
  const [guideAutoPlay, setGuideAutoPlay] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [photoAutoPlay, setPhotoAutoPlay] = useState(true);
  const [scrolledPastFlags, setScrolledPastFlags] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const guideScrollRef = useRef<HTMLDivElement | null>(null);
  const guideItemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 110;
      setScrolledPastFlags((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-roll Play Rolante walkthrough (runs both in miniature preview and expanded view)
  useEffect(() => {
    if (!guideAutoPlay) return;
    const timer = window.setInterval(() => {
      setGuideIdx((prev) => (prev + 1) % PLATFORM_GUIDE_STEPS.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [guideAutoPlay]);

  useEffect(() => {
    if ((!isOpen && !mobileOpen) || activeTab !== 'guide') return;
    const box = guideScrollRef.current;
    const el = guideItemRefs.current[guideIdx];
    if (box && el) {
      box.scrollTo({ top: el.offsetTop - box.offsetTop, behavior: 'smooth' });
    }
  }, [guideIdx, isOpen, mobileOpen, activeTab]);

  // Auto-play photo slideshow (cycles miniature preview photo as well)
  useEffect(() => {
    if (!photoAutoPlay) return;
    const timer = window.setInterval(() => {
      setPhotoIdx((prev) => (prev + 1) % FLOATING_PHOTOS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [photoAutoPlay]);

  const currentPhoto = FLOATING_PHOTOS[photoIdx];
  const currentStep = PLATFORM_GUIDE_STEPS[guideIdx];
  const desktopTopClass = scrolledPastFlags ? 'top-20' : 'top-[196px]';

  function openWithTab(tab: 'guide' | 'movie' | 'photos') {
    setActiveTab(tab);
    onToggleOpen(true);
  }

  return (
    <>
      {/* Mobile Miniature Floating Card with Luminous Notification */}
      {!mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="no-print lg:hidden fixed bottom-4 left-3 z-30 flex items-center gap-2 p-2 bg-[#121816]/95 text-[#F8F7F4] border-[3px] border-[#C8A878] rounded-xl sega-notify-glow max-w-[172px] cursor-pointer"
        >
          <div className="relative w-11 h-11 rounded-md overflow-hidden border-[2px] border-[#6E7573] bg-[#FAF9F6] shrink-0">
            <img
              src={currentPhoto.src}
              alt={currentPhoto.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#F3D9A8] shadow-[0_0_8px_#F3D9A8] animate-ping"
            />
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#F3D9A8]"
            />
          </div>
          <div className="text-left min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-wider sega-light-sweep font-semibold truncate">
              Abrir Guia · Luz
            </p>
            <p className="text-xs font-semibold text-white truncate">
              {currentStep.title}
            </p>
          </div>
          <Maximize2 className="w-3.5 h-3.5 text-[#E5C896] shrink-0" />
        </button>
      )}

      {/* Desktop Miniature Partially-Open Left Floating Bar (clicks expand full view) */}
      {!isOpen && (
        <aside
          aria-label="Miniatura da barra flutuante SEGA"
          className={`no-print hidden lg:flex flex-col fixed left-3 ${desktopTopClass} z-30 w-[166px] bg-[#121816]/95 backdrop-blur-md border-[3px] border-[#C8A878] rounded-xl overflow-hidden text-[#F8F7F4] sega-notify-glow transition-[top] duration-150`}
        >
          {/* Luminous Notification Header (Click to Expand) */}
          <button
            type="button"
            onClick={() => onToggleOpen(true)}
            className="relative overflow-hidden w-full px-2.5 py-2 bg-[#1A2420] border-b-[3px] border-[#6E7573] text-left cursor-pointer group"
          >
            <div
              aria-hidden="true"
              className="absolute inset-y-0 w-2/3 pointer-events-none sega-moving-glow"
            />
            <div className="relative z-10 flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold text-[#F3D9A8]">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F3D9A8] opacity-80" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#E5C896] shadow-[0_0_10px_#F3D9A8]" />
                </span>
                <Bell className="w-3 h-3 text-[#F3D9A8]" />
                <span>ABRIR</span>
              </span>
              <Maximize2 className="w-3.5 h-3.5 text-[#E5C896] group-hover:scale-110 transition-transform" />
            </div>
            <p className="relative z-10 mt-1 text-[11px] font-semibold leading-tight sega-light-sweep">
              Apresentação SEGA
            </p>
          </button>

          {/* Live Miniature Photo & Step Preview (Click to Expand) */}
          <button
            type="button"
            onClick={() => onToggleOpen(true)}
            className="w-full p-2 text-left space-y-2 hover:bg-[#19221F] transition-colors cursor-pointer"
          >
            <div className="relative h-20 w-full rounded-md overflow-hidden bg-[#FAF9F6] border-[2px] border-[#6E7573]">
              <img
                src={currentPhoto.src}
                alt={currentPhoto.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#121816]/85 text-[9px] font-mono text-[#E5C896] border border-[#6E7573]">
                {photoIdx + 1}/{FLOATING_PHOTOS.length} · Obras
              </span>
            </div>

            <div className="p-2 rounded-md bg-[#18201D] border-[2px] border-[#6E7573] space-y-1">
              <p className="font-mono text-[9px] text-[#E5C896] truncate">
                {currentStep.step}
              </p>
              <p className="text-[11px] font-semibold text-white leading-snug line-clamp-2">
                {currentStep.title}
              </p>
              <p className="text-[10px] text-[#D0D6D3] inline-flex items-center gap-1 pt-0.5">
                <span>Toque p/ expandir</span>
                <ArrowRight className="w-2.5 h-2.5 text-[#E5C896]" />
              </p>
            </div>
          </button>

          {/* Compact Quick Action Tabs (Click opens directly to that tab) */}
          <div className="p-1.5 bg-[#141A18] border-t-[3px] border-[#6E7573] grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => openWithTab('guide')}
              className="py-1 px-1 text-[10px] font-medium rounded border-[2px] border-[#6E7573] bg-[#18201D] text-[#E5C896] hover:border-[#C8A878] hover:text-white cursor-pointer"
            >
              Guia
            </button>
            <button
              type="button"
              onClick={() => openWithTab('movie')}
              className="py-1 px-1 text-[10px] font-medium rounded border-[2px] border-[#6E7573] bg-[#18201D] text-[#E5C896] hover:border-[#C8A878] hover:text-white cursor-pointer"
            >
              Movie
            </button>
            <button
              type="button"
              onClick={() => openWithTab('photos')}
              className="py-1 px-1 text-[10px] font-medium rounded border-[2px] border-[#6E7573] bg-[#18201D] text-[#E5C896] hover:border-[#C8A878] hover:text-white cursor-pointer"
            >
              Fotos
            </button>
          </div>
        </aside>
      )}

      {/* Expanded Left Floating Bar (Desktop expanded OR Mobile drawer open) */}
      {(isOpen || mobileOpen) && (
        <aside
          aria-label="Barra flutuante de apresentação da plataforma"
          className={`no-print ${
            mobileOpen ? 'flex' : 'hidden'
          } ${
            isOpen ? 'lg:flex' : 'lg:hidden'
          } flex-col fixed left-3 ${
            mobileOpen ? 'top-20 bottom-4' : `${desktopTopClass} bottom-4`
          } z-40 lg:z-30 w-[292px] max-w-[calc(100vw-24px)] bg-[#121816]/95 backdrop-blur-md border-[3px] border-[#C8A878] rounded-xl sega-notify-glow overflow-hidden text-[#F8F7F4] transition-[top] duration-150`}
        >
          {/* Floating Header */}
          <div className="relative overflow-hidden px-3 py-2.5 bg-[#18201D] border-b-[3px] border-[#6E7573] flex items-center justify-between gap-2 shrink-0">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 w-1/2 pointer-events-none sega-moving-glow"
            />
            <div className="relative z-10 min-w-0">
              <p className="font-mono text-[10px] text-[#E5C896] truncate flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#F3D9A8] shadow-[0_0_8px_#F3D9A8]" />
                <span>Barra Flutuante · SEGA</span>
              </p>
              <p className="text-xs font-semibold text-white truncate">
                Apresentação da Plataforma
              </p>
            </div>
            <div className="relative z-10 flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                aria-label="Recolher para miniatura"
                title="Voltar para miniatura"
                className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded border-[2px] border-[#6E7573] text-[10px] text-[#D5D1C8] hover:text-white hover:border-[#C8A878] cursor-pointer"
              >
                <Minimize2 className="w-3 h-3" />
                <span>Mini</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fechar barra flutuante"
                className="lg:hidden inline-flex p-1.5 rounded border-[2px] border-[#6E7573] text-[#C5CCC8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

      {/* 3px Gray Border Tabs inside Floating Bar */}
      <div className="p-2 bg-[#141A18] border-b-[3px] border-[#6E7573] grid grid-cols-3 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('guide')}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-medium rounded border-[3px] transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'guide'
              ? 'bg-[#F8F7F4] text-[#181E1C] font-semibold border-[#C8A878]'
              : 'bg-[#18201D] text-[#C5CCC8] border-[#6E7573] hover:text-white'
          }`}
        >
          <span>Guia</span>
          <ChevronDown className="w-3 h-3 shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('movie')}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-medium rounded border-[3px] transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'movie'
              ? 'bg-[#F8F7F4] text-[#181E1C] font-semibold border-[#C8A878]'
              : 'bg-[#18201D] text-[#C5CCC8] border-[#6E7573] hover:text-white'
          }`}
        >
          <span>Movie</span>
          <ChevronDown className="w-3 h-3 shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('photos')}
          className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-medium rounded border-[3px] transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'photos'
              ? 'bg-[#F8F7F4] text-[#181E1C] font-semibold border-[#C8A878]'
              : 'bg-[#18201D] text-[#C5CCC8] border-[#6E7573] hover:text-white'
          }`}
        >
          <span>Fotos</span>
          <ChevronDown className="w-3 h-3 shrink-0" />
        </button>
      </div>

      {/* Body */}
      {activeTab === 'guide' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 bg-[#1A221F] border-b border-[#6E7573] flex items-center justify-between text-[11px] shrink-0">
            <span className="font-mono text-[#E5C896]">
              Play Rolante ({guideIdx + 1}/{PLATFORM_GUIDE_STEPS.length})
            </span>
            <button
              type="button"
              onClick={() => setGuideAutoPlay((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#6E7573] text-white cursor-pointer"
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
            className="sega-scroll flex-1 overflow-y-auto p-3 space-y-2.5"
          >
            {PLATFORM_GUIDE_STEPS.map((item, idx) => {
              const active = idx === guideIdx;
              return (
                <div
                  key={item.step}
                  ref={(el) => {
                    guideItemRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    setGuideAutoPlay(false);
                    setGuideIdx(idx);
                  }}
                  className={`p-3 rounded-lg border-[3px] transition-colors cursor-pointer space-y-1.5 ${
                    active
                      ? 'bg-[#1F2925] border-[#C8A878]'
                      : 'bg-[#171E1B] border-[#6E7573]/75 hover:border-[#8D9492]'
                  }`}
                >
                  <p className="font-mono text-[10px] text-[#E5C896]">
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
                      setMobileOpen(false);
                      onNavigate(item.workspace, item.portalTab);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E5C896] hover:underline pt-0.5 cursor-pointer"
                  >
                    <span>{item.action}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'movie' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="aspect-[9/11] w-full bg-black border-b-[3px] border-[#6E7573] shrink-0">
            <video
              src="/assets/aistudio/VID-20261201-WA0022_2__47bc3457.mp4"
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="sega-scroll flex-1 overflow-y-auto p-3.5 text-xs text-[#D5D1C8] space-y-2">
            <p className="font-semibold text-white">
              Obra Real — Casa em 3 Dias
            </p>
            <p className="leading-relaxed">
              <strong>Dia 1:</strong> Fundação em radier nivelado.
            </p>
            <p className="leading-relaxed">
              <strong>Dias 2 a 4:</strong> Montagem das placas pré-moldadas com
              munck.
            </p>
            <p className="leading-relaxed">
              <strong>Dias 5 a 7:</strong> Impermeabilização e grauteamento
              estrutural.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'photos' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="relative h-52 bg-[#FAF9F6] border-b-[3px] border-[#6E7573] p-2 flex items-center justify-center shrink-0">
            <img
              src={currentPhoto.src}
              alt={currentPhoto.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-[#18201D]/90 border border-[#6E7573] rounded px-1.5 py-1 text-[11px] text-white">
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() => {
                  setPhotoAutoPlay(false);
                  setPhotoIdx((p) =>
                    p === 0 ? FLOATING_PHOTOS.length - 1 : p - 1
                  );
                }}
                className="p-0.5 hover:text-[#E5C896] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={photoAutoPlay ? 'Pausar fotos' : 'Tocar fotos'}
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
                  setPhotoIdx((p) => (p + 1) % FLOATING_PHOTOS.length);
                }}
                className="p-0.5 hover:text-[#E5C896] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="sega-scroll flex-1 overflow-y-auto p-3.5 text-xs text-[#D5D1C8] space-y-1.5">
            <p className="font-mono text-[10px] text-[#E5C896]">
              Foto {photoIdx + 1} de {FLOATING_PHOTOS.length}
            </p>
            <p className="font-semibold text-white">{currentPhoto.title}</p>
            <p className="leading-relaxed">{currentPhoto.caption}</p>
          </div>
        </div>
      )}
        </aside>
      )}
    </>
  );
};
