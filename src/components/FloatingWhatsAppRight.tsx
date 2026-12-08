import React from 'react';
import { MessageCircle } from 'lucide-react';
import { SEGA_CONTACT } from '../data/segaCatalog';

const WHATSAPP_URL =
  'https://wa.me/5547997826000?text=Ol%C3%A1%20Paulo%20Sega%2C%20vim%20pela%20plataforma%20SEGA%20Empreendimentos%20e%20gostaria%20de%20conversar%20sobre%20obras%20e%20investimentos.';

export const FloatingWhatsAppRight: React.FC = () => {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp com Paulo Sega (47) 99782-6000"
      className="no-print fixed right-3 sm:right-5 bottom-4 sm:bottom-6 z-40 group sega-float-motion block"
    >
      <div className="relative overflow-hidden flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-[#121816]/95 backdrop-blur-md border-[3px] border-[#25D366] rounded-xl shadow-[0_18px_42px_-10px_rgba(0,0,0,0.8)] sega-notify-glow max-w-[164px] sm:max-w-[250px] transition-transform group-hover:scale-[1.03]">
        {/* Moving Light Sweep */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 w-2/3 pointer-events-none sega-moving-glow"
        />

        {/* Founder Photo */}
        <div className="relative shrink-0">
          <img
            src={SEGA_CONTACT.founderPhotoPath}
            alt="Paulo Sega — WhatsApp Direto"
            referrerPolicy="no-referrer"
            className="w-12 h-14 sm:w-14 sm:h-16 rounded-lg object-cover object-top border-[2px] border-[#C8A878]"
          />
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex h-3.5 w-3.5"
          >
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-85" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#25D366] border border-[#121816]" />
          </span>
        </div>

        {/* WhatsApp CTA Text */}
        <div className="relative z-10 min-w-0 flex-1">
          <p className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#6EE79D] font-semibold">
            <MessageCircle className="w-3 h-3 shrink-0" />
            <span>WhatsApp Direto</span>
          </p>
          <p className="text-xs sm:text-sm font-semibold text-white truncate">
            {SEGA_CONTACT.director}
          </p>
          <p className="font-mono text-[11px] font-semibold text-[#F3D9A8] tabular-nums truncate">
            (47) 99782-6000
          </p>
        </div>
      </div>
    </a>
  );
};
