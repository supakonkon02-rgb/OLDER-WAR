import React, { useState } from 'react';
import {
  BookOpen,
  Map,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TITLE_BACKDROP_URL } from '../data/gameData';

interface StartScreenProps {
  hasSave: boolean;
  bestScore: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onContinue: () => void;
  onNewGame: () => void;
  onSelectStage: () => void;
  onOpenAchievements: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  hasSave,
  bestScore,
  soundEnabled,
  onToggleSound,
  onContinue,
  onNewGame,
  onSelectStage,
  onOpenAchievements,
}) => {
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div className="relative w-full h-full overflow-y-auto bg-[#120d0a] text-[#f5ebd6]">
      {/* Hero Backdrop with safe fallback */}
      <div className="fixed inset-0 pointer-events-none">
        <img
          src={TITLE_BACKDROP_URL}
          alt="กรุงศรีอยุธยาในยุคสงครามโบราณ"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#120d0a] via-[#120d0a]/70 to-[#120d0a]/45" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-6 py-4 max-w-6xl mx-auto">
        <span className="font-display text-base sm:text-lg font-bold tracking-wider text-[#d4af37] whitespace-nowrap shrink-0">
          OLDER WAR · AYUTTHAYA
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#241913]/95 border border-[#d4af37]/30 hover:border-[#d4af37] text-[#f5ebd6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#d4af37]" />
            <span>คู่มือการเล่น</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
            className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#241913]/95 border border-[#d4af37]/30 hover:border-[#d4af37] text-[#d4af37] transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-88px)] px-6 py-8 text-center max-w-4xl mx-auto">
        <p className="text-xs sm:text-sm tracking-widest text-[#d4af37] font-medium mb-3">
          บันทึกวีรกรรมกอบกู้ราชธานี · TURN-BASED ADVENTURE
        </p>
        <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold text-[#fff7e6] leading-tight text-balance drop-shadow-md">
          INTERACTIVE 2D ADVENTURE
          <span className="block text-[#d4af37] mt-1">OLDER WAR</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm sm:text-base text-[#e6d7bd] leading-relaxed">
          สวมบทบาทขุนศึกแห่งกรุงศรีอยุธยา ฝ่าฟัน 8 สมรภูมิสำคัญ ควบคุมจังหวะการต่อสู้แบบ Turn-Based
          ออกสกิล พิชิตภารกิจ ช่วยเหลือราษฎร สะสมศาสตราวุธ และโค่นราชาศัตรู
        </p>

        {/* Unboxed stats line */}
        <div className="mt-5 flex items-center justify-center gap-3 text-xs sm:text-sm text-[#c4b08e]">
          <span>8 พื้นที่สมรภูมิ</span>
          <span aria-hidden="true">·</span>
          <span>3 ขุนศึกอยุธยา</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-[#d4af37]">คะแนนสูงสุด: {bestScore.toLocaleString()}</span>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 w-full max-w-2xl">
          {hasSave ? (
            <button
              type="button"
              onClick={onContinue}
              className="flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#d4af37] hover:bg-[#e5c150] text-[#1a120b] font-bold text-base shadow-lg transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>เล่นต่อจากที่บันทึกไว้</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onNewGame}
            className={`flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-bold text-base transition-transform active:scale-95 whitespace-nowrap cursor-pointer ${
              hasSave
                ? 'bg-[#241913]/95 border border-[#d4af37]/50 hover:border-[#d4af37] text-[#f5ebd6]'
                : 'bg-[#d4af37] hover:bg-[#e5c150] text-[#1a120b] shadow-lg'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{hasSave ? 'เริ่มการผจญภัยใหม่' : 'เริ่มเกม'}</span>
          </button>

          {hasSave ? (
            <button
              type="button"
              onClick={onSelectStage}
              className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#241913]/95 border border-[#d4af37]/35 hover:border-[#d4af37] text-[#f5ebd6] font-semibold text-sm sm:text-base whitespace-nowrap cursor-pointer"
            >
              <Map className="w-4 h-4 text-[#d4af37]" />
              <span>เลือกด่านล่าสุด</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onOpenAchievements}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#241913]/95 border border-[#d4af37]/35 hover:border-[#d4af37] text-[#f5ebd6] font-semibold text-sm sm:text-base whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#d4af37]" />
            <span>ความสำเร็จ</span>
          </button>
        </div>
      </main>

      {/* Manual / User Guide Modal */}
      {showGuide ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#1b130e] border border-[#d4af37]/40 p-6 text-left shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3 mb-4">
              <h2 className="font-display text-xl font-bold text-[#d4af37]">
                คู่มือการเปิดใช้งานและวิธีเล่น (User Manual)
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-lg hover:bg-[#2c1f17] text-[#c4b08e] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm text-[#e6d7bd] leading-relaxed">
              <div>
                <h3 className="font-bold text-[#fff7e6] mb-1">1. การเปิดใช้งานและการควบคุม</h3>
                <p>
                  เปิดเล่นผ่านเว็บเบราว์เซอร์ที่รองรับ WebGL (Chrome, Edge, Safari, Firefox) ทั้งบนคอมพิวเตอร์ แท็บเล็ต และมือถือ
                  ใช้เมาส์คลิกหรือนิ้วสัมผัสบนปุ่มสกิลด้านล่าง รวมถึงสามารถคลิกที่ตัวศัตรู ชาวบ้าน กล่องไอเทม หรือพื้นสนามในฉาก 3 มิติได้โดยตรง
                </p>
              </div>
              <div>
                <h3 className="font-bold text-[#fff7e6] mb-1">2. ระบบการต่อสู้แบบ Turn-Based และพลังงาน</h3>
                <p>
                  แถบพลังงานมีสูงสุด 10 หน่วย การโจมตีธรรมดาใช้พลังงาน 1 หน่วย สกิลพิเศษใช้ 3–5 หน่วย
                  และสกิลตั้งรับใช้ 0 หน่วยพร้อมฟื้นพลังงาน +4 หน่วย เมื่อจบเทิร์นของคุณ ศัตรูจะผลัดกันเข้าโจมตี
                </p>
              </div>
              <div>
                <h3 className="font-bold text-[#fff7e6] mb-1">3. ภารกิจ ไอเทม และการปลดล็อกด่าน</h3>
                <p>
                  เมื่อเข้าสู่พื้นที่ใหม่ กดรับภารกิจจากหน้าต่างป๊อปอัป เมื่อกำจัดศัตรูครบทั้งหมด (สุ่มสูงสุด 4 ตัวต่อด่าน)
                  เก็บเหรียญทอง อาวุธ เกราะ หรือเสบียงฟื้นพลัง แล้วเดินผ่านประตูเรืองแสงหรือกดปุ่มเดินทางต่อเพื่อไปด่านถัดไปจนถึงปราสาทของราชาศัตรู
                </p>
              </div>
              <div>
                <h3 className="font-bold text-[#fff7e6] mb-1">4. การบันทึกความคืบหน้า</h3>
                <p>
                  ความคืบหน้าทั้งหมด (เลเวล ค่าพลัง ไอเทม เหรียญ ภารกิจ ด่านที่ปลดล็อก และคะแนนสูงสุด)
                  จะถูกบันทึกอัตโนมัติลงใน LocalStorage ของเบราว์เซอร์
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-5 py-2.5 rounded-lg bg-[#d4af37] text-[#1a120b] font-bold text-sm cursor-pointer"
              >
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
