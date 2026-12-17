import React from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Heart,
  RotateCcw,
  Shield,
  Sword,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import {
  AchievementDefinition,
  GameSettings,
  InventoryEntry,
  PlayerStats,
  QuestDefinition,
  QuestProgressState,
} from '../types/game';
import { ACHIEVEMENTS, ITEMS, QUESTS } from '../data/gameData';

/* 1. Quest Accept Pop-up */
export const QuestPopupModal: React.FC<{
  quest: QuestDefinition;
  npcDialogue?: { name: string; dialogue: string } | null;
  onAccept: () => void;
  onClose: () => void;
}> = ({ quest, npcDialogue, onAccept, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#1b130e] border border-[#d4af37]/50 p-6 shadow-2xl text-[#f5ebd6]">
        <div className="text-xs font-semibold text-[#d4af37] mb-1">
          {quest.category === 'main' ? 'ภารกิจหลัก' : 'ภารกิจเสริม'}
        </div>
        <h2 className="font-display text-xl font-bold text-[#fff7e6]">{quest.title}</h2>
        {npcDialogue ? (
          <div className="mt-3 p-3 rounded-xl bg-[#130d09] border border-[#d4af37]/20 text-xs text-[#e6d7bd]">
            <div className="font-bold text-[#34d399] mb-1">{npcDialogue.name}:</div>
            “{npcDialogue.dialogue}”
          </div>
        ) : null}
        <p className="mt-3 text-sm text-[#d9c8ac] leading-relaxed">{quest.description}</p>
        <div className="mt-4 pt-3 border-t border-[#d4af37]/15 text-xs text-[#c4b08e] flex flex-wrap gap-3">
          <span className="font-mono-num text-[#fbbf24]">รางวัล: {quest.rewardGold} ทอง</span>
          <span>·</span>
          <span className="font-mono-num text-[#38bdf8]">+{quest.rewardExp} EXP</span>
          {quest.rewardItemId ? (
            <>
              <span>·</span>
              <span className="text-[#34d399]">{ITEMS[quest.rewardItemId]?.name}</span>
            </>
          ) : null}
        </div>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#261a12] border border-[#d4af37]/25 text-xs sm:text-sm text-[#c4b08e] cursor-pointer"
          >
            ไว้ทีหลัง
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="px-5 py-2.5 rounded-lg bg-[#d4af37] hover:bg-[#e5c150] text-[#1a120b] font-bold text-xs sm:text-sm cursor-pointer"
          >
            รับภารกิจ
          </button>
        </div>
      </div>
    </div>
  );
};

/* 2. Full Quest Log Modal */
export const QuestLogModal: React.FC<{
  quests: Record<string, QuestProgressState>;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onClose: () => void;
}> = ({ quests, onAcceptQuest, onClaimQuest, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[#1b130e] border border-[#d4af37]/40 shadow-2xl text-[#f5ebd6]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#d4af37]/20">
          <h2 className="font-display text-xl font-bold text-[#d4af37]">สมุดบันทึกภารกิจ (Quests)</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-[#2a1d15] cursor-pointer">
            <X className="w-5 h-5 text-[#c4b08e]" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-3">
          {QUESTS.map((q) => {
            const st = quests[q.id] || {
              questId: q.id,
              accepted: false,
              completed: false,
              claimed: false,
              progress: 0,
            };
            return (
              <div
                key={q.id}
                className="p-4 rounded-xl bg-[#130d09] border border-[#d4af37]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={q.category === 'main' ? 'text-[#f59e0b] font-bold' : 'text-[#38bdf8]'}>
                      {q.category === 'main' ? 'ภารกิจหลัก' : 'ภารกิจเสริม'}
                    </span>
                    <span className="text-[#8c7858]">·</span>
                    <span className="font-mono-num text-[#c4b08e]">
                      {Math.min(st.progress, q.targetCount)} / {q.targetCount}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-[#fff7e6] mt-0.5">{q.title}</div>
                  <div className="text-xs text-[#b39f7d] mt-1">{q.description}</div>
                </div>
                <div className="shrink-0">
                  {st.claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10b981]">
                      <CheckCircle2 className="w-4 h-4" /> เสร็จสิ้นแล้ว
                    </span>
                  ) : st.completed ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(q.id)}
                      className="px-4 py-2 rounded-lg bg-[#10b981] text-[#052e16] font-bold text-xs cursor-pointer"
                    >
                      รับรางวัล
                    </button>
                  ) : st.accepted ? (
                    <span className="text-xs text-[#d4af37] font-semibold">กำลังดำเนินการ</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAcceptQuest(q.id)}
                      className="px-4 py-2 rounded-lg bg-[#2a1d15] border border-[#d4af37]/40 hover:border-[#d4af37] text-xs font-semibold text-[#fff7e6] cursor-pointer"
                    >
                      รับภารกิจ
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* 3. Inventory & Equipment Modal */
export const InventoryModal: React.FC<{
  player: PlayerStats;
  inventory: InventoryEntry[];
  onEquipItem: (itemId: string) => void;
  onUseConsumable: (itemId: string) => void;
  onClose: () => void;
}> = ({ player, inventory, onEquipItem, onUseConsumable, onClose }) => {
  const weapon = player.equippedWeaponId ? ITEMS[player.equippedWeaponId] : null;
  const armor = player.equippedArmorId ? ITEMS[player.equippedArmorId] : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#1b130e] border border-[#d4af37]/40 shadow-2xl text-[#f5ebd6]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#d4af37]/20">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-xl font-bold text-[#d4af37]">
              คลังเก็บของและศาสตราวุธ (Inventory)
            </h2>
            <span className="flex items-center gap-1 text-sm font-mono-num text-[#fbbf24]">
              <Coins className="w-4 h-4" />
              {player.gold}
            </span>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-[#2a1d15] cursor-pointer">
            <X className="w-5 h-5 text-[#c4b08e]" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Equipped Slots */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#130d09] border border-[#d4af37]/25">
              <div className="flex items-center gap-2 text-xs text-[#f59e0b] font-semibold mb-1">
                <Sword className="w-4 h-4" />
                <span>ช่องสวมใส่อาวุธ (Weapon Slot)</span>
              </div>
              {weapon ? (
                <div>
                  <div className="font-bold text-sm text-[#fff7e6]">{weapon.name}</div>
                  <div className="text-xs text-[#c4b08e] mt-0.5">{weapon.description}</div>
                </div>
              ) : (
                <div className="text-xs text-[#8c7858]">ยังไม่ได้สวมใส่อาวุธเสริม</div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#130d09] border border-[#d4af37]/25">
              <div className="flex items-center gap-2 text-xs text-[#38bdf8] font-semibold mb-1">
                <Shield className="w-4 h-4" />
                <span>ช่องเครื่องสวมใส่ (Armor Slot)</span>
              </div>
              {armor ? (
                <div>
                  <div className="font-bold text-sm text-[#fff7e6]">{armor.name}</div>
                  <div className="text-xs text-[#c4b08e] mt-0.5">{armor.description}</div>
                </div>
              ) : (
                <div className="text-xs text-[#8c7858]">ยังไม่ได้สวมใส่เกราะป้องกัน</div>
              )}
            </div>
          </div>

          {/* Item List */}
          <div>
            <h3 className="text-sm font-bold text-[#e6d7bd] mb-3">
              รายการไอเทมทั้งหมด ({inventory.filter((e) => e.quantity > 0).length} ชนิด)
            </h3>
            {inventory.filter((e) => e.quantity > 0).length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-[#130d09] border border-[#d4af37]/15 text-sm text-[#a38f6e]">
                คลังเก็บของว่างเปล่า กำจัดศัตรูเพื่อรับเหรียญทอง อาวุธ เกราะ และเสบียงฟื้นพลัง
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {inventory
                  .filter((e) => e.quantity > 0)
                  .map((entry) => {
                    const item = ITEMS[entry.itemId];
                    if (!item) return null;
                    const isEquipped =
                      player.equippedWeaponId === item.id ||
                      player.equippedArmorId === item.id;

                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl bg-[#130d09] border border-[#d4af37]/20 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-bold text-sm truncate"
                              style={{ color: item.colorHex }}
                            >
                              {item.name}
                            </span>
                            <span className="font-mono-num text-xs text-[#c4b08e]">
                              x{entry.quantity}
                            </span>
                          </div>
                          <p className="text-xs text-[#a38f6e] mt-1">{item.description}</p>
                        </div>

                        <div className="shrink-0">
                          {item.category === 'consumable' ? (
                            <button
                              type="button"
                              onClick={() => onUseConsumable(item.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#052e16] font-bold text-xs cursor-pointer"
                            >
                              ใช้งาน
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onEquipItem(item.id)}
                              className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer ${
                                isEquipped
                                  ? 'bg-[#2a1d15] text-[#d4af37] border border-[#d4af37]/40'
                                  : 'bg-[#d4af37] hover:bg-[#e5c150] text-[#1a120b]'
                              }`}
                            >
                              {isEquipped ? 'สวมใส่อยู่' : 'สวมใส่'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 4. Pause & Settings Modal */
export const PauseSettingsModal: React.FC<{
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
  onClose: () => void;
}> = ({ settings, onUpdateSettings, onRestart, onQuitToTitle, onClose }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#1b130e] border border-[#d4af37]/40 p-6 shadow-2xl text-[#f5ebd6]">
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3 mb-4">
          <h2 className="font-display text-xl font-bold text-[#d4af37]">
            หยุดเกมและตั้งค่าระบบ (Settings)
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#2a1d15] cursor-pointer">
            <X className="w-5 h-5 text-[#c4b08e]" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <span>เสียงเอฟเฟกต์ (Sound FX)</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
              }
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                settings.soundEnabled
                  ? 'bg-[#d4af37] text-[#1a120b]'
                  : 'bg-[#2a1d15] text-[#a38f6e]'
              }`}
            >
              {settings.soundEnabled ? 'เปิด' : 'ปิด'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span>ดนตรีประกอบ (Music)</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, musicEnabled: !settings.musicEnabled })
              }
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                settings.musicEnabled
                  ? 'bg-[#d4af37] text-[#1a120b]'
                  : 'bg-[#2a1d15] text-[#a38f6e]'
              }`}
            >
              {settings.musicEnabled ? 'เปิด' : 'ปิด'}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-[#c4b08e] mb-1.5">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" /> ระดับเสียง
              </span>
              <span className="font-mono-num">{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              onChange={(e) =>
                onUpdateSettings({ ...settings, volume: Number(e.target.value) / 100 })
              }
              className="w-full accent-[#d4af37] cursor-pointer"
            />
          </div>

          <div>
            <div className="text-xs text-[#c4b08e] mb-2">ระบบกลางวัน / กลางคืน</div>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'day', 'night'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, dayNightMode: mode })}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    settings.dayNightMode === mode
                      ? 'bg-[#d4af37] text-[#1a120b]'
                      : 'bg-[#130d09] border border-[#d4af37]/20 text-[#c4b08e]'
                  }`}
                >
                  {mode === 'auto' ? 'หมุนเวียน' : mode === 'day' ? 'กลางวัน' : 'กลางคืน'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#c4b08e] mb-2">คุณภาพกราฟิก 3 มิติ</div>
            <div className="grid grid-cols-2 gap-2">
              {(['high', 'balanced'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, graphicsQuality: q })}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    settings.graphicsQuality === q
                      ? 'bg-[#d4af37] text-[#1a120b]'
                      : 'bg-[#130d09] border border-[#d4af37]/20 text-[#c4b08e]'
                  }`}
                >
                  {q === 'high' ? 'สูง (เงาเต็ม)' : 'สมดุล'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#d4af37]/20 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#d4af37] text-[#1a120b] font-bold text-sm cursor-pointer"
          >
            เล่นต่อ
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="py-2.5 rounded-xl bg-[#2a1d15] border border-[#d4af37]/30 text-xs font-bold text-[#fff7e6] cursor-pointer"
            >
              เริ่มเกมใหม่
            </button>
            <button
              type="button"
              onClick={onQuitToTitle}
              className="py-2.5 rounded-xl bg-[#2a1d15] border border-[#d4af37]/30 text-xs font-bold text-[#c4b08e] cursor-pointer"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 5. Achievements Modal */
export const AchievementsModal: React.FC<{
  unlockedIds: string[];
  bestScore: number;
  onClose: () => void;
}> = ({ unlockedIds, bestScore, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl bg-[#1b130e] border border-[#d4af37]/40 shadow-2xl text-[#f5ebd6]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#d4af37]/20">
          <div>
            <h2 className="font-display text-xl font-bold text-[#d4af37]">
              ความสำเร็จและคะแนนสูงสุด
            </h2>
            <p className="text-xs text-[#c4b08e] font-mono-num">
              Best Score: {bestScore.toLocaleString()} · ปลดล็อก {unlockedIds.length}/{ACHIEVEMENTS.length}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-[#2a1d15] cursor-pointer">
            <X className="w-5 h-5 text-[#c4b08e]" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-3">
          {ACHIEVEMENTS.map((ach: AchievementDefinition) => {
            const unlocked = unlockedIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                  unlocked
                    ? 'bg-[#261c12] border-[#d4af37]/50'
                    : 'bg-[#130d09] border-[#d4af37]/15 opacity-55'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      unlocked ? 'bg-[#d4af37] text-[#1a120b]' : 'bg-[#241913] text-[#8c7858]'
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-[#fff7e6]">{ach.title}</div>
                    <div className="text-xs text-[#b39f7d]">{ach.description}</div>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#fbbf24] shrink-0">
                  +{ach.points}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* 6. Victory & Game Over Screen */
export const EndGameModal: React.FC<{
  type: 'VICTORY' | 'GAME_OVER';
  player: PlayerStats;
  bestScore: number;
  onRestart: () => void;
  onQuitToTitle: () => void;
}> = ({ type, player, bestScore, onRestart, onQuitToTitle }) => {
  const isVictory = type === 'VICTORY';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#1b130e] border border-[#d4af37]/50 p-7 text-center shadow-2xl text-[#f5ebd6]">
        <div
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${
            isVictory ? 'bg-[#d4af37] text-[#1a120b]' : 'bg-[#7f1d1d] text-[#fecaca]'
          }`}
        >
          {isVictory ? <Trophy className="w-9 h-9" /> : <Heart className="w-9 h-9" />}
        </div>

        <h1 className="font-display text-3xl font-extrabold text-[#fff7e6]">
          {isVictory ? 'ชัยชนะแห่งกรุงศรีอยุธยา!' : 'พ่ายแพ้ในสมรภูมิ'}
        </h1>
        <p className="mt-2 text-sm text-[#c4b08e]">
          {isVictory
            ? 'ท่านได้ปราบราชาศัตรูในปราสาทหลวงและกอบกู้แผ่นดินอยุธยาสำเร็จ!'
            : 'พลังชีวิตของท่านหมดลง จงลุกขึ้นสู้ใหม่อีกครั้งเพื่อปกป้องราชธานี'}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-6 text-left">
          <div className="p-3.5 rounded-xl bg-[#130d09] border border-[#d4af37]/20">
            <div className="text-xs text-[#a38f6e]">คะแนนรวมรอบนี้</div>
            <div className="font-mono-num text-xl font-bold text-[#fbbf24]">
              {player.score.toLocaleString()}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#130d09] border border-[#d4af37]/20">
            <div className="text-xs text-[#a38f6e]">คะแนนสูงสุด</div>
            <div className="font-mono-num text-xl font-bold text-[#fff7e6]">
              {Math.max(bestScore, player.score).toLocaleString()}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#130d09] border border-[#d4af37]/20">
            <div className="text-xs text-[#a38f6e]">เลเวล / ศัตรูที่ปราบ</div>
            <div className="font-mono-num text-base font-bold text-[#38bdf8]">
              Lv.{player.level} · {player.enemiesDefeated} นาย
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#130d09] border border-[#d4af37]/20">
            <div className="text-xs text-[#a38f6e]">ภารกิจ / เหรียญทอง</div>
            <div className="font-mono-num text-base font-bold text-[#34d399]">
              {player.questsCompleted} ภารกิจ · {player.gold} ทอง
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#d4af37] hover:bg-[#e5c150] text-[#1a120b] font-bold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>เล่นใหม่อีกครั้ง</span>
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="flex-1 py-3 rounded-xl bg-[#2a1d15] border border-[#d4af37]/30 hover:border-[#d4af37] text-[#f5ebd6] font-bold text-sm cursor-pointer"
          >
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    </div>
  );
};
