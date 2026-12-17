import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveEnemy,
  DamagePopup,
  GameSettings,
  HeroDefinition,
  HeroId,
  HeroSkill,
  InventoryEntry,
  LootDropInstance,
  MiniMapEntity,
  PlayerStats,
  QuestDefinition,
  QuestProgressState,
  SaveGameData,
  ScreenMarker,
  ScreenState,
  TurnPhase,
} from './types/game';
import {
  ACHIEVEMENTS,
  BEST_SCORE_STORAGE_KEY,
  ENEMY_DEFINITIONS,
  HEROES,
  ITEMS,
  QUESTS,
  SAVE_STORAGE_KEY,
  ZONES,
} from './data/gameData';
import { soundEngine } from './audio/soundEngine';
import { GameEngine } from './three/GameEngine';
import { LoadingScreen } from './components/LoadingScreen';
import { StartScreen } from './components/StartScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { StageSelectScreen } from './components/StageSelectScreen';
import { GameHUD } from './components/GameHUD';
import {
  AchievementsModal,
  EndGameModal,
  InventoryModal,
  PauseSettingsModal,
  QuestLogModal,
  QuestPopupModal,
} from './components/GameModals';

function buildInitialQuests(): Record<string, QuestProgressState> {
  const map: Record<string, QuestProgressState> = {};
  for (const q of QUESTS) {
    map[q.id] = {
      questId: q.id,
      accepted: q.id === 'q_main_village',
      completed: false,
      claimed: false,
      progress: 0,
    };
  }
  return map;
}

function createInitialPlayer(hero: HeroDefinition): PlayerStats {
  return {
    level: 1,
    exp: 0,
    expToNext: 100,
    hp: hero.baseHp,
    maxHp: hero.baseHp,
    energy: 10,
    maxEnergy: 10,
    gold: 25,
    score: 0,
    enemiesDefeated: 0,
    npcsRescued: 0,
    questsCompleted: 0,
    equippedWeaponId: null,
    equippedArmorId: null,
    guarding: false,
    evading: false,
  };
}

function spawnZoneEnemies(zoneIndex: number): ActiveEnemy[] {
  const zone = ZONES[zoneIndex];
  const list: ActiveEnemy[] = [];
  const laneSlots: [number, number][] = [
    [3.6, -2.0],
    [5.4, 1.8],
    [7.2, -1.2],
    [8.8, 2.1],
  ];

  if (zone.id === 'castle') {
    const bossDef = ENEMY_DEFINITIONS.enemy_king;
    list.push({
      uid: `enemy_boss_${Date.now()}`,
      archetype: 'enemy_king',
      name: bossDef.name,
      maxHp: bossDef.maxHp,
      hp: bossDef.maxHp,
      atk: bossDef.atk,
      def: bossDef.def,
      expReward: bossDef.expReward,
      goldMin: bossDef.goldMin,
      goldMax: bossDef.goldMax,
      stunned: false,
      isBoss: true,
      slotIndex: 0,
      worldX: 7.8,
      worldZ: 0,
      alive: true,
    });
    const guardCount = Math.floor(Math.random() * 3) + 1; // 1..3 guards => max 4 total
    for (let i = 0; i < guardCount; i++) {
      const arch = zone.enemyPool[Math.floor(Math.random() * zone.enemyPool.length)];
      const def = ENEMY_DEFINITIONS[arch];
      const [wx, wz] = laneSlots[i + 1];
      list.push({
        uid: `enemy_${zoneIndex}_${i}_${Date.now()}`,
        archetype: arch,
        name: def.name,
        maxHp: def.maxHp,
        hp: def.maxHp,
        atk: def.atk,
        def: def.def,
        expReward: def.expReward,
        goldMin: def.goldMin,
        goldMax: def.goldMax,
        stunned: false,
        slotIndex: i + 1,
        worldX: wx,
        worldZ: wz,
        alive: true,
      });
    }
    return list;
  }

  const maxCap = Math.min(4, zone.maxEnemies);
  const count =
    zone.minEnemies + Math.floor(Math.random() * (maxCap - zone.minEnemies + 1));

  for (let i = 0; i < count; i++) {
    const arch = zone.enemyPool[Math.floor(Math.random() * zone.enemyPool.length)];
    const def = ENEMY_DEFINITIONS[arch];
    const scaleMult = 1 + zoneIndex * 0.08;
    const hp = Math.round(def.maxHp * scaleMult);
    const [wx, wz] = laneSlots[i % laneSlots.length];
    list.push({
      uid: `enemy_${zoneIndex}_${i}_${Date.now()}`,
      archetype: arch,
      name: def.name,
      maxHp: hp,
      hp,
      atk: Math.round(def.atk * scaleMult),
      def: def.def,
      expReward: Math.round(def.expReward * scaleMult),
      goldMin: def.goldMin,
      goldMax: def.goldMax,
      stunned: false,
      slotIndex: i,
      worldX: wx + (Math.random() - 0.5) * 0.8,
      worldZ: wz + (Math.random() - 0.5) * 0.5,
      alive: true,
    });
  }
  return list;
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('LOADING');
  const [loadProgress, setLoadProgress] = useState(12);

  // Core Persistent Game State
  const [heroId, setHeroId] = useState<HeroId>('swordsman');
  const [currentZoneIndex, setCurrentZoneIndex] = useState(0);
  const [unlockedZoneIndex, setUnlockedZoneIndex] = useState(0);
  const [player, setPlayer] = useState<PlayerStats>(() => createInitialPlayer(HEROES[0]));
  const [inventory, setInventory] = useState<InventoryEntry[]>([
    { itemId: 'herbal_potion', quantity: 2 },
    { itemId: 'mango_rice', quantity: 1 },
  ]);
  const [quests, setQuests] = useState<Record<string, QuestProgressState>>(buildInitialQuests);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>([]);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_SCORE_STORAGE_KEY) || '0');
    } catch {
      return 0;
    }
  });
  const [hasSave, setHasSave] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(SAVE_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  // Live Battle & Zone State
  const [enemies, setEnemies] = useState<ActiveEnemy[]>([]);
  const [targetedEnemyUid, setTargetedEnemyUid] = useState<string | null>(null);
  const [lootDrops, setLootDrops] = useState<LootDropInstance[]>([]);
  const [npcRescued, setNpcRescued] = useState(false);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('PLAYER_TURN');
  const [isNight, setIsNight] = useState(false);
  const [markers, setMarkers] = useState<ScreenMarker[]>([]);
  const [minimapEntities, setMinimapEntities] = useState<MiniMapEntity[]>([]);
  const [damagePopups, setDamagePopups] = useState<DamagePopup[]>([]);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    kind: 'info' | 'success' | 'warning' | 'error';
  } | null>(null);

  // Modals
  const [questPopup, setQuestPopup] = useState<{
    quest: QuestDefinition;
    npcDialogue?: { name: string; dialogue: string } | null;
  } | null>(null);
  const [showQuestLog, setShowQuestLog] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showPause, setShowPause] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);

  const [settings, setSettings] = useState<GameSettings>({
    soundEnabled: true,
    musicEnabled: true,
    volume: 0.55,
    dayNightMode: 'auto',
    graphicsQuality: 'high',
  });

  // Refs for WebGL canvas & non-stale callbacks
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef({
    heroId,
    currentZoneIndex,
    player,
    enemies,
    targetedEnemyUid,
    lootDrops,
    npcRescued,
    turnPhase,
    quests,
    unlockedAchievements,
  });

  stateRef.current = {
    heroId,
    currentZoneIndex,
    player,
    enemies,
    targetedEnemyUid,
    lootDrops,
    npcRescued,
    turnPhase,
    quests,
    unlockedAchievements,
  };

  const activeHero = HEROES.find((h) => h.id === heroId) || HEROES[0];
  const activeZone = ZONES[currentZoneIndex] || ZONES[0];

  // Loading Screen simulation & asset warm-up
  useEffect(() => {
    if (screen !== 'LOADING') return;
    let pct = 15;
    const timer = window.setInterval(() => {
      pct += 24;
      setLoadProgress(Math.min(100, pct));
      if (pct >= 100) {
        clearInterval(timer);
        setTimeout(() => setScreen('START'), 220);
      }
    }, 120);
    return () => clearInterval(timer);
  }, [screen]);

  const showToast = useCallback(
    (text: string, kind: 'info' | 'success' | 'warning' | 'error' = 'info') => {
      setToastMessage({ text, kind });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null);
      }, 3400);
    },
    [],
  );

  const spawnPopup = useCallback(
    (
      text: string,
      kind: DamagePopup['kind'],
      screenX: number,
      screenY: number,
    ) => {
      const id = `pop_${Date.now()}_${Math.random()}`;
      setDamagePopups((prev) => [...prev.slice(-10), { id, text, kind, screenX, screenY }]);
      window.setTimeout(() => {
        setDamagePopups((prev) => prev.filter((p) => p.id !== id));
      }, 1150);
    },
    [],
  );

  const getWeaponTier = useCallback((weaponId: string | null) => {
    if (weaponId === 'royal_sword') return 2;
    if (weaponId === 'commander_halberd') return 1;
    return 0;
  }, []);

  const getComputedStats = useCallback(
    (p: PlayerStats, h: HeroDefinition) => {
      const weapon = p.equippedWeaponId ? ITEMS[p.equippedWeaponId] : null;
      const armor = p.equippedArmorId ? ITEMS[p.equippedArmorId] : null;
      const levelAtk = (p.level - 1) * 4;
      const levelDef = (p.level - 1) * 2;
      return {
        atk: h.baseAtk + levelAtk + (weapon?.atkBonus || 0),
        def: h.baseDef + levelDef + (armor?.defBonus || 0),
        crit: h.critChance,
      };
    },
    [],
  );

  const saveProgress = useCallback(
    (
      nextPlayer: PlayerStats,
      nextInv: InventoryEntry[],
      nextQuests: Record<string, QuestProgressState>,
      nextUnlockedZone: number,
      nextZoneIndex: number,
      nextAchievements: string[],
      nextHeroId: HeroId,
    ) => {
      try {
        const updatedBest = Math.max(bestScore, nextPlayer.score);
        setBestScore(updatedBest);
        localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(updatedBest));
        const data: SaveGameData = {
          heroId: nextHeroId,
          currentZoneIndex: nextZoneIndex,
          unlockedZoneIndex: nextUnlockedZone,
          player: nextPlayer,
          inventory: nextInv,
          quests: nextQuests,
          unlockedAchievements: nextAchievements,
          bestScore: updatedBest,
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
        setHasSave(true);
      } catch {
        // Ignore storage quota issues safely
      }
    },
    [bestScore],
  );

  const checkAchievements = useCallback(
    (nextPlayer: PlayerStats, currentUnlocked: string[]) => {
      const newlyUnlocked: string[] = [];
      const tryUnlock = (id: string, condition: boolean) => {
        if (condition && !currentUnlocked.includes(id) && !newlyUnlocked.includes(id)) {
          newlyUnlocked.push(id);
        }
      };
      tryUnlock('ach_first_blood', nextPlayer.enemiesDefeated >= 1);
      tryUnlock('ach_rescuer', nextPlayer.npcsRescued >= 1);
      tryUnlock('ach_gold_collector', nextPlayer.gold >= 150);
      tryUnlock('ach_slayer_10', nextPlayer.enemiesDefeated >= 10);
      tryUnlock('ach_quest_master', nextPlayer.questsCompleted >= 5);

      if (newlyUnlocked.length > 0) {
        const merged = [...currentUnlocked, ...newlyUnlocked];
        setUnlockedAchievements(merged);
        const firstTitle = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0])?.title;
        showToast(`ปลดล็อกความสำเร็จ: ${firstTitle}`, 'success');
        return merged;
      }
      return currentUnlocked;
    },
    [showToast],
  );

  const addItemToInventory = useCallback(
    (inv: InventoryEntry[], itemId: string, qty = 1): InventoryEntry[] => {
      const existing = inv.find((e) => e.itemId === itemId);
      if (existing) {
        return inv.map((e) =>
          e.itemId === itemId ? { ...e, quantity: e.quantity + qty } : e,
        );
      }
      return [...inv, { itemId, quantity: qty }];
    },
    [],
  );

  const updateQuestProgress = useCallback(
    (
      prevQuests: Record<string, QuestProgressState>,
      goalType: QuestDefinition['goalType'],
      amount: number,
      zoneId?: string,
      isAbsolute = false,
    ) => {
      let anyCompletedTitle: string | null = null;
      const next = { ...prevQuests };
      for (const q of QUESTS) {
        const st = next[q.id];
        if (!st || !st.accepted || st.completed) continue;
        if (q.goalType !== goalType) continue;
        if (q.targetZoneId && zoneId && q.targetZoneId !== zoneId) continue;

        const nextProg = isAbsolute ? Math.max(st.progress, amount) : st.progress + amount;
        const done = nextProg >= q.targetCount;
        next[q.id] = {
          ...st,
          progress: nextProg,
          completed: done,
        };
        if (done && !st.completed) {
          anyCompletedTitle = q.title;
        }
      }
      if (anyCompletedTitle) {
        soundEngine.playQuestComplete();
        showToast(`ภารกิจสำเร็จ: ${anyCompletedTitle} (กดรับรางวัลในสมุดภารกิจ!)`, 'success');
      }
      return next;
    },
    [showToast],
  );

  const grantExpAndLevelCheck = useCallback(
    (p: PlayerStats, gainedExp: number, h: HeroDefinition) => {
      let exp = p.exp + gainedExp;
      let level = p.level;
      let expToNext = p.expToNext;
      let maxHp = p.maxHp;
      let hp = p.hp;
      let leveled = false;

      while (exp >= expToNext) {
        exp -= expToNext;
        level += 1;
        expToNext = Math.round(expToNext * 1.35);
        maxHp += 18;
        hp = maxHp;
        leveled = true;
      }

      if (leveled) {
        soundEngine.playLevelUp();
        engineRef.current?.playLevelUpEffect();
        const scr = engineRef.current?.getPlayerScreenPos() || { x: 240, y: 200 };
        spawnPopup(`LEVEL UP! Lv.${level}`, 'crit', scr.x, scr.y - 30);
        showToast(`เลื่อนระดับเป็น Lv.${level}! พลังชีวิตฟื้นฟูเต็ม`, 'success');
      }

      return {
        ...p,
        level,
        exp,
        expToNext,
        maxHp,
        hp,
        score: p.score + gainedExp * 2,
      };
    },
    [showToast, spawnPopup],
  );

  const enterZone = useCallback(
    (zoneIdx: number, customHeroId?: HeroId, customPlayer?: PlayerStats, customQuests?: Record<string, QuestProgressState>) => {
      const zone = ZONES[zoneIdx];
      const hId = customHeroId || stateRef.current.heroId;
      const hero = HEROES.find((h) => h.id === hId) || HEROES[0];
      const p = customPlayer || stateRef.current.player;
      const qMap = customQuests || stateRef.current.quests;

      const spawned = spawnZoneEnemies(zoneIdx);
      setCurrentZoneIndex(zoneIdx);
      setUnlockedZoneIndex((prev) => Math.max(prev, zoneIdx));
      setEnemies(spawned);
      setTargetedEnemyUid(spawned[0]?.uid || null);
      setLootDrops([]);
      setNpcRescued(false);
      setTurnPhase('PLAYER_TURN');
      setPlayer((prev) => ({ ...prev, energy: 10, guarding: false, evading: false }));

      // Update reach_zone / scout_zone quests
      let updatedQuests = updateQuestProgress(qMap, 'reach_zone', 1, zone.id, true);
      updatedQuests = updateQuestProgress(updatedQuests, 'scout_zone', 1, zone.id, true);
      setQuests(updatedQuests);

      // Load 3D Scene if mounted
      if (engineRef.current) {
        engineRef.current.loadZoneScene(
          zone,
          hero,
          getWeaponTier(p.equippedWeaponId),
          spawned,
          false,
          [],
        );
        engineRef.current.setTargetedEnemy(spawned[0]?.uid || null);
        engineRef.current.setPortalActive(false);
      }

      // Show zone quest popup if there is an unaccepted quest for this zone
      const unacceptedQuest = zone.zoneQuestIds
        .map((id) => QUESTS.find((q) => q.id === id))
        .find((q) => q && !updatedQuests[q.id]?.accepted && !updatedQuests[q.id]?.claimed);

      if (unacceptedQuest) {
        setQuestPopup({ quest: unacceptedQuest, npcDialogue: null });
      } else {
        showToast(`เข้าสู่พื้นที่: ${zone.name}`, 'info');
      }
    },
    [getWeaponTier, showToast, updateQuestProgress],
  );

  // Sync Audio Settings
  useEffect(() => {
    soundEngine.setSoundEnabled(settings.soundEnabled);
    soundEngine.setMusicEnabled(settings.musicEnabled);
    soundEngine.setVolume(settings.volume);
    engineRef.current?.applySettings(settings);
  }, [settings]);

  // Mount Three.js GameEngine when screen === 'PLAYING'
  useEffect(() => {
    if (screen !== 'PLAYING' || !canvasMountRef.current) return;

    const engine = new GameEngine(canvasMountRef.current, {
      onSelectEnemy: (uid) => {
        setTargetedEnemyUid(uid);
        engine.setTargetedEnemy(uid);
      },
      onInteractNpc: () => {
        const z = ZONES[stateRef.current.currentZoneIndex];
        if (!z.hasNpcToRescue) return;
        const npcInfo = z.hasNpcToRescue;
        const q = QUESTS.find((item) => item.id === npcInfo.questId);

        if (!stateRef.current.npcRescued) {
          setNpcRescued(true);
          engine.setNpcRescued(true);
          soundEngine.playQuestComplete();
          setPlayer((prev) => {
            const updated = { ...prev, npcsRescued: prev.npcsRescued + 1, score: prev.score + 120 };
            checkAchievements(updated, stateRef.current.unlockedAchievements);
            return updated;
          });
          setQuests((prev) => {
            const accepted = {
              ...prev,
              [npcInfo.questId]: {
                ...(prev[npcInfo.questId] || {
                  questId: npcInfo.questId,
                  accepted: true,
                  completed: true,
                  claimed: false,
                  progress: 1,
                }),
                accepted: true,
                completed: true,
                progress: 1,
              },
            };
            return accepted;
          });
          showToast(`ช่วยเหลือ ${npcInfo.name} สำเร็จ!`, 'success');
        }
        if (q) {
          setQuestPopup({
            quest: q,
            npcDialogue: { name: npcInfo.name, dialogue: npcInfo.dialogue },
          });
        }
      },
      onCollectLoot: (lootUid) => {
        handleCollectLootRef.current(lootUid);
      },
      onEnterPortal: () => {
        handleAdvanceZoneRef.current();
      },
      onMarkersUpdate: (nextMarkers, nextMini) => {
        setMarkers(nextMarkers);
        setMinimapEntities(nextMini);
      },
      onTimeOfDayUpdate: (nightFlag) => {
        setIsNight(nightFlag);
      },
      onWebGLError: (msg) => {
        showToast(msg, 'error');
      },
    });

    engine.applySettings(settings);
    engineRef.current = engine;

    const currentZone = ZONES[stateRef.current.currentZoneIndex];
    const currentHero =
      HEROES.find((h) => h.id === stateRef.current.heroId) || HEROES[0];
    engine.loadZoneScene(
      currentZone,
      currentHero,
      getWeaponTier(stateRef.current.player.equippedWeaponId),
      stateRef.current.enemies,
      stateRef.current.npcRescued,
      stateRef.current.lootDrops,
    );
    engine.setTargetedEnemy(stateRef.current.targetedEnemyUid);
    engine.setPortalActive(stateRef.current.enemies.every((e) => !e.alive));

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mount WebGL once per PLAYING session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const collectLoot = useCallback(
    (lootUid: string) => {
      const drop = stateRef.current.lootDrops.find(
        (d) => d.uid === lootUid && !d.collected,
      );
      if (!drop) return;

      const nextDrops = stateRef.current.lootDrops.map((d) =>
        d.uid === lootUid ? { ...d, collected: true } : d,
      );
      setLootDrops(nextDrops);
      engineRef.current?.syncLootDrops(nextDrops);
      engineRef.current?.playCoinEffect(drop.worldX, drop.worldZ);
      soundEngine.playCoinPickup();

      const scr = engineRef.current?.getPlayerScreenPos() || { x: 240, y: 200 };

      if (drop.kind === 'gold' && drop.goldAmount) {
        const amt = drop.goldAmount;
        spawnPopup(`+${amt} ทอง`, 'gold', scr.x, scr.y);
        setPlayer((prev) => {
          const nextP = { ...prev, gold: prev.gold + amt, score: prev.score + amt };
          setQuests((qPrev) =>
            updateQuestProgress(qPrev, 'collect_gold', nextP.gold, undefined, true),
          );
          checkAchievements(nextP, stateRef.current.unlockedAchievements);
          return nextP;
        });
      } else if (drop.kind === 'item' && drop.itemId) {
        const item = ITEMS[drop.itemId];
        spawnPopup(`ได้ ${item?.name || drop.label}`, 'info', scr.x, scr.y);
        setInventory((prev) => addItemToInventory(prev, drop.itemId!, 1));
        showToast(`เก็บไอเทม: ${item?.name}`, 'success');
      }
    },
    [addItemToInventory, checkAchievements, showToast, spawnPopup, updateQuestProgress],
  );

  const handleCollectLootRef = useRef(collectLoot);
  handleCollectLootRef.current = collectLoot;

  const triggerEnemyTurn = useCallback(
    (currentEnemies: ActiveEnemy[], currentPlayer: PlayerStats) => {
      const alive = currentEnemies.filter((e) => e.alive);
      if (alive.length === 0) {
        setTurnPhase('ZONE_CLEAR');
        engineRef.current?.setPortalActive(true);
        return;
      }

      setTurnPhase('ENEMY_TURN');
      let workingPlayer = { ...currentPlayer };
      const updatedEnemies = [...currentEnemies];

      const runStep = (idx: number) => {
        if (idx >= alive.length) {
          // End of Enemy Turn -> Back to Player Turn (+3 Energy, max 10)
          const nextEnergy = Math.min(workingPlayer.maxEnergy, workingPlayer.energy + 3);
          const finalPlayer = {
            ...workingPlayer,
            energy: nextEnergy,
            guarding: false,
            evading: false,
          };
          engineRef.current?.setPlayerGuarding(false);
          setPlayer(finalPlayer);
          setEnemies(updatedEnemies);
          if (finalPlayer.hp <= 0) {
            soundEngine.playDefeat();
            setScreen('GAME_OVER');
          } else {
            setTurnPhase('PLAYER_TURN');
          }
          return;
        }

        const enemy = alive[idx];
        if (enemy.stunned) {
          // Clear stun and skip attack
          const eIdx = updatedEnemies.findIndex((e) => e.uid === enemy.uid);
          if (eIdx >= 0) updatedEnemies[eIdx] = { ...updatedEnemies[eIdx], stunned: false };
          const scr = engineRef.current?.getEnemyScreenPos(enemy.uid) || { x: 400, y: 200 };
          spawnPopup('มึนงง ข้ามเทิร์น!', 'block', scr.x, scr.y);
          window.setTimeout(() => runStep(idx + 1), 520);
          return;
        }

        engineRef.current?.playEnemyAttackAnim(enemy.uid);
        const scrP = engineRef.current?.getPlayerScreenPos() || { x: 240, y: 220 };

        // Check Evasion
        const evadeRoll = workingPlayer.evading ? 0.42 : 0.06;
        if (Math.random() < evadeRoll) {
          soundEngine.playBlock();
          spawnPopup('หลบได้! MISS', 'miss', scrP.x, scrP.y);
        } else {
          const hero = HEROES.find((h) => h.id === stateRef.current.heroId) || HEROES[0];
          const stats = getComputedStats(workingPlayer, hero);
          let rawDmg = Math.max(3, enemy.atk - Math.floor(stats.def * 0.55));
          if (workingPlayer.guarding) {
            rawDmg = Math.max(1, Math.round(rawDmg * 0.45));
            soundEngine.playBlock();
            spawnPopup(`-${rawDmg} (ป้องกัน)`, 'block', scrP.x, scrP.y);
          } else {
            soundEngine.playEnemyHit();
            spawnPopup(`-${rawDmg}`, 'damage', scrP.x, scrP.y);
          }
          workingPlayer = {
            ...workingPlayer,
            hp: Math.max(0, workingPlayer.hp - rawDmg),
          };
          setPlayer(workingPlayer);

          if (workingPlayer.hp <= 0) {
            window.setTimeout(() => {
              soundEngine.playDefeat();
              setScreen('GAME_OVER');
            }, 450);
            return;
          }
        }

        window.setTimeout(() => runStep(idx + 1), 560);
      };

      window.setTimeout(() => runStep(0), 420);
    },
    [getComputedStats, spawnPopup],
  );

  const handleUseSkill = useCallback(
    (skill: HeroSkill) => {
      if (turnPhase !== 'PLAYER_TURN') return;
      soundEngine.unlock();

      if (player.energy < skill.energyCost) {
        showToast('พลังงานไม่เพียงพอ! ใช้สกิลตั้งรับหรือโจมตีธรรมดา', 'warning');
        return;
      }

      const aliveEnemies = enemies.filter((e) => e.alive);
      if (aliveEnemies.length === 0) return;

      const targetEnemy =
        aliveEnemies.find((e) => e.uid === targetedEnemyUid) || aliveEnemies[0];

      // Deduct Energy (and add gain if guard)
      let nextPlayer: PlayerStats = {
        ...player,
        energy: Math.min(
          player.maxEnergy,
          player.energy - skill.energyCost + (skill.energyGain || 0),
        ),
        guarding: skill.type === 'guard',
        evading: skill.type === 'evade',
      };

      engineRef.current?.setPlayerGuarding(skill.type === 'guard');

      if (skill.type === 'guard') {
        soundEngine.playBlock();
        const scr = engineRef.current?.getPlayerScreenPos() || { x: 240, y: 200 };
        spawnPopup(`ตั้งรับ +${skill.energyGain} EN`, 'block', scr.x, scr.y);
        setPlayer(nextPlayer);
        setTurnPhase('ANIMATING');
        window.setTimeout(() => triggerEnemyTurn(enemies, nextPlayer), 450);
        return;
      }

      if (skill.type === 'evade') {
        engineRef.current?.stepPlayerForward(1.4);
      }

      // Attack (Single or AoE)
      setTurnPhase('ANIMATING');
      if (skill.isAoe) {
        soundEngine.playSkillBlast();
      } else {
        soundEngine.playSlash();
      }

      engineRef.current?.playPlayerAttackAnim(
        targetEnemy.worldX,
        targetEnemy.worldZ,
        skill.color,
        Boolean(skill.isAoe),
      );

      const stats = getComputedStats(nextPlayer, activeHero);
      const targets = skill.isAoe ? aliveEnemies : [targetEnemy];

      let nextEnemies = [...enemies];
      const newDrops: LootDropInstance[] = [...lootDrops];
      let totalExpGained = 0;
      let defeatedNowCount = 0;
      let bossDefeated = false;

      targets.forEach((tEnemy) => {
        const isCrit = Math.random() < stats.crit + (skill.critBonus || 0);
        const variance = 0.92 + Math.random() * 0.16;
        let dmg = Math.round(
          (stats.atk * skill.damageMultiplier - tEnemy.def * 0.45) * variance,
        );
        if (isCrit) dmg = Math.round(dmg * 1.55);
        dmg = Math.max(4, dmg);

        const newHp = Math.max(0, tEnemy.hp - dmg);
        const died = newHp <= 0;
        const stunned =
          !died && skill.stunChance ? Math.random() < skill.stunChance : false;

        const scr = engineRef.current?.getEnemyScreenPos(tEnemy.uid) || { x: 420, y: 200 };
        spawnPopup(
          isCrit ? `CRIT -${dmg}!` : `-${dmg}`,
          isCrit ? 'crit' : 'damage',
          scr.x,
          scr.y,
        );

        nextEnemies = nextEnemies.map((e) =>
          e.uid === tEnemy.uid
            ? { ...e, hp: newHp, alive: !died, stunned: stunned || e.stunned }
            : e,
        );

        if (died) {
          defeatedNowCount += 1;
          totalExpGained += tEnemy.expReward;
          if (tEnemy.isBoss) bossDefeated = true;

          // Spawn Gold + Chance of Weapon/Armor/Food drop
          const goldAmt =
            tEnemy.goldMin +
            Math.floor(Math.random() * (tEnemy.goldMax - tEnemy.goldMin + 1));
          newDrops.push({
            uid: `drop_gold_${tEnemy.uid}`,
            kind: 'gold',
            goldAmount: goldAmt,
            label: `${goldAmt} ทอง`,
            worldX: tEnemy.worldX - 0.5,
            worldZ: tEnemy.worldZ + 0.4,
            collected: false,
          });

          if (Math.random() < 0.7) {
            const itemKeys = Object.keys(ITEMS);
            const dropPool =
              currentZoneIndex >= 4
                ? itemKeys
                : itemKeys.filter((k) => ITEMS[k].rarity !== 'royal');
            const chosenId = dropPool[Math.floor(Math.random() * dropPool.length)];
            newDrops.push({
              uid: `drop_item_${tEnemy.uid}`,
              kind: 'item',
              itemId: chosenId,
              label: ITEMS[chosenId].name,
              worldX: tEnemy.worldX + 0.6,
              worldZ: tEnemy.worldZ - 0.4,
              collected: false,
            });
          }
        }
      });

      if (defeatedNowCount > 0) {
        nextPlayer = {
          ...nextPlayer,
          enemiesDefeated: nextPlayer.enemiesDefeated + defeatedNowCount,
          score: nextPlayer.score + defeatedNowCount * 60,
        };
        nextPlayer = grantExpAndLevelCheck(nextPlayer, totalExpGained, activeHero);
      }

      setPlayer(nextPlayer);
      setEnemies(nextEnemies);
      setLootDrops(newDrops);

      const remaining = nextEnemies.filter((e) => e.alive);
      if (remaining.length > 0 && !remaining.some((e) => e.uid === targetedEnemyUid)) {
        setTargetedEnemyUid(remaining[0].uid);
        engineRef.current?.setTargetedEnemy(remaining[0].uid);
      }

      engineRef.current?.syncEnemies(nextEnemies);
      engineRef.current?.syncLootDrops(newDrops);

      // Update quests & achievements
      let nextQuests = quests;
      if (defeatedNowCount > 0) {
        nextQuests = updateQuestProgress(nextQuests, 'defeat_enemies', defeatedNowCount, activeZone.id);
      }
      if (bossDefeated) {
        nextQuests = updateQuestProgress(nextQuests, 'defeat_boss', 1, activeZone.id);
      }
      setQuests(nextQuests);
      const nextAch = checkAchievements(nextPlayer, unlockedAchievements);

      if (bossDefeated) {
        const victoryAch = nextAch.includes('ach_king_slayer')
          ? nextAch
          : [...nextAch, 'ach_king_slayer'];
        setUnlockedAchievements(victoryAch);
        saveProgress(
          nextPlayer,
          inventory,
          nextQuests,
          unlockedZoneIndex,
          currentZoneIndex,
          victoryAch,
          heroId,
        );
        window.setTimeout(() => {
          soundEngine.playVictory();
          setScreen('VICTORY');
        }, 700);
        return;
      }

      if (remaining.length === 0) {
        saveProgress(
          nextPlayer,
          inventory,
          nextQuests,
          Math.max(unlockedZoneIndex, Math.min(ZONES.length - 1, currentZoneIndex + 1)),
          currentZoneIndex,
          nextAch,
          heroId,
        );
        window.setTimeout(() => {
          setTurnPhase('ZONE_CLEAR');
          engineRef.current?.setPortalActive(true);
          showToast('กำจัดศัตรูครบแล้ว! เก็บไอเทมและเดินทางสู่ด่านถัดไป', 'success');
        }, 550);
      } else {
        window.setTimeout(() => {
          triggerEnemyTurn(nextEnemies, nextPlayer);
        }, 580);
      }
    },
    [
      activeHero,
      activeZone.id,
      checkAchievements,
      currentZoneIndex,
      enemies,
      getComputedStats,
      grantExpAndLevelCheck,
      heroId,
      inventory,
      lootDrops,
      player,
      quests,
      saveProgress,
      showToast,
      spawnPopup,
      targetedEnemyUid,
      triggerEnemyTurn,
      turnPhase,
      unlockedAchievements,
      unlockedZoneIndex,
      updateQuestProgress,
    ],
  );

  const handleUseConsumable = useCallback(
    (itemId: string) => {
      const item = ITEMS[itemId];
      if (!item || item.category !== 'consumable') return;
      const entry = inventory.find((e) => e.itemId === itemId && e.quantity > 0);
      if (!entry) return;

      soundEngine.playHeal();
      engineRef.current?.playHealEffect();

      const nextInv = inventory.map((e) =>
        e.itemId === itemId ? { ...e, quantity: e.quantity - 1 } : e,
      );
      setInventory(nextInv);

      const heal = item.healHp || 0;
      const en = item.restoreEnergy || 0;
      setPlayer((prev) => ({
        ...prev,
        hp: Math.min(prev.maxHp, prev.hp + heal),
        energy: Math.min(prev.maxEnergy, prev.energy + en),
      }));

      const scr = engineRef.current?.getPlayerScreenPos() || { x: 240, y: 200 };
      if (heal > 0) spawnPopup(`+${heal} HP`, 'heal', scr.x, scr.y);
      if (en > 0) spawnPopup(`+${en} EN`, 'energy', scr.x, scr.y - 24);
      showToast(`ใช้ ${item.name} เรียบร้อย`, 'success');
    },
    [inventory, showToast, spawnPopup],
  );

  const handleEquipItem = useCallback(
    (itemId: string) => {
      const item = ITEMS[itemId];
      if (!item || item.category === 'consumable') return;

      soundEngine.playBlock();
      setPlayer((prev) => {
        const isWeapon = item.category === 'weapon';
        const oldId = isWeapon ? prev.equippedWeaponId : prev.equippedArmorId;
        const oldHpBonus = oldId ? ITEMS[oldId]?.hpBonus || 0 : 0;
        const newHpBonus = item.hpBonus || 0;
        const nextMaxHp = Math.max(50, prev.maxHp - oldHpBonus + newHpBonus);

        const nextP: PlayerStats = {
          ...prev,
          maxHp: nextMaxHp,
          hp: Math.min(nextMaxHp, prev.hp + Math.max(0, newHpBonus - oldHpBonus)),
          equippedWeaponId: isWeapon ? itemId : prev.equippedWeaponId,
          equippedArmorId: !isWeapon ? itemId : prev.equippedArmorId,
        };

        if (isWeapon) {
          engineRef.current?.rebuildPlayerWeapon(activeHero, getWeaponTier(itemId));
        }
        return nextP;
      });
      showToast(`สวมใส่ ${item.name} แล้ว`, 'success');
    },
    [activeHero, getWeaponTier, showToast],
  );

  const handleAdvanceZone = useCallback(() => {
    // Auto-collect any remaining loot drops before leaving zone
    const uncollected = stateRef.current.lootDrops.filter((d) => !d.collected);
    if (uncollected.length > 0) {
      uncollected.forEach((d) => collectLoot(d.uid));
    }

    if (currentZoneIndex >= ZONES.length - 1) {
      soundEngine.playVictory();
      setScreen('VICTORY');
      return;
    }

    // Walk toward exit briefly then transition
    engineRef.current?.movePlayerTo(13.5, 0);
    window.setTimeout(() => {
      const nextIdx = currentZoneIndex + 1;
      const nextUnlocked = Math.max(unlockedZoneIndex, nextIdx);
      setUnlockedZoneIndex(nextUnlocked);
      enterZone(nextIdx);
    }, 450);
  }, [collectLoot, currentZoneIndex, enterZone, unlockedZoneIndex]);

  const handleAdvanceZoneRef = useRef(handleAdvanceZone);
  handleAdvanceZoneRef.current = handleAdvanceZone;

  const handleAcceptQuest = useCallback(
    (questId: string) => {
      setQuests((prev) => ({
        ...prev,
        [questId]: {
          ...(prev[questId] || {
            questId,
            accepted: true,
            completed: false,
            claimed: false,
            progress: 0,
          }),
          accepted: true,
        },
      }));
      showToast('รับภารกิจแล้ว!', 'info');
    },
    [showToast],
  );

  const handleClaimQuest = useCallback(
    (questId: string) => {
      const q = QUESTS.find((item) => item.id === questId);
      const st = quests[questId];
      if (!q || !st || !st.completed || st.claimed) return;

      soundEngine.playQuestComplete();
      const nextQuests = {
        ...quests,
        [questId]: { ...st, claimed: true },
      };
      setQuests(nextQuests);

      let nextInv = inventory;
      if (q.rewardItemId) {
        nextInv = addItemToInventory(inventory, q.rewardItemId, 1);
        setInventory(nextInv);
      }

      let nextP: PlayerStats = {
        ...player,
        gold: player.gold + q.rewardGold,
        questsCompleted: player.questsCompleted + 1,
        score: player.score + q.rewardGold + 100,
      };
      nextP = grantExpAndLevelCheck(nextP, q.rewardExp, activeHero);
      setPlayer(nextP);
      const nextAch = checkAchievements(nextP, unlockedAchievements);
      saveProgress(
        nextP,
        nextInv,
        nextQuests,
        unlockedZoneIndex,
        currentZoneIndex,
        nextAch,
        heroId,
      );
      showToast(`รับรางวัลภารกิจ "${q.title}" สำเร็จ!`, 'success');
    },
    [
      activeHero,
      addItemToInventory,
      checkAchievements,
      currentZoneIndex,
      grantExpAndLevelCheck,
      heroId,
      inventory,
      player,
      quests,
      saveProgress,
      showToast,
      unlockedAchievements,
      unlockedZoneIndex,
    ],
  );

  // Keyboard shortcuts during gameplay
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPause((v) => !v);
        setShowInventory(false);
        setShowQuestLog(false);
      } else if (e.key.toLowerCase() === 'i') {
        setShowInventory((v) => !v);
      } else if (e.key.toLowerCase() === 'q') {
        setShowQuestLog((v) => !v);
      } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const sk = activeHero.skills[idx];
        if (sk) handleUseSkill(sk);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHero.skills, handleUseSkill, screen]);

  const startFreshWithHero = (chosenHeroId: HeroId) => {
    soundEngine.unlock();
    const hero = HEROES.find((h) => h.id === chosenHeroId) || HEROES[0];
    const freshPlayer = createInitialPlayer(hero);
    const freshQuests = buildInitialQuests();
    const freshInv: InventoryEntry[] = [
      { itemId: 'herbal_potion', quantity: 2 },
      { itemId: 'mango_rice', quantity: 1 },
    ];
    setHeroId(chosenHeroId);
    setPlayer(freshPlayer);
    setInventory(freshInv);
    setQuests(freshQuests);
    setUnlockedZoneIndex(0);
    setScreen('PLAYING');
    enterZone(0, chosenHeroId, freshPlayer, freshQuests);
  };

  const loadSavedGame = (overrideZoneIndex?: number) => {
    soundEngine.unlock();
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        setScreen('CHAR_SELECT');
        return;
      }
      const data: SaveGameData = JSON.parse(raw);
      const targetZone =
        overrideZoneIndex !== undefined ? overrideZoneIndex : data.currentZoneIndex;
      setHeroId(data.heroId);
      setPlayer({ ...data.player, energy: 10, guarding: false, evading: false });
      setInventory(data.inventory);
      setQuests(data.quests);
      setUnlockedZoneIndex(data.unlockedZoneIndex);
      setUnlockedAchievements(data.unlockedAchievements || []);
      setScreen('PLAYING');
      enterZone(targetZone, data.heroId, data.player, data.quests);
    } catch {
      showToast('ไม่สามารถอ่านข้อมูลที่บันทึกไว้ได้ กำลังเริ่มเกมใหม่', 'error');
      setScreen('CHAR_SELECT');
    }
  };

  if (screen === 'LOADING') {
    return <LoadingScreen progress={loadProgress} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120d0a]">
      {screen === 'START' ? (
        <StartScreen
          hasSave={hasSave}
          bestScore={bestScore}
          soundEnabled={settings.soundEnabled}
          onToggleSound={() => {
            soundEngine.unlock();
            setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }));
          }}
          onContinue={() => loadSavedGame()}
          onNewGame={() => {
            soundEngine.unlock();
            setScreen('CHAR_SELECT');
          }}
          onSelectStage={() => {
            try {
              const raw = localStorage.getItem(SAVE_STORAGE_KEY);
              if (raw) {
                const parsed: SaveGameData = JSON.parse(raw);
                setUnlockedZoneIndex(parsed.unlockedZoneIndex || 0);
                setCurrentZoneIndex(parsed.currentZoneIndex || 0);
              }
            } catch {
              // ignore
            }
            setScreen('STAGE_SELECT');
          }}
          onOpenAchievements={() => setShowAchievements(true)}
        />
      ) : null}

      {screen === 'CHAR_SELECT' ? (
        <CharacterSelectScreen
          onSelectHero={startFreshWithHero}
          onBack={() => setScreen('START')}
        />
      ) : null}

      {screen === 'STAGE_SELECT' ? (
        <StageSelectScreen
          unlockedZoneIndex={unlockedZoneIndex}
          currentZoneIndex={currentZoneIndex}
          onSelectZone={(zIdx) => loadSavedGame(zIdx)}
          onBack={() => setScreen('START')}
        />
      ) : null}

      {screen === 'PLAYING' ? (
        <>
          {/* Dedicated WebGL Mount Container */}
          <div ref={canvasMountRef} className="fixed inset-0 w-full h-full z-0" />

          <GameHUD
            hero={activeHero}
            zone={activeZone}
            player={player}
            inventory={inventory}
            enemies={enemies}
            targetedEnemyUid={targetedEnemyUid}
            turnPhase={turnPhase}
            isNight={isNight}
            markers={markers}
            minimapEntities={minimapEntities}
            damagePopups={damagePopups}
            quests={quests}
            toastMessage={toastMessage}
            soundEnabled={settings.soundEnabled}
            onToggleSound={() =>
              setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
            }
            onUseSkill={handleUseSkill}
            onQuickHeal={() => {
              const first = inventory.find(
                (e) => e.quantity > 0 && ITEMS[e.itemId]?.category === 'consumable',
              );
              if (first) handleUseConsumable(first.itemId);
            }}
            onWalkStep={() => engineRef.current?.stepPlayerForward(1.8)}
            onAdvanceZone={handleAdvanceZone}
            onOpenInventory={() => setShowInventory(true)}
            onOpenQuests={() => setShowQuestLog(true)}
            onOpenPause={() => setShowPause(true)}
            onOpenAchievements={() => setShowAchievements(true)}
            onSelectEnemy={(uid) => {
              setTargetedEnemyUid(uid);
              engineRef.current?.setTargetedEnemy(uid);
            }}
            onInteractNpc={() => {
              const z = activeZone;
              if (z.hasNpcToRescue) {
                const q = QUESTS.find((item) => item.id === z.hasNpcToRescue?.questId);
                if (q) {
                  setQuestPopup({
                    quest: q,
                    npcDialogue: {
                      name: z.hasNpcToRescue.name,
                      dialogue: z.hasNpcToRescue.dialogue,
                    },
                  });
                }
              }
            }}
            onCollectLoot={collectLoot}
          />
        </>
      ) : null}

      {/* Quest Accept Popup */}
      {questPopup ? (
        <QuestPopupModal
          quest={questPopup.quest}
          npcDialogue={questPopup.npcDialogue}
          onAccept={() => {
            handleAcceptQuest(questPopup.quest.id);
            setQuestPopup(null);
          }}
          onClose={() => setQuestPopup(null)}
        />
      ) : null}

      {/* Full Quest Log */}
      {showQuestLog ? (
        <QuestLogModal
          quests={quests}
          onAcceptQuest={handleAcceptQuest}
          onClaimQuest={handleClaimQuest}
          onClose={() => setShowQuestLog(false)}
        />
      ) : null}

      {/* Inventory & Equipment */}
      {showInventory ? (
        <InventoryModal
          player={player}
          inventory={inventory}
          onEquipItem={handleEquipItem}
          onUseConsumable={handleUseConsumable}
          onClose={() => setShowInventory(false)}
        />
      ) : null}

      {/* Pause & Settings */}
      {showPause ? (
        <PauseSettingsModal
          settings={settings}
          onUpdateSettings={setSettings}
          onRestart={() => {
            setShowPause(false);
            startFreshWithHero(heroId);
          }}
          onQuitToTitle={() => {
            setShowPause(false);
            setScreen('START');
          }}
          onClose={() => setShowPause(false)}
        />
      ) : null}

      {/* Achievements */}
      {showAchievements ? (
        <AchievementsModal
          unlockedIds={unlockedAchievements}
          bestScore={bestScore}
          onClose={() => setShowAchievements(false)}
        />
      ) : null}

      {/* Victory & Game Over */}
      {screen === 'VICTORY' || screen === 'GAME_OVER' ? (
        <EndGameModal
          type={screen}
          player={player}
          bestScore={bestScore}
          onRestart={() => startFreshWithHero(heroId)}
          onQuitToTitle={() => setScreen('START')}
        />
      ) : null}
    </div>
  );
}
