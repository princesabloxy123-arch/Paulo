import React from 'react';
import { SEGA_CONTACT } from '../data/segaCatalog';

interface FlagsAndMiniaturesBarProps {
  onSelectMediaPreview?: () => void;
}

interface StateFlagItem {
  uf: string;
  name: string;
  renderSvg: () => React.ReactNode;
}

const STATE_FLAGS: StateFlagItem[] = [
  {
    uf: 'SC',
    name: 'Santa Catarina',
    renderSvg: () => (
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <rect width="36" height="12" y="0" fill="#CE2029" />
        <rect width="36" height="12" y="12" fill="#FFFFFF" />
        <rect width="36" height="12" y="24" fill="#CE2029" />
        <polygon points="18,6 28,18 18,30 8,18" fill="#1F7A3E" />
        <circle cx="18" cy="18" r="4.2" fill="#F2C94C" />
      </svg>
    ),
  },
  {
    uf: 'BR',
    name: 'Brasil',
    renderSvg: () => (
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <rect width="36" height="36" fill="#009C3B" />
        <polygon points="18,5 32,18 18,31 4,18" fill="#FFDF00" />
        <circle cx="18" cy="18" r="6" fill="#002776" />
        <path d="M12 18 Q18 15 24 18" stroke="#FFFFFF" strokeWidth="1.4" fill="none" />
      </svg>
    ),
  },
  {
    uf: 'PR',
    name: 'Paraná',
    renderSvg: () => (
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <rect width="36" height="36" fill="#008C45" />
        <polygon points="0,12 24,36 36,36 36,24 12,0 0,0" fill="#FFFFFF" />
        <circle cx="18" cy="18" r="5.5" fill="#1A3A7A" />
      </svg>
    ),
  },
  {
    uf: 'RS',
    name: 'Rio Grande do Sul',
    renderSvg: () => (
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <polygon points="0,0 36,0 0,36" fill="#009B3A" />
        <polygon points="36,0 36,18 18,36 0,36" fill="#CE2029" />
        <polygon points="36,18 36,36 18,36" fill="#FFDF00" />
        <circle cx="18" cy="18" r="4.5" fill="#FFFFFF" stroke="#1F7A3E" strokeWidth="1" />
      </svg>
    ),
  },
  {
    uf: 'SP',
    name: 'São Paulo',
    renderSvg: () => (
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <rect width="36" height="6" y="0" fill="#111111" />
        <rect width="36" height="6" y="6" fill="#FFFFFF" />
        <rect width="36" height="6" y="12" fill="#111111" />
        <rect width="36" height="6" y="18" fill="#FFFFFF" />
        <rect width="36" height="6" y="24" fill="#111111" />
        <rect width="36" height="6" y="30" fill="#FFFFFF" />
        <rect width="15" height="15" x="0" y="0" fill="#CE2029" />
        <circle cx="7.5" cy="7.5" r="4.2" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    uf: 'MG',
    name: 'Minas Gerais',
    renderSvg: () => (
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <rect width="36" height="36" fill="#FFFFFF" />
        <polygon points="18,9 28,27 8,27" fill="#CE2029" />
      </svg>
    ),
  },
  {
    uf: 'RJ',
    name: 'Rio de Janeiro',
    renderSvg: () => (
      <svg viewBox="0 0 36 36" className="w-full h-full">
        <rect width="18" height="18" x="0" y="0" fill="#FFFFFF" />
        <rect width="18" height="18" x="18" y="0" fill="#63A9E3" />
        <rect width="18" height="18" x="0" y="18" fill="#63A9E3" />
        <rect width="18" height="18" x="18" y="18" fill="#FFFFFF" />
        <circle cx="18" cy="18" r="4.5" fill="#F2C94C" />
      </svg>
    ),
  },
];

const MINIATURE_WORKS = [
  {
    id: 'mini-36',
    label: 'Galpão Industrial 36 · Montagem Pré-Moldada',
    src: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_38_f6c91619.jpg',
  },
  {
    id: 'mini-25',
    label: 'Galpões Módulo 25 · Painéis Estruturais',
    src: '/assets/aistudio/Apresenta__o_Montagem_Galp_es_261208_134116_26_0237aaa6.jpg',
  },
  {
    id: 'mini-cover',
    label: 'SEGA Engenharia · Execução de Galpões',
    src: SEGA_CONTACT.coverSlidePath,
  },
  {
    id: 'mini-logo',
    label: 'SEGA Balneário Camboriú · Contato Paulo',
    src: SEGA_CONTACT.logoCardPath,
  },
];

export const FlagsAndMiniaturesBar: React.FC<FlagsAndMiniaturesBarProps> = ({
  onSelectMediaPreview,
}) => {
  const duplicatedFlags = [...STATE_FLAGS, ...STATE_FLAGS];
  const duplicatedPhotos = [...MINIATURE_WORKS, ...MINIATURE_WORKS, ...MINIATURE_WORKS];

  return (
    <div className="no-print bg-[#151C19] border-b-[3px] border-[#6E7573] text-[#F8F7F4] overflow-hidden">
      {/* Row 1: State Flags drifting smoothly & spinning slowly */}
      <div className="border-b border-[#6E7573]/70 py-2 overflow-hidden bg-[#121816]">
        <div className="sega-marquee-flags items-center">
          {duplicatedFlags.map((flag, idx) => (
            <div
              key={`${flag.uf}-${idx}`}
              className="inline-flex items-center gap-2.5 px-5 border-r border-[#6E7573]/40 shrink-0"
            >
              <div className="w-7 h-7 rounded-full overflow-hidden border-[2px] border-[#C8A878] shrink-0 sega-flag-spin bg-white">
                {flag.renderSvg()}
              </div>
              <div className="leading-tight whitespace-nowrap">
                <span className="font-mono text-[11px] font-semibold text-[#E5C896] mr-1.5">
                  {flag.uf}
                </span>
                <span className="text-xs text-[#D5D1C8]">{flag.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Row 2: Moving Construction Photo Miniatures */}
      <div className="py-2.5 overflow-hidden bg-[#18201D]">
        <div className="sega-marquee-photos items-center">
          {duplicatedPhotos.map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={onSelectMediaPreview}
              className="mx-2 inline-flex items-center gap-3 bg-[#121816] border-[3px] border-[#6E7573] hover:border-[#C8A878] rounded-lg px-2.5 py-1.5 transition-colors shrink-0 cursor-pointer"
            >
              <div className="w-16 h-10 rounded overflow-hidden bg-[#FAF9F6] shrink-0 border border-[#6E7573]">
                <img
                  src={item.src}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-[11px] font-medium text-[#E5E2DA] whitespace-nowrap max-w-[210px] truncate">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
