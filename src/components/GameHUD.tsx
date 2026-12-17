import React, { useState } from 'react';
import {
  ArrowRight,
  Backpack,
  ChevronDown,
  ChevronUp,
  Coins,
  Footprints,
  Heart,
  Moon,
  Pause,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Sword,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  ActiveEnemy,
  DamagePopup,
  HeroDefinition,
  HeroSkill,
  InventoryEntry,
  MiniMapEntity,
  PlayerStats,
  QuestProgressState,
  ScreenMarker,
  TurnPhase,
  ZoneConfig,
} from '../types/game';
import { ITEMS, QUESTS } from '../data/gameData';

interface GameHUDProps {
  hero: HeroDefinition;
  zone: ZoneConfig;
  player: PlayerStats;
  inventory: InventoryEntry[];
  enemies: ActiveEnemy[];
  targetedEnemyUid: string | null;
  turnPhase: TurnPhase;
  isNight: boolean;
  markers: ScreenMarker[];
  minimapEntities: MiniMapEntity[];
  damagePopups: DamagePopup[];
  quests: Record<string, QuestProgressState>;
  toastMessage: { text: string; kind: 'info' | 'success' | 'warning' | 'error' } | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onUseSkill: (skill: HeroSkill) => void;
  onQuickHeal: () => void;
  onWalkStep: () => void;
  onAdvanceZone: () => void;
  onOpenInventory: () => void;
  onOpenQuests: () => void;
  onOpenPause: () => void;
  onOpenAchievements: () => void;
  onSelectEnemy: (uid: string) => void;
  onInteractNpc: () => void;
  onCollectLoot: (uid: string) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hero,
  zone,
  player,
  inventory,
  enemies,
  targetedEnemyUid,
  turnPhase,
  isNight,
  markers,
  minimapEntities,
  damagePopups,
  quests,
  toastMessage,
  soundEnabled,
  onToggleSound,
  onUseSkill,
  onQuickHeal,
  onWalkStep,
  onAdvanceZone,
  onOpenInventory,
  onOpenQuests,
  onOpenPause,
  onOpenAchievements,
  onSelectEnemy,
  onInteractNpc,
  onCollectLoot,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [questTrackerOpen, setQuestTrackerOpen] = useState(true);

  const totalItemsCount = inventory.reduce((sum, entry) => sum + entry.quantity, 0);
  const firstConsumable = inventory.find(
    (entry) => entry.quantity > 0 && ITEMS[entry.itemId]?.category === 'consumable',
  );
  const activeQuests = QUESTS.filter((q) => {
    const st = quests[q.id];
    return st?.accepted && !st?.claimed;
  }).slice(0, 3);

  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const expPct = Math.max(0, Math.min(100, (player.exp / player.expToNext) * 100));
  const aliveEnemies = enemies.filter((e) => e.alive);
  const canAct = turnPhase === 'PLAYER_TURN';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* 3D World Projected Markers (Enemies HP / NPC / Loot / Portal) */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {markers.map((m) => {
          if (!m.visible) return null;
          if (m.kind === 'enemy' && m.hp !== undefined && m.maxHp) {
            const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectEnemy(m.id)}
                style={{
                  left: `${m.screenX}px`,
                  top: `${m.screenY}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                className={`pointer-events-auto absolute px-2.5 py-1 rounded-lg border text-center transition-transform cursor-pointer ${
                  m.isTargeted
                    ? 'bg-[#2a1912]/95 border-[#f59e0b] scale-105 shadow-lg'
                    : 'bg-[#17110d]/90 border-[#d4af37]/30 hover:border-[#d4af37]'
                }`}
              >
                <div className="text-[11px] font-semibold text-[#fff7e6] whitespace-nowrap">
                  {m.label}
                  {m.sublabel ? (
                    <span className="ml-1.5 text-[#38bdf8]">({m.sublabel})</span>
                  ) : null}
                </div>
                <div className="w-24 h-1.5 bg-[#0e0907] rounded-full overflow-hidden mt-1 mx-auto">
                  <div
                    className="h-full bg-[#dc2626] transition-all duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[10px] font-mono-num text-[#e6d7bd] mt-0.5">
                  {m.hp}/{m.maxHp}
                </div>
              </button>
            );
          }

          if (m.kind === 'npc') {
            return (
              <button
                key={m.id}
                type="button"
                onClick={onInteractNpc}
                style={{
                  left: `${m.screenX}px`,
                  top: `${m.screenY}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="pointer-events-auto absolute px-2.5 py-1 rounded-lg bg-[#14291f]/95 border border-[#10b981]/60 text-[11px] font-semibold text-[#ecfdf5] shadow cursor-pointer whitespace-nowrap"
              >
                {m.label} · {m.sublabel}
              </button>
            );
          }

          if (m.kind === 'loot') {
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onCollectLoot(m.id)}
                style={{
                  left: `${m.screenX}px`,
                  top: `${m.screenY}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="pointer-events-auto absolute px-2.5 py-1 rounded-lg bg-[#292010]/95 border border-[#fbbf24]/70 text-[11px] font-semibold text-[#fef3c7] shadow cursor-pointer whitespace-nowrap"
              >
                เก็บ {m.label}
              </button>
            );
          }

          if (m.kind === 'portal') {
            return (
              <button
                key={m.id}
                type="button"
                onClick={onAdvanceZone}
                style={{
                  left: `${m.screenX}px`,
                  top: `${m.screenY}px`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="pointer-events-auto absolute px-3 py-1.5 rounded-lg bg-[#d4af37] text-[#1a120b] font-bold text-xs shadow-lg cursor-pointer whitespace-nowrap"
              >
                {m.label} →
              </button>
            );
          }
          return null;
        })}

        {/* Floating Damage & Heal Popups */}
        {damagePopups.map((p) => {
          const colorClass =
            p.kind === 'crit'
              ? 'text-[#fbbf24] text-xl font-extrabold'
              : p.kind === 'damage'
              ? 'text-[#f87171] text-base font-bold'
              : p.kind === 'heal'
              ? 'text-[#34d399] text-base font-bold'
              : p.kind === 'gold'
              ? 'text-[#fbbf24] text-sm font-bold'
              : p.kind === 'block'
              ? 'text-[#38bdf8] text-sm font-bold'
              : 'text-[#e2e8f0] text-sm font-semibold';
          return (
            <div
              key={p.id}
              style={{ left: `${p.screenX}px`, top: `${p.screenY}px` }}
              className={`animate-damage-float absolute font-mono-num drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] whitespace-nowrap ${colorClass}`}
            >
              {p.text}
            </div>
          );
        })}
      </div>

      {/* TOP HUD BAR */}
      <div className="relative z-20 p-3 sm:p-4 flex flex-wrap items-start justify-between gap-3">
        {/* Left: Player Vitals, Level, Energy, Gold, Items */}
        <div className="pointer-events-auto flex flex-col gap-2 bg-[#16100c]/95 border border-[#d4af37]/30 rounded-xl p-3 shadow-lg min-w-[260px] max-w-[360px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={hero.portraitUrl}
                alt={hero.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover border border-[#d4af37]/50 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#fff7e6] truncate">{hero.name}</div>
                <div className="text-[11px] text-[#c4b08e] font-mono-num">
                  Lv.{player.level} · EXP {player.exp}/{player.expToNext}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono-num shrink-0">
              <span className="flex items-center gap-1 text-[#fbbf24]">
                <Coins className="w-3.5 h-3.5" />
                {player.gold}
              </span>
              <span className="flex items-center gap-1 text-[#e6d7bd]">
                <Backpack className="w-3.5 h-3.5 text-[#d4af37]" />
                {totalItemsCount}
              </span>
            </div>
          </div>

          {/* HP Bar */}
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="flex items-center gap-1 text-[#f87171] font-semibold">
                <Heart className="w-3 h-3 fill-current" />
                พลังชีวิต (HP)
              </span>
              <span className="font-mono-num text-[#fff7e6]">
                {player.hp} / {player.maxHp}
              </span>
            </div>
            <div className="w-full h-2 bg-[#0d0907] rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#dc2626] transition-all duration-200"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* 10-Unit Energy Bar */}
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="flex items-center gap-1 text-[#38bdf8] font-semibold">
                <Zap className="w-3 h-3 fill-current" />
                พลังงาน (Energy)
              </span>
              <span className="font-mono-num text-[#bae6fd]">
                {player.energy} / {player.maxEnergy}
              </span>
            </div>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: player.maxEnergy }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-2 rounded-sm transition-colors ${
                    idx < player.energy ? 'bg-[#38bdf8]' : 'bg-[#0d0907] border border-white/10'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* EXP slim progress */}
          <div className="w-full h-1 bg-[#0d0907] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#d4af37] transition-all duration-300"
              style={{ width: `${expPct}%` }}
            />
          </div>
        </div>

        {/* Center Toast Banner */}
        {toastMessage ? (
          <div
            className={`pointer-events-auto px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold shadow-lg max-w-md text-center ${
              toastMessage.kind === 'success'
                ? 'bg-[#122b20]/95 border-[#10b981] text-[#ecfdf5]'
                : toastMessage.kind === 'warning'
                ? 'bg-[#2e2010]/95 border-[#f59e0b] text-[#fef3c7]'
                : toastMessage.kind === 'error'
                ? 'bg-[#331414]/95 border-[#ef4444] text-[#fee2e2]'
                : 'bg-[#1a130e]/95 border-[#d4af37]/60 text-[#fff7e6]'
            }`}
          >
            {toastMessage.text}
          </div>
        ) : null}

        {/* Right: Zone Info, MiniMap & Action Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 bg-[#16100c]/95 border border-[#d4af37]/30 rounded-xl px-3 py-2 shadow-lg">
            <div className="text-right mr-1">
              <div className="text-xs font-bold text-[#fff7e6]">
                ด่าน {zone.index + 1}/8 · {zone.name}
              </div>
              <div className="flex items-center justify-end gap-1.5 text-[11px] text-[#c4b08e]">
                {isNight ? (
                  <>
                    <Moon className="w-3 h-3 text-[#93c5fd]" />
                    <span>กลางคืน</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3 h-3 text-[#fbbf24]" />
                    <span>กลางวัน</span>
                  </>
                )}
                <span>·</span>
                <span>ศัตรูคงเหลือ {aliveEnemies.length}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenInventory}
              title="คลังไอเทม"
              className="w-9 h-9 rounded-lg bg-[#241913] border border-[#d4af37]/25 hover:border-[#d4af37] flex items-center justify-center text-[#d4af37] cursor-pointer"
            >
              <Backpack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenQuests}
              title="ภารกิจ"
              className="w-9 h-9 rounded-lg bg-[#241913] border border-[#d4af37]/25 hover:border-[#d4af37] flex items-center justify-center text-[#d4af37] cursor-pointer"
            >
              <ScrollText className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              title="ความสำเร็จ"
              className="w-9 h-9 rounded-lg bg-[#241913] border border-[#d4af37]/25 hover:border-[#d4af37] flex items-center justify-center text-[#d4af37] cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
              className="w-9 h-9 rounded-lg bg-[#241913] border border-[#d4af37]/25 hover:border-[#d4af37] flex items-center justify-center text-[#d4af37] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenPause}
              title="ตั้งค่า / หยุดเกม"
              className="w-9 h-9 rounded-lg bg-[#241913] border border-[#d4af37]/25 hover:border-[#d4af37] flex items-center justify-center text-[#f5ebd6] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {/* Mini Map */}
          <div className="bg-[#16100c]/95 border border-[#d4af37]/30 rounded-xl p-2 shadow-lg w-48">
            <div className="flex items-center justify-between text-[10px] text-[#c4b08e] mb-1">
              <span>แผนที่ย่อ (Mini Map)</span>
              <span>{zone.englishName.split(' ')[0]}</span>
            </div>
            <div className="relative w-full h-12 bg-[#0e0a07] rounded border border-[#d4af37]/20 overflow-hidden">
              {/* Tactical center lane line */}
              <div className="absolute inset-x-0 top-1/2 h-px bg-[#d4af37]/20" />
              {minimapEntities.map((ent) => {
                // Map x in [-11, 15] -> 5%..95%, z in [-5, 5] -> 10%..90%
                const leftPct = Math.max(4, Math.min(96, ((ent.x + 11) / 26) * 100));
                const topPct = Math.max(10, Math.min(90, ((ent.z + 5) / 10) * 100));
                const dotColor =
                  ent.kind === 'player'
                    ? 'bg-[#38bdf8] w-2.5 h-2.5 ring-2 ring-white/50'
                    : ent.kind === 'enemy'
                    ? 'bg-[#ef4444] w-2 h-2'
                    : ent.kind === 'npc'
                    ? 'bg-[#10b981] w-2 h-2'
                    : ent.kind === 'portal'
                    ? 'bg-[#fbbf24] w-2.5 h-2.5'
                    : 'bg-[#facc15] w-1.5 h-1.5';
                return (
                  <div
                    key={ent.id}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute rounded-full ${dotColor}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Collapsible Compact Quest Tracker */}
          <div className="bg-[#16100c]/95 border border-[#d4af37]/25 rounded-xl px-3 py-2 shadow-lg w-56 hidden sm:block">
            <button
              type="button"
              onClick={() => setQuestTrackerOpen((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-[#d4af37] cursor-pointer"
            >
              <span>ภารกิจที่ติดตาม ({activeQuests.length})</span>
              {questTrackerOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
            {questTrackerOpen ? (
              <div className="mt-2 space-y-1.5">
                {activeQuests.length === 0 ? (
                  <div className="text-[11px] text-[#a38f6e]">
                    เปิดหน้าต่างภารกิจเพื่อดูรายการทั้งหมด
                  </div>
                ) : (
                  activeQuests.map((q) => {
                    const st = quests[q.id];
                    return (
                      <div key={q.id} className="text-[11px] leading-snug">
                        <div className="flex items-center justify-between gap-2 text-[#f5ebd6]">
                          <span className="truncate">{q.title}</span>
                          <span className="font-mono-num text-[#d4af37] shrink-0">
                            {Math.min(st.progress, q.targetCount)}/{q.targetCount}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* BOTTOM TACTICAL CONTROL DOCK */}
      <div className="relative z-20 flex flex-col items-center pb-3 sm:pb-4 px-3">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-lg bg-[#16100c]/95 border border-b-0 border-[#d4af37]/30 text-[11px] font-medium text-[#c4b08e] hover:text-[#fff7e6] flex items-center gap-1 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>แสดงแผงสกิล</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>ซ่อนแผงสกิล</span>
            </>
          )}
        </button>

        {!dockCollapsed ? (
          <div className="pointer-events-auto w-full max-w-4xl bg-[#16100c]/95 border border-[#d4af37]/35 rounded-2xl p-2.5 sm:p-3 shadow-2xl">
            {/* Turn status & quick info row */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 mb-2 border-b border-[#d4af37]/15 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`font-bold ${
                    turnPhase === 'PLAYER_TURN'
                      ? 'text-[#34d399]'
                      : turnPhase === 'ZONE_CLEAR'
                      ? 'text-[#fbbf24]'
                      : 'text-[#f87171]'
                  }`}
                >
                  {turnPhase === 'PLAYER_TURN'
                    ? 'เทิร์นของคุณ · เลือกสกิลหรือคลิกศัตรู'
                    : turnPhase === 'ENEMY_TURN'
                    ? 'เทิร์นศัตรู · กำลังโจมตี...'
                    : turnPhase === 'ZONE_CLEAR'
                    ? 'เคลียร์ศัตรูครบแล้ว · พร้อมเดินหน้าต่อ!'
                    : 'กำลังออกท่าทาง...'}
                </span>
                {player.guarding ? (
                  <span className="text-[#38bdf8]">· ตั้งรับ</span>
                ) : null}
                {player.evading ? (
                  <span className="text-[#10b981]">· หลบหลีก</span>
                ) : null}
              </div>

              <div className="text-[#c4b08e] truncate max-w-xs">
                {aliveEnemies.length > 0
                  ? `เป้าหมาย: ${
                      aliveEnemies.find((e) => e.uid === targetedEnemyUid)?.name ||
                      aliveEnemies[0].name
                    }`
                  : 'ไม่พบศัตรูในพื้นที่'}
              </div>
            </div>

            {/* Skill & Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {turnPhase === 'ZONE_CLEAR' ? (
                <>
                  <button
                    type="button"
                    onClick={onWalkStep}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#241913] border border-[#d4af37]/30 hover:border-[#d4af37] text-xs sm:text-sm font-semibold text-[#f5ebd6] cursor-pointer min-h-[44px]"
                  >
                    <Footprints className="w-4 h-4 text-[#d4af37]" />
                    <span>เดินสำรวจ</span>
                  </button>
                  <button
                    type="button"
                    onClick={onAdvanceZone}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#d4af37] hover:bg-[#e5c150] text-[#1a120b] font-bold text-sm sm:text-base shadow-lg cursor-pointer min-h-[44px]"
                  >
                    <span>
                      {zone.index >= 7 ? 'ประกาศชัยชนะ!' : 'เดินทางสู่ด่านถัดไป'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                hero.skills.map((skill) => {
                  const enoughEnergy = player.energy >= skill.energyCost;
                  const disabled = !canAct || !enoughEnergy;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => onUseSkill(skill)}
                      title={skill.description}
                      className={`flex flex-col items-start justify-between px-3 py-2 rounded-xl border text-left transition-all min-w-[118px] sm:min-w-[138px] min-h-[52px] ${
                        disabled
                          ? 'bg-[#120d0a] border-white/10 opacity-45 cursor-not-allowed'
                          : 'bg-[#251a13] border-[#d4af37]/35 hover:border-[#d4af37] hover:bg-[#302219] active:scale-95 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-[#fff7e6] whitespace-nowrap">
                          {skill.type === 'guard' ? (
                            <Shield className="w-3.5 h-3.5 text-[#38bdf8]" />
                          ) : skill.type === 'evade' ? (
                            <Footprints className="w-3.5 h-3.5 text-[#10b981]" />
                          ) : skill.isAoe ? (
                            <Sparkles className="w-3.5 h-3.5 text-[#ef4444]" />
                          ) : (
                            <Sword className="w-3.5 h-3.5 text-[#f59e0b]" />
                          )}
                          {skill.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between w-full mt-1 text-[11px] font-mono-num">
                        <span className={skill.energyCost > 0 ? 'text-[#38bdf8]' : 'text-[#34d399]'}>
                          {skill.energyCost > 0
                            ? `ใช้ ${skill.energyCost} พลัง`
                            : `+${skill.energyGain} พลัง`}
                        </span>
                        {skill.damageMultiplier > 0 ? (
                          <span className="text-[#c4b08e]">x{skill.damageMultiplier}</span>
                        ) : null}
                      </div>
                    </button>
                  );
                })
              )}

              {/* Quick Heal Consumable Button */}
              {firstConsumable ? (
                <button
                  type="button"
                  disabled={!canAct}
                  onClick={onQuickHeal}
                  className={`flex flex-col items-start justify-between px-3 py-2 rounded-xl border text-left min-w-[115px] min-h-[52px] ${
                    canAct
                      ? 'bg-[#12291e] border-[#10b981]/50 hover:border-[#10b981] cursor-pointer'
                      : 'bg-[#120d0a] border-white/10 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <span className="text-xs font-bold text-[#ecfdf5] whitespace-nowrap">
                    {ITEMS[firstConsumable.itemId].name}
                  </span>
                  <span className="text-[11px] font-mono-num text-[#6ee7b7] mt-1">
                    ใช้ฟื้นฟู (x{firstConsumable.quantity})
                  </span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
