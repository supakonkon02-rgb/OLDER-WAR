import React from 'react';
import { ArrowLeft, Lock, MapPin, Play } from 'lucide-react';
import { ZONES } from '../data/gameData';

interface StageSelectScreenProps {
  unlockedZoneIndex: number;
  currentZoneIndex: number;
  onSelectZone: (zoneIndex: number) => void;
  onBack: () => void;
}

export const StageSelectScreen: React.FC<StageSelectScreenProps> = ({
  unlockedZoneIndex,
  currentZoneIndex,
  onSelectZone,
  onBack,
}) => {
  return (
    <div className="w-full h-full overflow-y-auto bg-[#120d0a] text-[#f5ebd6] p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#241913] border border-[#d4af37]/30 hover:border-[#d4af37] text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#d4af37]" />
            <span>กลับหน้าหลัก</span>
          </button>
          <span className="text-xs sm:text-sm text-[#c4b08e] font-mono-num">
            ปลดล็อกแล้ว {unlockedZoneIndex + 1} / {ZONES.length} พื้นที่
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#fff7e6]">
          แผนที่เส้นทางเดินทัพ · เลือกด่านที่เคยผ่าน
        </h1>
        <p className="mt-1.5 text-sm text-[#c4b08e]">
          เลือกพื้นที่ที่ปลดล็อกแล้วเพื่อเข้าสำรวจ ปราบศัตรู หรือเก็บไอเทมเพิ่มเติม
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {ZONES.map((zone) => {
            const isUnlocked = zone.index <= unlockedZoneIndex;
            const isCurrent = zone.index === currentZoneIndex;
            return (
              <button
                key={zone.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectZone(zone.index)}
                className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between min-h-[185px] ${
                  isUnlocked
                    ? isCurrent
                      ? 'bg-[#2a1d14] border-[#d4af37] shadow-lg cursor-pointer'
                      : 'bg-[#1b130e] border-[#d4af37]/30 hover:border-[#d4af37] cursor-pointer'
                    : 'bg-[#140e0b] border-[#d4af37]/10 opacity-55 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#d4af37] mb-1.5">
                    <span>ด่านที่ {zone.index + 1}</span>
                    {isUnlocked ? (
                      <MapPin className="w-4 h-4 text-[#d4af37]" />
                    ) : (
                      <Lock className="w-4 h-4 text-[#8c7858]" />
                    )}
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#fff7e6]">
                    {zone.name}
                  </h2>
                  <p className="text-xs text-[#a38f6e] mt-0.5">{zone.englishName}</p>
                  <p className="text-xs text-[#c4b08e] mt-2 leading-relaxed">
                    {zone.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#d4af37]/15 flex items-center justify-between text-xs">
                  <span className="text-[#c4b08e]">
                    {isUnlocked ? (isCurrent ? 'ตำแหน่งปัจจุบัน' : 'พร้อมเข้าสู่สมรภูมิ') : 'ยังไม่ปลดล็อก'}
                  </span>
                  {isUnlocked ? <Play className="w-3.5 h-3.5 text-[#d4af37]" /> : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
