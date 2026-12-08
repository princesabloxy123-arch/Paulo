import React from 'react';
import { Phone, MapPin, ShieldCheck } from 'lucide-react';
import { SEGA_BIOGRAPHY, SEGA_CONTACT } from '../data/segaCatalog';

interface BiographySectionProps {
  onGoToPortal: () => void;
  onGoToContracting: () => void;
}

export const BiographySection: React.FC<BiographySectionProps> = ({
  onGoToPortal,
  onGoToContracting,
}) => {
  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg p-7 sm:p-10 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#5A6662] mb-3">
              Biografia Institucional · Santa Catarina &amp; Balneário Camboriú
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181E1C] leading-tight text-balance mb-4">
              {SEGA_BIOGRAPHY.headline}
            </h2>
            <p className="text-base font-medium text-[#3E4D48] leading-relaxed mb-6">
              {SEGA_BIOGRAPHY.subheadline}
            </p>
            <div className="space-y-4 text-sm sm:text-base text-[#4A5350] leading-relaxed">
              {SEGA_BIOGRAPHY.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E2DFD7] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 text-xs text-[#4A5350]">
              <p className="font-semibold text-[#181E1C] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#3E4D48]" />
                {SEGA_CONTACT.region}
              </p>
              <p className="font-mono tabular-nums flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#3E4D48]" />
                Contato {SEGA_CONTACT.director}: {SEGA_CONTACT.phones}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onGoToPortal}
                className="px-4 py-2 bg-[#3E4D48] text-white text-xs font-medium rounded-md hover:bg-[#2E3A36] transition-colors cursor-pointer"
              >
                Cadastrar como Parceiro
              </button>
              <button
                type="button"
                onClick={onGoToContracting}
                className="px-4 py-2 border border-[#D4CFC4] text-[#181E1C] text-xs font-medium rounded-md hover:bg-[#EFECE6] transition-colors cursor-pointer"
              >
                Mesa Contratante
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-white border border-[#E2DFD7] rounded-lg p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <img
              src={SEGA_CONTACT.founderPhotoPath}
              alt="Paulo Sega — Empresário Dono do Empreendimento SEGA Construtora"
              referrerPolicy="no-referrer"
              className="w-36 h-44 sm:w-40 sm:h-48 rounded-lg object-cover object-top border-[3px] border-[#C8A878] shrink-0"
            />
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#8C6D46] font-semibold">
                SEGA Construtora
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#181E1C] leading-tight">
                {SEGA_CONTACT.director}
              </h3>
              <p className="text-xs font-semibold text-[#3E4D48]">
                Empresário · Dono do Empreendimento
              </p>
              <p className="text-xs text-[#5A6662] font-mono tabular-nums pt-1">
                {SEGA_CONTACT.phones}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 flex items-center justify-center">
            <img
              src={SEGA_CONTACT.logoCardPath}
              alt="SEGA Empreendimentos Imobiliários — Contato Paulo (47) 99782-6000"
              referrerPolicy="no-referrer"
              className="w-full max-h-56 object-contain"
            />
          </div>

          <div className="bg-white border border-[#E2DFD7] rounded-lg p-6 space-y-5 flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#181E1C]">
              <ShieldCheck className="w-4 h-4 text-[#3E4D48]" />
              <span>Marcos da Trajetória em Santa Catarina</span>
            </div>

            <div className="space-y-4">
              {SEGA_BIOGRAPHY.milestones.map((item) => (
                <div
                  key={item.title}
                  className="pt-3 border-t border-[#E2DFD7] first:border-t-0 first:pt-0"
                >
                  <p className="font-mono text-xs text-[#8C6D46] mb-1">
                    {item.year}
                  </p>
                  <h3 className="text-sm font-semibold text-[#181E1C] mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#4A5350] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
