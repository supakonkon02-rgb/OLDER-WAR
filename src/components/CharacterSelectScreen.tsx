import React, { useState } from 'react';
import { ArrowLeft, Check, Shield, Sword, Zap } from 'lucide-react';
import { HEROES } from '../data/gameData';
import { HeroId } from '../types/game';

interface CharacterSelectScreenProps {
  onSelectHero: (heroId: HeroId) => void;
  onBack: () => void;
}

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  onSelectHero,
  onBack,
}) => {
  const [selectedId, setSelectedId] = useState<HeroId>('swordsman');
  const activeHero = HEROES.find((h) => h.id === selectedId) || HEROES[0];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#120d0a] text-[#f5ebd6] p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#241913] border border-[#d4af37]/30 hover:border-[#d4af37] text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#d4af37]" />
            <span>กลับหน้าหลัก</span>
          </button>
          <span className="text-xs sm:text-sm text-[#c4b08e]">เลือกขุนศึกคู่ใจ</span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#fff7e6]">
          เลือกตัวละครนักรบแห่งอยุธยา
        </h1>
        <p className="mt-1.5 text-sm text-[#c4b08e]">
          นักรบแต่ละสายมีค่าพลังพื้นฐานและชุดสกิล Turn-Based เฉพาะตัว
        </p>

        {/* 3 Hero Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          {HEROES.map((hero) => {
            const isSelected = hero.id === selectedId;
            return (
              <button
                key={hero.id}
                type="button"
                onClick={() => setSelectedId(hero.id)}
                className={`text-left rounded-2xl overflow-hidden transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-[#261a12] border-[#d4af37] shadow-xl'
                    : 'bg-[#1a120d] border-[#d4af37]/20 hover:border-[#d4af37]/50'
                }`}
              >
                <div className="aspect-square w-full overflow-hidden bg-[#160f0b] relative">
                  <img
                    src={hero.portraitUrl}
                    alt={hero.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a120d] via-transparent to-transparent" />
                  {isSelected ? (
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#d4af37] text-[#1a120b] flex items-center justify-center shadow">
                      <Check className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  ) : null}
                </div>
                <div className="p-5">
                  <div className="text-xs text-[#d4af37]">{hero.title}</div>
                  <h2 className="font-display text-xl font-bold text-[#fff7e6] mt-0.5">
                    {hero.name}
                  </h2>
                  <p className="text-xs text-[#c4b08e] mt-2 leading-relaxed">
                    {hero.description}
                  </p>
                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[#d4af37]/15 text-xs">
                    <div>
                      <div className="text-[#a38f6e]">พลังชีวิต</div>
                      <div className="font-mono-num font-bold text-[#10b981]">{hero.baseHp}</div>
                    </div>
                    <div>
                      <div className="text-[#a38f6e]">โจมตี</div>
                      <div className="font-mono-num font-bold text-[#f59e0b]">{hero.baseAtk}</div>
                    </div>
                    <div>
                      <div className="text-[#a38f6e]">ป้องกัน</div>
                      <div className="font-mono-num font-bold text-[#38bdf8]">{hero.baseDef}</div>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Hero Skill Preview + Confirm CTA */}
        <div className="mt-6 rounded-2xl bg-[#1b130e] border border-[#d4af37]/30 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#d4af37]/15">
            <div>
              <h3 className="font-display text-lg font-bold text-[#d4af37]">
                สกิลประจำตัว · {activeHero.name}
              </h3>
              <p className="text-xs text-[#c4b08e]">
                โจมตีธรรมดาใช้พลังงาน 1 หน่วย · สกิลพิเศษใช้ 3–5 หน่วย
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectHero(activeHero.id)}
              className="px-7 py-3 rounded-xl bg-[#d4af37] hover:bg-[#e5c150] text-[#1a120b] font-bold text-sm sm:text-base transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
            >
              ออกเดินทางด้วยตัวละครนี้
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
            {activeHero.skills.map((skill) => (
              <div
                key={skill.id}
                className="p-3.5 rounded-xl bg-[#140e0a] border border-[#d4af37]/20"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-semibold text-sm text-[#fff7e6] truncate">
                    {skill.name}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[#38bdf8] shrink-0">
                    {skill.energyCost > 0 ? `-${skill.energyCost} EN` : `+${skill.energyGain} EN`}
                  </span>
                </div>
                <p className="text-xs text-[#b39f7d] leading-snug">{skill.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
