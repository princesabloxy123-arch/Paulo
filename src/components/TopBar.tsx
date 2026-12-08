import React from 'react';
import { User } from 'firebase/auth';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { SEGA_CONTACT } from '../data/segaCatalog';

export type ActiveWorkspace =
  | 'showcase'
  | 'history'
  | 'portal'
  | 'contracting'
  | 'admin';

interface TopBarProps {
  activeWorkspace: ActiveWorkspace;
  onNavigate: (target: ActiveWorkspace) => void;
  currentUser: User | null;
  isAdmin: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeWorkspace,
  onNavigate,
  currentUser,
  isAdmin,
}) => {
  const navItems: { id: ActiveWorkspace; label: string }[] = [
    { id: 'showcase', label: 'Empreendimentos' },
    { id: 'history', label: 'Nossa História' },
    { id: 'portal', label: 'Clientes & Investidores' },
    { id: 'contracting', label: 'Mesa Contratante' },
    { id: 'admin', label: 'Painel Paulo' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#18201D]/95 backdrop-blur-md border-b-[3px] border-[#6E7573] text-[#F8F7F4]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('showcase')}
          className="flex items-center gap-2.5 sm:gap-3 text-left min-w-0 cursor-pointer group"
        >
          <img
            src={SEGA_CONTACT.founderPhotoPath}
            alt="Paulo Sega — Empresário Dono do Empreendimento SEGA Construtora"
            referrerPolicy="no-referrer"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg object-cover object-top border-[2px] border-[#C8A878] shadow-md shrink-0 group-hover:scale-105 transition-transform"
          />
          <span className="flex flex-col min-w-0">
            <span className="font-display text-base sm:text-2xl font-bold tracking-tight sega-light-sweep truncate leading-none">
              SEGA Empreendimentos
            </span>
            <span className="text-[10px] sm:text-[11px] font-medium text-[#E5C896] tracking-wide truncate mt-0.5">
              Paulo Sega · Empresário Dono · SEGA Construtora
            </span>
          </span>
        </button>

        <nav className="hidden lg:flex items-center gap-2 text-xs font-medium text-[#C5CCC8]">
          {navItems.map((item) => {
            const isActive = activeWorkspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#26312D] text-white border-[#C8A878]'
                    : 'bg-[#121816]/80 border-[#6E7573] hover:text-white hover:border-[#8D9492]'
                }`}
              >
                <span>{item.label}</span>
                {isActive ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#E5C896] shrink-0" />
                ) : (
                  <ArrowRight className="w-3 h-3 text-[#8D9492] shrink-0" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(isAdmin ? 'admin' : 'portal')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F8F7F4] text-[#181E1C] text-xs sm:text-sm font-semibold rounded-md border-[3px] border-[#6E7573] hover:bg-[#E7E3DA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {currentUser
                ? isAdmin
                  ? 'Painel Paulo'
                  : 'Minha Conta'
                : 'Acessar Portal'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* Compact single-row scrollable sub-nav for tablet/mobile only */}
      <div className="lg:hidden border-t-[3px] border-[#6E7573] px-4 overflow-x-auto scroll-smooth">
        <div className="flex items-center gap-2 py-2 text-xs font-medium text-[#C5CCC8]">
          {navItems.map((item) => {
            const isActive = activeWorkspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border-[3px] whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#26312D] text-white border-[#C8A878]'
                    : 'border-[#6E7573]'
                }`}
              >
                <span>{item.label}</span>
                {isActive ? (
                  <ChevronDown className="w-3 h-3 text-[#E5C896]" />
                ) : (
                  <ArrowRight className="w-3 h-3 text-[#8D9492]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
