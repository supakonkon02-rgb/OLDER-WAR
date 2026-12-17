import React from 'react';
import { Shield } from 'lucide-react';

interface LoadingScreenProps {
  progress: number;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#120d0a] px-6 text-[#f5ebd6]">
      <div className="flex flex-col items-center max-w-md w-full text-center">
        <div className="w-16 h-16 rounded-xl bg-[#241913] border border-[#d4af37]/40 flex items-center justify-center mb-6 shadow-lg">
          <Shield className="w-8 h-8 text-[#d4af37]" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f5ebd6] text-balance">
          INTERACTIVE 2D ADVENTURE – OLDER WAR
        </h1>
        <p className="mt-2 text-sm text-[#c4b08e]">
          กำลังจัดเตรียมสมรภูมิกรุงศรีอยุธยาและระบบกราฟิก WebGL...
        </p>

        <div className="w-full h-2.5 bg-[#241913] border border-[#d4af37]/30 rounded-full overflow-hidden mt-8">
          <div
            className="h-full bg-[#d4af37] transition-all duration-200"
            style={{ width: `${Math.min(100, Math.max(8, progress))}%` }}
          />
        </div>
        <div className="mt-3 text-xs text-[#c4b08e] font-mono-num">
          {Math.round(progress)}%
        </div>
      </div>
    </div>
  );
};
