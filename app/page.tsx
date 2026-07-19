"use client";

/* eslint-disable react-hooks/set-state-in-effect -- Save restoration and timed game events intentionally synchronize external state into React. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type JobId = "baker" | "barista" | "delivery" | "catfluencer" | "quantum";
type TabId = "crew" | "upgrades" | "research" | "collection" | "goals";
type PolicyId = "fish" | "boxes" | null;

type Job = {
  id: JobId;
  name: string;
  icon: string;
  description: string;
  talent: string;
  baseCost: number;
  rate: number;
  unlock: number;
};

type Challenge = {
  id: string;
  name: string;
  icon: string;
  modifier: string;
  goal: number;
  reward: string;
};

const PUBLIC_BASE = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL || "/";

const JOBS: Job[] = [
  { id: "baker", name: "Biscuit Baker", icon: "ฅ", description: "Kneads with extremely clean paws.", talent: "Speedy Paws · crew output +25%", baseCost: 15, rate: 0.8, unlock: 0 },
  { id: "barista", name: "Catpuccino Barista", icon: "☕", description: "Draws tiny fish in the foam.", talent: "Nap Genius · energy drains 30% slower", baseCost: 120, rate: 6, unlock: 80 },
  { id: "delivery", name: "Delivery Cat", icon: "➜", description: "Boxes are both vehicle and snack.", talent: "Express Toe Beans · taps gain +50%", baseCost: 950, rate: 38, unlock: 700 },
  { id: "catfluencer", name: "Catfluencer", icon: "✦", description: "Turns purrs into recurring revenue.", talent: "Celebrity Floof · all jobs gain +35%", baseCost: 9000, rate: 240, unlock: 6000 },
  { id: "quantum", name: "Quantum Kitten", icon: "∞", description: "Bakes and does not bake simultaneously.", talent: "Schrödinger’s Shift · Zoomies become 10×", baseCost: 110000, rate: 1800, unlock: 75000 },
];

const UPGRADES = [
  { id: "oven", name: "Warmest Oven", icon: "♨", description: "All cats bake 2× faster.", cost: 350, unlock: 120 },
  { id: "mittens", name: "Clicky Mittens", icon: "✋", description: "Your taps make 5× more biscuits.", cost: 900, unlock: 450 },
  { id: "fish", name: "Premium Fish Breaks", icon: "◇", description: "Rested production bonus is doubled.", cost: 6500, unlock: 3000 },
  { id: "boxes", name: "Ergonomic Boxes", icon: "□", description: "Offline earnings cap increases to 12 hours.", cost: 18000, unlock: 9000 },
  { id: "wifi", name: "Interdimensional Wi-Fi", icon: "⌁", description: "Every job tier boosts the next by 10%.", cost: 85000, unlock: 40000 },
  { id: "sunbeam", name: "Bottled Sunbeams", icon: "☀", description: "Cats never fall below 50% energy.", cost: 420000, unlock: 200000 },
];

const RESEARCH = [
  { id: "pawnomics", name: "Paw-nomics", branch: "Production", description: "+40% automatic production.", cost: 1 },
  { id: "autopurr", name: "Auto-purr", branch: "Zoomies", description: "The Zoomies meter fills 2× faster passively.", cost: 2 },
  { id: "dreams", name: "Shared Dreams", branch: "Offline", description: "Offline earnings improve from 25% to 60%.", cost: 2 },
  { id: "rhythm", name: "Biscuit Rhythm", branch: "Active", description: "Every 10th tap is worth 20 taps.", cost: 3 },
];

const DECOR = [
  { id: "rug", name: "Cozy Berry Rug", icon: "▰", description: "+10% all production", cost: 2 },
  { id: "perch", name: "Sunny Window Perch", icon: "☀", description: "Naps recover 25% faster", cost: 3 },
  { id: "bell", name: "Golden Counter Bell", icon: "●", description: "+20% tap power", cost: 4 },
  { id: "garland", name: "Starry Garland", icon: "✦", description: "Zoomies lasts 3 seconds longer", cost: 5 },
];

const LOCATIONS = [
  { name: "Tiny Apartment", threshold: 0, icon: "⌂", multiplier: 1 },
  { name: "Corner Cat Café", threshold: 1500, icon: "☕", multiplier: 1.5 },
  { name: "Cat Tower", threshold: 25000, icon: "▥", multiplier: 2.25 },
  { name: "Moon Colony", threshold: 500000, icon: "☾", multiplier: 3.5 },
  { name: "Cosmic Cat Kingdom", threshold: 10000000, icon: "✦", multiplier: 6 },
];

const COLLECTIONS = [
  { name: "Marmalade", type: "Orange Mackerel Tabby", requirement: "Bake 100 lifetime biscuits", threshold: 100, image: `${PUBLIC_BASE}cats/marmalade.webp`, quote: "Every empire begins with one suspiciously warm oven." },
  { name: "Mochi", type: "Cloud Persian", requirement: "Bake 1.5K lifetime biscuits", threshold: 1500, image: `${PUBLIC_BASE}cats/mochi.webp`, quote: "The foam fish are decorative. Allegedly." },
  { name: "Bean", type: "Tuxedo Shorthair", requirement: "Bake 5K lifetime biscuits", threshold: 5000, image: `${PUBLIC_BASE}cats/bean.webp`, quote: "If I fits, your delivery ships." },
  { name: "Pixel", type: "Silver Bengal", requirement: "Reach Cat Tower", threshold: 25000, image: `${PUBLIC_BASE}cats/pixel.webp`, quote: "Has tried turning the café off and on again." },
  { name: "Nova", type: "Calico Maine Coon", requirement: "Bake 1M lifetime biscuits", threshold: 1000000, image: `${PUBLIC_BASE}cats/nova.webp`, quote: "Stars are just cosmic biscuit crumbs." },
  { name: "Umbra", type: "Black British Shorthair", requirement: "Reach the Cosmic Kingdom", threshold: 10000000, image: `${PUBLIC_BASE}cats/umbra.webp`, quote: "The void meows back." },
];

const CHALLENGES: Challenge[] = [
  { id: "thumbs", name: "No Thumbs", icon: "Ⅰ", modifier: "Taps are worth only 10%", goal: 5000, reward: "+1 Whisker · +1 Yarn" },
  { id: "naps", name: "Mandatory Naps", icon: "Ⅱ", modifier: "Energy drains 3× faster", goal: 15000, reward: "+1 Whisker · +1 Yarn" },
  { id: "fussy", name: "Fussy Customers", icon: "Ⅲ", modifier: "Automatic output is halved", goal: 50000, reward: "+1 Whisker · +1 Yarn" },
  { id: "oven", name: "Tiny Oven", icon: "Ⅳ", modifier: "All production is reduced to 40%", goal: 120000, reward: "+1 Whisker · +1 Yarn" },
  { id: "laser", name: "Laser Pointer", icon: "Ⅴ", modifier: "Zoomies cannot activate", goal: 250000, reward: "+1 Whisker · +1 Yarn" },
  { id: "wifi", name: "No Wi-Fi", icon: "Ⅵ", modifier: "High-tier cats work at 25%", goal: 500000, reward: "+1 Whisker · +1 Yarn" },
  { id: "vacuum", name: "The Vacuum", icon: "Ⅶ", modifier: "Energy cannot rise above 60%", goal: 1000000, reward: "+1 Whisker · +1 Yarn" },
  { id: "moon", name: "Moon Diet", icon: "Ⅷ", modifier: "Only tapping works; taps are worth 4×", goal: 2000000, reward: "+2 Whiskers · +1 Yarn" },
  { id: "final", name: "Final Meow", icon: "Ⅸ", modifier: "Everything is reduced to 25%", goal: 5000000, reward: "+3 Whiskers · +2 Yarn" },
];

const format = (value: number) => {
  if (!Number.isFinite(value)) return "∞";
  if (value < 1000) return value < 10 ? value.toFixed(1) : Math.floor(value).toLocaleString();
  const units = ["K", "M", "B", "T", "Qa", "Qi"];
  let scaled = value;
  let index = -1;
  while (scaled >= 1000 && index < units.length - 1) { scaled /= 1000; index += 1; }
  return `${scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1)}${units[index]}`;
};

const emptyJobs: Record<JobId, number> = { baker: 0, barista: 0, delivery: 0, catfluencer: 0, quantum: 0 };

export default function Home() {
  const [biscuits, setBiscuits] = useState(0);
  const [lifetime, setLifetime] = useState(0);
  const [jobs, setJobs] = useState<Record<JobId, number>>(emptyJobs);
  const [ownedUpgrades, setOwnedUpgrades] = useState<string[]>([]);
  const [ownedResearch, setOwnedResearch] = useState<string[]>([]);
  const [ownedDecor, setOwnedDecor] = useState<string[]>([]);
  const [goldenWhiskers, setGoldenWhiskers] = useState(0);
  const [insight, setInsight] = useState(0);
  const [yarn, setYarn] = useState(0);
  const [rest, setRest] = useState(100);
  const [isNapping, setIsNapping] = useState(false);
  const [zoomiesMeter, setZoomiesMeter] = useState(0);
  const [zoomiesUntil, setZoomiesUntil] = useState(0);
  const [zoomiesTriggered, setZoomiesTriggered] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>("crew");
  const [policy, setPolicy] = useState<PolicyId>(null);
  const [orderLevel, setOrderLevel] = useState(0);
  const [orderStart, setOrderStart] = useState(0);
  const [ordersCompleted, setOrdersCompleted] = useState(0);
  const [chaos, setChaos] = useState<null | { title: string; copy: string }>(null);
  const [chaosCount, setChaosCount] = useState(0);
  const [completedLives, setCompletedLives] = useState(0);
  const [activeChallenge, setActiveChallenge] = useState<number | null>(null);
  const [selectedLife, setSelectedLife] = useState(0);
  const [challengeStart, setChallengeStart] = useState(0);
  const [showLivesGuide, setShowLivesGuide] = useState(false);
  const [claimedCats, setClaimedCats] = useState<string[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [claimedGoals, setClaimedGoals] = useState<string[]>([]);
  const [eventLog, setEventLog] = useState<string[]>(["Marmalade opened the café."]);
  const [now, setNow] = useState(0);
  const [toast, setToast] = useState("");
  const [offlineMessage, setOfflineMessage] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [crumbs, setCrumbs] = useState<{ id: number; x: number; y: number; amount: string }[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapAt = useRef(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }, []);

  const addLog = useCallback((message: string) => {
    setEventLog(value => [message, ...value].slice(0, 5));
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("cat-cafe-infinite-save-v2") || localStorage.getItem("cat-cafe-infinite-save-v1");
      if (raw) {
        const save = JSON.parse(raw);
        const savedJobs = { ...emptyJobs, ...(save.jobs || {}) };
        const savedUpgrades = save.ownedUpgrades || [];
        const savedResearch = save.ownedResearch || [];
        const savedDecor = save.ownedDecor || [];
        const savedLifetime = save.lifetime || 0;
        const locationIndex = LOCATIONS.reduce((found, location, index) => savedLifetime >= location.threshold ? index : found, 0);
        let base = JOBS.reduce((sum, job) => sum + savedJobs[job.id] * job.rate, 0);
        base *= LOCATIONS[locationIndex].multiplier * (1 + (save.goldenWhiskers || 0) * 0.1);
        if (savedUpgrades.includes("oven")) base *= 2;
        if (savedResearch.includes("pawnomics")) base *= 1.4;
        if (savedDecor.includes("rug")) base *= 1.1;
        const awaySeconds = Math.max(0, (Date.now() - (save.savedAt || Date.now())) / 1000);
        const cap = savedUpgrades.includes("boxes") ? 43200 : 28800;
        const offlineRate = savedResearch.includes("dreams") ? 0.6 : 0.25;
        const earned = Math.min(awaySeconds, cap) * base * offlineRate;
        setBiscuits((save.biscuits || 0) + earned);
        setLifetime(savedLifetime + earned);
        setJobs(savedJobs);
        setOwnedUpgrades(savedUpgrades);
        setOwnedResearch(savedResearch);
        setOwnedDecor(savedDecor);
        setGoldenWhiskers(save.goldenWhiskers || 0);
        setInsight(save.insight || 0);
        setYarn(save.yarn || 0);
        setOrderLevel(save.orderLevel || 0);
        setOrderStart(save.orderStart || 0);
        setOrdersCompleted(save.ordersCompleted || 0);
        setPolicy(save.policy || null);
        setCompletedLives(save.completedLives || 0);
        setActiveChallenge(save.activeChallenge ?? null);
        setChallengeStart(save.challengeStart || 0);
        setClaimedCats(save.claimedCats || []);
        setClaimedGoals(save.claimedGoals || []);
        setZoomiesTriggered(save.zoomiesTriggered || 0);
        setEventLog(save.eventLog || ["Marmalade opened the café."]);
        if (earned >= 1) setOfflineMessage(`Your cats baked ${format(earned)} biscuits while you were away.`);
      }
    } catch { /* A determined kitten can survive one corrupted save. */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      localStorage.setItem("cat-cafe-infinite-save-v2", JSON.stringify({
        biscuits, lifetime, jobs, ownedUpgrades, ownedResearch, ownedDecor,
        goldenWhiskers, insight, yarn, orderLevel, orderStart, ordersCompleted,
        policy, completedLives, activeChallenge, challengeStart, claimedCats,
        claimedGoals, zoomiesTriggered, eventLog, savedAt: Date.now(),
      }));
    }, 650);
    return () => clearTimeout(timer);
  }, [biscuits, lifetime, jobs, ownedUpgrades, ownedResearch, ownedDecor, goldenWhiskers, insight, yarn, orderLevel, orderStart, ordersCompleted, policy, completedLives, activeChallenge, challengeStart, claimedCats, claimedGoals, zoomiesTriggered, eventLog, hydrated]);

  const totalCats = Object.values(jobs).reduce((a, b) => a + b, 0);
  const locationIndex = LOCATIONS.reduce((found, location, index) => lifetime >= location.threshold ? index : found, 0);
  const location = LOCATIONS[locationIndex];
  const nextLocation = LOCATIONS[locationIndex + 1];
  const zoomiesActive = zoomiesUntil > now;
  const hasTalent = useCallback((job: JobId) => jobs[job] >= 5, [jobs]);
  const currentChallenge = activeChallenge === null ? null : CHALLENGES[activeChallenge];
  const discoveredCats = COLLECTIONS.filter(cat => lifetime >= cat.threshold).length;

  const multipliers = useMemo(() => {
    let global = location.multiplier * (1 + goldenWhiskers * 0.1) * (1 + discoveredCats * 0.02);
    if (ownedUpgrades.includes("oven")) global *= 2;
    if (ownedResearch.includes("pawnomics")) global *= 1.4;
    if (ownedDecor.includes("rug")) global *= 1.1;
    if (hasTalent("baker")) global *= 1.25;
    if (hasTalent("catfluencer")) global *= 1.35;
    if (policy === "fish") global *= 1.25;
    if (currentChallenge?.id === "oven") global *= 0.4;
    if (currentChallenge?.id === "final") global *= 0.25;
    return global;
  }, [location.multiplier, goldenWhiskers, discoveredCats, ownedUpgrades, ownedResearch, ownedDecor, policy, currentChallenge, hasTalent]);

  const production = useMemo(() => {
    const base = JOBS.reduce((sum, job, index) => {
      let rate = jobs[job.id] * job.rate;
      if (ownedUpgrades.includes("wifi") && index > 0) rate *= 1 + jobs[JOBS[index - 1].id] * 0.1;
      if (currentChallenge?.id === "wifi" && (job.id === "catfluencer" || job.id === "quantum")) rate *= 0.25;
      return sum + rate;
    }, 0);
    const restBonus = 0.5 + rest / 200;
    const restMultiplier = ownedUpgrades.includes("fish") ? restBonus * restBonus : restBonus;
    const napMultiplier = isNapping ? 0.2 : 1;
    const zoomMultiplier = zoomiesActive ? (hasTalent("quantum") ? 10 : 5) : 1;
    let result = base * multipliers * restMultiplier * napMultiplier * zoomMultiplier;
    if (currentChallenge?.id === "fussy") result *= 0.5;
    if (currentChallenge?.id === "moon") result = 0;
    return result;
  }, [jobs, ownedUpgrades, rest, isNapping, zoomiesActive, multipliers, currentChallenge, hasTalent]);

  const baseClickPower = useMemo(() => {
    let power = 1 + totalCats * 0.05;
    if (ownedUpgrades.includes("mittens")) power *= 5;
    if (ownedDecor.includes("bell")) power *= 1.2;
    if (hasTalent("delivery")) power *= 1.5;
    power *= 1 + goldenWhiskers * 0.1;
    if (zoomiesActive) power *= hasTalent("quantum") ? 10 : 5;
    if (currentChallenge?.id === "thumbs") power *= 0.1;
    if (currentChallenge?.id === "moon") power *= 4;
    if (currentChallenge?.id === "final") power *= 0.25;
    return power;
  }, [totalCats, ownedUpgrades, ownedDecor, goldenWhiskers, zoomiesActive, currentChallenge, hasTalent]);

  const comboMultiplier = 1 + combo * 0.05;
  const clickPower = baseClickPower * comboMultiplier;

  useEffect(() => {
    if (!hydrated) return;
    const interval = setInterval(() => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (production > 0) {
        const gain = production / 4;
        setBiscuits(value => value + gain);
        setLifetime(value => value + gain);
      }
      setRest(value => {
        const challengeDrain = currentChallenge?.id === "naps" ? 3 : 1;
        const maxRest = currentChallenge?.id === "vacuum" ? 60 : 100;
        if (isNapping) {
          const recovery = 0.45 * (policy === "boxes" ? 1.35 : 1) * (ownedDecor.includes("perch") ? 1.25 : 1);
          return Math.min(maxRest, value + recovery);
        }
        const floor = ownedUpgrades.includes("sunbeam") ? 50 : 8;
        const drain = (hasTalent("barista") ? 0.025 : 0.035) * challengeDrain;
        return Math.max(floor, Math.min(maxRest, value - drain));
      });
      if (currentChallenge?.id !== "laser") {
        setZoomiesMeter(value => Math.min(100, value + (ownedResearch.includes("autopurr") ? 0.025 : 0.0125)));
      }
      if (timestamp - lastTapAt.current > 1600) setCombo(0);
    }, 250);
    return () => clearInterval(interval);
  }, [hydrated, production, isNapping, policy, ownedDecor, ownedUpgrades, ownedResearch, jobs, currentChallenge, hasTalent]);

  useEffect(() => {
    if (zoomiesMeter >= 100 && !zoomiesActive && currentChallenge?.id !== "laser") {
      const duration = ownedDecor.includes("garland") ? 15000 : 12000;
      setZoomiesUntil(Date.now() + duration);
      setZoomiesMeter(0);
      setZoomiesTriggered(value => value + 1);
      addLog("The Zoomies rattled every cup in the café.");
      showToast(`THE ZOOMIES! ${duration / 1000} seconds of magnificent chaos.`);
    }
  }, [zoomiesMeter, zoomiesActive, currentChallenge, ownedDecor, showToast, addLog]);

  useEffect(() => {
    if (!hydrated || chaos) return;
    const firstDelay = 420000 + Math.random() * 300000;
    const laterDelay = 540000 + Math.random() * 360000;
    const timer = setTimeout(() => {
      const events = [
        { title: "A suspicious box appeared!", copy: "It is humming. It may contain riches. It may contain another, smaller box." },
        { title: "Ingredient avalanche!", copy: "Marmalade knocked over the pantry and is pretending this was market research." },
        { title: "Portal in the espresso machine!", copy: "A paw is reaching through. It seems polite, but dimensionally confusing." },
      ];
      setChaos(events[chaosCount % events.length]);
    }, chaosCount === 0 ? firstDelay : laterDelay);
    return () => clearTimeout(timer);
  }, [hydrated, chaos, chaosCount]);

  const challengeProgress = currentChallenge ? Math.max(0, lifetime - challengeStart) : 0;
  useEffect(() => {
    if (activeChallenge !== null && currentChallenge && challengeProgress >= currentChallenge.goal) {
      const whiskerReward = activeChallenge === 8 ? 3 : activeChallenge === 7 ? 2 : 1;
      const yarnReward = activeChallenge === 8 ? 2 : 1;
      setCompletedLives(value => Math.max(value, activeChallenge + 1));
      setGoldenWhiskers(value => value + whiskerReward);
      setYarn(value => value + yarnReward);
      setActiveChallenge(null);
      addLog(`${currentChallenge.name} conquered. The council looked impressed.`);
      showToast(`Life conquered! +${whiskerReward} Whisker · +${yarnReward} Yarn.`);
    }
  }, [activeChallenge, currentChallenge, challengeProgress, showToast, addLog]);

  const handleBake = (event: React.PointerEvent<HTMLButtonElement>) => {
    const timestamp = Date.now();
    const nextCombo = timestamp - lastTapAt.current < 1300 ? Math.min(15, combo + 1) : 1;
    lastTapAt.current = timestamp;
    setCombo(nextCombo);
    const nextTap = tapCount + 1;
    let gain = baseClickPower * (1 + nextCombo * 0.05);
    if (ownedResearch.includes("rhythm") && nextTap % 10 === 0) gain *= 20;
    setTapCount(nextTap);
    setBiscuits(value => value + gain);
    setLifetime(value => value + gain);
    if (currentChallenge?.id !== "laser") setZoomiesMeter(value => Math.min(100, value + 0.55));
    const rect = event.currentTarget.getBoundingClientRect();
    const crumb = { id: timestamp, x: event.clientX - rect.left, y: event.clientY - rect.top, amount: `+${format(gain)}` };
    setCrumbs(value => [...value.slice(-5), crumb]);
    setTimeout(() => setCrumbs(value => value.filter(item => item.id !== crumb.id)), 850);
  };

  const buyJob = (job: Job) => {
    const cost = Math.floor(job.baseCost * Math.pow(1.15, jobs[job.id]));
    if (biscuits < cost) return;
    setBiscuits(value => value - cost);
    setJobs(value => ({ ...value, [job.id]: value[job.id] + 1 }));
    if (jobs[job.id] === 4) {
      addLog(`${job.name} talent unlocked: ${job.talent}.`);
      showToast(`${job.talent} unlocked!`);
    }
  };

  const buyUpgrade = (upgrade: typeof UPGRADES[number]) => {
    if (biscuits < upgrade.cost || ownedUpgrades.includes(upgrade.id)) return;
    setBiscuits(value => value - upgrade.cost);
    setOwnedUpgrades(value => [...value, upgrade.id]);
    addLog(`${upgrade.name} installed.`);
    showToast(`${upgrade.name} installed. The cats have unionized around it.`);
  };

  const buyResearch = (research: typeof RESEARCH[number]) => {
    if (insight < research.cost || ownedResearch.includes(research.id)) return;
    setInsight(value => value - research.cost);
    setOwnedResearch(value => [...value, research.id]);
    addLog(`${research.name} researched.`);
    showToast(`${research.name} researched!`);
  };

  const buyDecor = (item: typeof DECOR[number]) => {
    if (yarn < item.cost || ownedDecor.includes(item.id)) return;
    setYarn(value => value - item.cost);
    setOwnedDecor(value => [...value, item.id]);
    addLog(`${item.name} added to the café.`);
    showToast(`${item.name} placed! Very tasteful. Probably.`);
  };

  const orderTarget = 1200 * Math.pow(orderLevel + 1, 2);
  const orderProgress = Math.max(0, lifetime - orderStart);
  const claimOrder = () => {
    if (orderProgress < orderTarget) return;
    const reward = 1 + Math.floor(orderLevel / 3);
    setInsight(value => value + reward);
    setOrderLevel(value => value + 1);
    setOrderStart(lifetime);
    setOrdersCompleted(value => value + 1);
    addLog(`Community order #${orderLevel + 1} delivered.`);
    showToast(`Community order delivered! +${reward} Insight.`);
  };

  const resolveChaos = (brave: boolean) => {
    if (brave) {
      const reward = Math.max(200, production * 45 + clickPower * 50);
      setBiscuits(value => value + reward);
      setLifetime(value => value + reward);
      addLog(`A chaos event paid ${format(reward)} biscuits.`);
      showToast(`Fortune favors the floof: +${format(reward)} biscuits!`);
    } else {
      setRest(value => Math.min(100, value + 35));
      addLog("The crew wisely ignored a chaos event.");
      showToast("Crisis ignored. +35% energy.");
    }
    setChaos(null);
    setChaosCount(value => value + 1);
  };

  const prestigeReward = Math.floor(Math.sqrt(lifetime / 1000000));
  const prestige = () => {
    if (prestigeReward < 1) return;
    if (!window.confirm(`Trade this café for ${prestigeReward} Golden Whisker${prestigeReward === 1 ? "" : "s"}? Cats and biscuit upgrades reset; research, décor, Cat-alog, and Nine Lives stay.`)) return;
    setGoldenWhiskers(value => value + prestigeReward);
    setInsight(value => value + 1);
    setBiscuits(0); setLifetime(0); setJobs(emptyJobs); setOwnedUpgrades([]); setRest(100);
    setOrderStart(0); setOrderLevel(0); setPolicy(null); setActiveChallenge(null); setActiveTab("crew");
    addLog("The café ascended and reopened beneath a golden sky.");
    showToast("Grand reopening! Permanent power acquired.");
  };

  const startChallenge = (index: number) => {
    if (index !== completedLives || lifetime < 25000 || activeChallenge !== null) return;
    setActiveChallenge(index);
    setChallengeStart(lifetime);
    setShowLivesGuide(false);
    if (CHALLENGES[index].id === "laser") { setZoomiesUntil(0); setZoomiesMeter(0); }
    addLog(`Nine Lives trial started: ${CHALLENGES[index].name}.`);
    showToast(`${CHALLENGES[index].name} started. Only new biscuits count.`);
  };

  const cancelChallenge = () => {
    if (!currentChallenge) return;
    addLog(`${currentChallenge.name} was paused without penalty.`);
    setActiveChallenge(null);
    setChallengeStart(0);
    showToast("Trial paused. Your café is back to normal.");
  };

  const claimCat = (cat: typeof COLLECTIONS[number]) => {
    if (lifetime < cat.threshold || claimedCats.includes(cat.name)) return;
    setClaimedCats(value => [...value, cat.name]);
    setYarn(value => value + 1);
    addLog(`${cat.name} joined the Cat-alog.`);
    showToast(`${cat.name} officially met! +1 Golden Yarn.`);
  };

  const goals = [
    { id: "batch", title: "First Batch", detail: "Bake 100 lifetime biscuits", current: lifetime, target: 100, reward: "+1 Insight", rewardInsight: 1, rewardYarn: 0 },
    { id: "crew", title: "Full House", detail: "Recruit 10 working cats", current: totalCats, target: 10, reward: "+1 Yarn", rewardInsight: 0, rewardYarn: 1 },
    { id: "zoom", title: "Catch the Zoomies", detail: "Trigger the Zoomies once", current: zoomiesTriggered, target: 1, reward: "+1 Insight", rewardInsight: 1, rewardYarn: 0 },
    { id: "orders", title: "Neighborhood Hero", detail: "Deliver 3 community orders", current: ordersCompleted, target: 3, reward: "+2 Insight", rewardInsight: 2, rewardYarn: 0 },
    { id: "friends", title: "Cat Collector", detail: "Meet 3 Cat-alog friends", current: claimedCats.length, target: 3, reward: "+2 Yarn", rewardInsight: 0, rewardYarn: 2 },
  ];

  const claimGoal = (goal: typeof goals[number]) => {
    if (goal.current < goal.target || claimedGoals.includes(goal.id)) return;
    setClaimedGoals(value => [...value, goal.id]);
    setInsight(value => value + goal.rewardInsight);
    setYarn(value => value + goal.rewardYarn);
    addLog(`Goal complete: ${goal.title}.`);
    showToast(`${goal.title} complete! ${goal.reward}.`);
  };

  const locationProgress = nextLocation ? Math.min(100, ((lifetime - location.threshold) / (nextLocation.threshold - location.threshold)) * 100) : 100;
  const selectedChallenge = CHALLENGES[selectedLife];
  const tabs: [TabId, string, string][] = [
    ["crew", "Crew", "ฅ"], ["upgrades", "Upgrades", "♨"], ["research", "Research", "⌁"], ["collection", "Cat-alog", "★"], ["goals", "Goals", "✓"],
  ];

  return (
    <main className={`game-shell location-${locationIndex}`}>
      <header className="topbar">
        <div className="brand-mark"><span className="brand-paw">ฅ</span><div><strong>Cat Café</strong><em>INFINITE</em></div></div>
        <div className="resource-strip" aria-live="polite">
          <div className="resource-main"><span className="cookie-mini">✦</span><div><strong>{format(biscuits)}</strong><small>biscuits</small></div></div>
          <div className="rate"><span className="live-dot" /> {format(production)}/sec</div>
          <div className="currency" title="Permanent prestige currency">〰 {goldenWhiskers}<small> whiskers</small></div>
          <div className="currency" title="Cat-alog and challenge currency">⌁ {yarn}<small> yarn</small></div>
        </div>
        <button className="prestige-button" onClick={prestige} disabled={prestigeReward < 1} title={prestigeReward < 1 ? "Bake 1M lifetime biscuits first" : "Begin a grand reopening"}>Ascend <span>+{prestigeReward}</span></button>
      </header>

      <nav className="tabbar" aria-label="Café sections">
        {tabs.map(([id, label, icon]) => <button key={id} className={activeTab === id ? "active" : ""} onClick={() => setActiveTab(id)}><span>{icon}</span>{label}</button>)}
      </nav>

      <section className="game-grid">
        <section className="cafe-scene card">
          <div className="scene-topline">
            <div><span className="eyebrow">CURRENT CAFÉ</span><h1>{location.name}</h1></div>
            <span className="location-icon">{location.icon}</span>
          </div>
          <div className="scene-stage">
            <div className="awning" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
            <div className="scene-window" aria-hidden="true"><span>☾</span><i>✦</i></div>
            {ownedDecor.includes("garland") && <div className="star-garland" aria-hidden="true">✦ · ✦ · ✦ · ✦</div>}
            {ownedDecor.includes("perch") && <div className="window-perch" aria-hidden="true">▰</div>}
            {ownedDecor.includes("rug") && <div className="scene-rug" aria-hidden="true" />}
            <button className={`baker-cat ${zoomiesActive ? "zooming" : ""}`} onPointerDown={handleBake} aria-label={`Bake ${format(clickPower)} biscuits`}>
              <img src={`${PUBLIC_BASE}cats/marmalade.webp`} alt="Marmalade, an orange tabby baker holding a paw-shaped biscuit" draggable={false} />
              {crumbs.map(crumb => <span className="click-crumb" key={crumb.id} style={{ left: crumb.x, top: crumb.y }}>{crumb.amount}</span>)}
            </button>
            {ownedDecor.includes("bell") && <div className="counter-bell" aria-hidden="true">●</div>}
            <div className="bake-prompt"><strong>Tap Marmalade to bake</strong><span>+{format(clickPower)} per tap</span></div>
            <div className={`combo-chip ${combo > 1 ? "active" : ""}`}><span>Purrfect streak</span><strong>×{comboMultiplier.toFixed(2)}</strong><i style={{ width: `${combo / 15 * 100}%` }} /></div>
          </div>
          <div className="scene-controls">
            <div className={`zoomies-panel ${zoomiesActive ? "is-active" : ""} ${currentChallenge?.id === "laser" ? "is-disabled" : ""}`}>
              <div className="zoomies-copy"><span>⚡</span><div><strong>{currentChallenge?.id === "laser" ? "Zoomies blocked" : zoomiesActive ? "THE ZOOMIES!" : "Zoomies meter"}</strong><small>{currentChallenge?.id === "laser" ? "Disabled by this Nine Lives trial" : zoomiesActive ? `${Math.max(0, Math.ceil((zoomiesUntil - now) / 1000))}s remaining` : "A rare burst · 5× production"}</small></div></div>
              <div className="meter"><i style={{ width: `${zoomiesActive ? 100 : zoomiesMeter}%` }} /></div>
              {!zoomiesActive && currentChallenge?.id !== "laser" && <b>{Math.floor(zoomiesMeter)}%</b>}
            </div>
            <div className="expansion-track">
              <div><span>{nextLocation ? "Next café" : "Final location"}</span><strong>{nextLocation?.name || "Cosmic complete"}</strong></div>
              <div className="meter slim"><i style={{ width: `${locationProgress}%` }} /></div>
              <small>{nextLocation ? `${format(lifetime)} / ${format(nextLocation.threshold)}` : `${format(lifetime)} lifetime`}</small>
            </div>
          </div>
        </section>

        <section className="shop card">
          <div className="panel-heading">
            <div><span className="eyebrow">{activeTab === "crew" ? "RECRUIT & AUTOMATE" : activeTab === "upgrades" ? "TOOLS & DECOR" : activeTab === "research" ? "BIG CAT THOUGHTS" : activeTab === "collection" ? "DISCOVERED FLOOFS" : "CLEAR NEXT STEPS"}</span><h2>{activeTab === "crew" ? "Cat Crew" : activeTab === "upgrades" ? "Café Upgrades" : activeTab === "research" ? "Research Tree" : activeTab === "collection" ? "The Cat-alog" : "Café Goals"}</h2></div>
            {activeTab === "research" && <span className="insight-pill">✦ {insight} Insight</span>}
            {activeTab === "upgrades" && <span className="insight-pill">⌁ {yarn} Yarn</span>}
            {activeTab === "collection" && <span className="insight-pill">{discoveredCats}/{COLLECTIONS.length} found</span>}
            {activeTab === "goals" && <span className="insight-pill">{claimedGoals.length}/{goals.length} done</span>}
          </div>

          <div className="shop-scroll">
            {activeTab === "crew" && <div className="item-list">{JOBS.map(job => {
              const cost = Math.floor(job.baseCost * Math.pow(1.15, jobs[job.id]));
              const locked = lifetime < job.unlock;
              return <button key={job.id} className={`shop-item ${locked ? "locked" : ""}`} onClick={() => buyJob(job)} disabled={locked || biscuits < cost}>
                <span className="item-icon">{locked ? "?" : job.icon}</span>
                <span className="item-copy"><span><strong>{locked ? `Unlock at ${format(job.unlock)}` : job.name}</strong>{!locked && <b>×{jobs[job.id]}</b>}</span><small>{locked ? "Keep baking to meet this mysterious employee." : job.description}</small>{!locked && jobs[job.id] >= 5 && <em>✦ {job.talent}</em>}</span>
                {!locked && <span className="item-price"><strong>{format(cost)}</strong><small>+{format(job.rate)}/s</small></span>}
              </button>;
            })}</div>}

            {activeTab === "upgrades" && <>
              <div className="subsection-title"><span>Biscuit upgrades</span><small>Permanent until your next Ascension</small></div>
              <div className="compact-grid">{UPGRADES.map(upgrade => {
                const owned = ownedUpgrades.includes(upgrade.id);
                const locked = lifetime < upgrade.unlock;
                return <button key={upgrade.id} className={`upgrade-card ${locked ? "locked" : ""} ${owned ? "owned" : ""}`} disabled={owned || locked || biscuits < upgrade.cost} onClick={() => buyUpgrade(upgrade)}>
                  <span>{locked ? "?" : upgrade.icon}</span><div><strong>{locked ? `Unlock at ${format(upgrade.unlock)}` : upgrade.name}</strong><small>{locked ? "A paw-printed blueprint." : upgrade.description}</small></div><b>{owned ? "Owned" : format(upgrade.cost)}</b>
                </button>;
              })}</div>
              <div className="subsection-title decor-title"><span>Golden Yarn décor</span><small>Stays through Ascension</small></div>
              <div className="decor-grid">{DECOR.map(item => {
                const owned = ownedDecor.includes(item.id);
                return <button key={item.id} className={owned ? "owned" : ""} disabled={owned || yarn < item.cost} onClick={() => buyDecor(item)}><span>{item.icon}</span><strong>{item.name}</strong><small>{item.description}</small><b>{owned ? "Placed" : `${item.cost} Yarn`}</b></button>;
              })}</div>
            </>}

            {activeTab === "research" && <>
              <div className="research-grid">{RESEARCH.map(research => {
                const owned = ownedResearch.includes(research.id);
                return <button key={research.id} className={`research-card ${owned ? "owned" : ""}`} onClick={() => buyResearch(research)} disabled={owned || insight < research.cost}><span>{research.branch}</span><strong>{research.name}</strong><small>{research.description}</small><b>{owned ? "Researched" : `${research.cost} Insight`}</b></button>;
              })}</div>
              <div className={`council-card ${lifetime < 25000 ? "locked-system" : ""}`}>
                <div><span className="eyebrow">THE CAT COUNCIL</span><h3>{lifetime < 25000 ? "Convenes at 25K lifetime biscuits" : "Choose one active café policy"}</h3></div>
                {lifetime >= 25000 && <div className="policy-grid"><button className={policy === "fish" ? "selected" : ""} onClick={() => setPolicy("fish")}><strong>Fish Fridays</strong><small>+25% output</small></button><button className={policy === "boxes" ? "selected" : ""} onClick={() => setPolicy("boxes")}><strong>Boxes for All</strong><small>Naps recover 35% faster</small></button></div>}
              </div>
            </>}

            {activeTab === "collection" && <>
              <div className="collection-grid">{COLLECTIONS.map((cat, index) => {
                const unlocked = lifetime >= cat.threshold;
                const claimed = claimedCats.includes(cat.name);
                return <article className={`cat-card ${unlocked ? "collected" : ""}`} key={cat.name}>
                  <button className="cat-portrait" disabled={!unlocked} onClick={() => setSelectedCat(index)} aria-label={unlocked ? `View ${cat.name}` : cat.requirement}><img src={cat.image} alt="" /><span>{unlocked ? "View" : "Locked"}</span></button>
                  <div><strong>{unlocked ? cat.name : "Mystery cat"}</strong><small>{unlocked ? cat.type : cat.requirement}</small></div>
                  {unlocked && <button className="meet-button" disabled={claimed} onClick={() => claimCat(cat)}>{claimed ? "✓ Met" : "+1 Yarn"}</button>}
                </article>;
              })}</div>
              <button className="lives-summary" onClick={() => setShowLivesGuide(true)}>
                <span className="lives-number">{activeChallenge !== null ? "!" : `${completedLives}/9`}</span>
                <span><em>NINE LIVES TRIALS</em><strong>{activeChallenge !== null && currentChallenge ? `${currentChallenge.name} · ${Math.min(100, challengeProgress / currentChallenge.goal * 100).toFixed(0)}%` : completedLives === 9 ? "All nine lives conquered" : "Optional challenges with permanent rewards"}</strong><small>Your café stays intact. Only new biscuits count.</small></span>
                <b>{activeChallenge !== null ? "View trial" : "How it works →"}</b>
              </button>
            </>}

            {activeTab === "goals" && <>
              <div className="goal-list">{goals.map(goal => {
                const done = claimedGoals.includes(goal.id);
                const ready = goal.current >= goal.target;
                return <article className={`goal-card ${done ? "done" : ready ? "ready" : ""}`} key={goal.id}><span className="goal-check">{done ? "✓" : ready ? "!" : "○"}</span><div><strong>{goal.title}</strong><small>{goal.detail}</small><div className="meter slim"><i style={{ width: `${Math.min(100, goal.current / goal.target * 100)}%` }} /></div></div><span className="goal-progress">{format(Math.min(goal.current, goal.target))}/{format(goal.target)}</span><button disabled={!ready || done} onClick={() => claimGoal(goal)}>{done ? "Claimed" : goal.reward}</button></article>;
              })}</div>
              <div className="log-card"><span className="eyebrow">RECENT PURRS</span>{eventLog.map((entry, index) => <p key={`${entry}-${index}`}>✦ {entry}</p>)}</div>
            </>}
          </div>
        </section>
      </section>

      <section className="system-row">
        <article className="system-card nap-card"><div className="system-icon">☾</div><div className="system-copy"><span className="eyebrow">ENERGY</span><h3>{isNapping ? "Crew nap in progress" : "Cat crew energy"}</h3><div className="meter rest"><i style={{ width: `${rest}%` }} /></div><small>{Math.round(rest)}% · more energy means more output</small></div><button onClick={() => setIsNapping(value => !value)}>{isNapping ? "Wake gently" : "Group nap"}</button></article>
        <article className="system-card order-card"><div className="system-icon">▤</div><div className="system-copy"><span className="eyebrow">ORDER #{orderLevel + 1}</span><h3>{orderProgress >= orderTarget ? "Delivery ready!" : "Neighborhood biscuit drive"}</h3><div className="meter order"><i style={{ width: `${Math.min(100, orderProgress / orderTarget * 100)}%` }} /></div><small>{format(orderProgress)} / {format(orderTarget)} · reward: {1 + Math.floor(orderLevel / 3)} Insight</small></div><button onClick={claimOrder} disabled={orderProgress < orderTarget}>Deliver</button></article>
        {currentChallenge && <article className="system-card challenge-dock"><div className="system-icon">{currentChallenge.icon}</div><div className="system-copy"><span className="eyebrow">ACTIVE LIFE</span><h3>{currentChallenge.name}</h3><div className="meter challenge"><i style={{ width: `${Math.min(100, challengeProgress / currentChallenge.goal * 100)}%` }} /></div><small>{format(challengeProgress)} / {format(currentChallenge.goal)} · {currentChallenge.modifier}</small></div><button onClick={() => setShowLivesGuide(true)}>Details</button></article>}
      </section>

      <footer><span>Autosaved on this device</span><span>{format(lifetime)} lifetime · {totalCats} crew · {discoveredCats} friends</span></footer>

      {offlineMessage && <div className="modal-backdrop"><div className="event-modal offline-modal" role="dialog" aria-modal="true" aria-labelledby="offline-title"><span className="modal-icon">☾</span><span className="eyebrow">WELCOME BACK, BOSS CAT</span><h2 id="offline-title">Productive little loafs.</h2><p>{offlineMessage}</p><button onClick={() => setOfflineMessage("")}>Collect & continue</button></div></div>}
      {chaos && !offlineMessage && <div className="modal-backdrop"><div className="event-modal" role="dialog" aria-modal="true" aria-labelledby="chaos-title"><span className="modal-icon">!</span><span className="eyebrow">RARE CAFÉ CHAOS</span><h2 id="chaos-title">{chaos.title}</h2><p>{chaos.copy}</p><div className="event-actions"><button className="primary" onClick={() => resolveChaos(true)}>Poke it, obviously</button><button onClick={() => resolveChaos(false)}>Absolutely not</button></div></div></div>}
      {selectedCat !== null && <div className="modal-backdrop"><div className="cat-modal" role="dialog" aria-modal="true" aria-labelledby="cat-name"><button className="modal-close" onClick={() => setSelectedCat(null)} aria-label="Close cat profile">×</button><img src={COLLECTIONS[selectedCat].image} alt={`${COLLECTIONS[selectedCat].name}, ${COLLECTIONS[selectedCat].type}`} /><div><span className="eyebrow">CAT-ALOG FRIEND</span><h2 id="cat-name">{COLLECTIONS[selectedCat].name}</h2><strong>{COLLECTIONS[selectedCat].type}</strong><p>“{COLLECTIONS[selectedCat].quote}”</p><small>Every discovered cat permanently adds +2% production.</small></div></div></div>}
      {showLivesGuide && <div className="modal-backdrop"><div className="lives-modal" role="dialog" aria-modal="true" aria-labelledby="lives-title"><button className="modal-close" onClick={() => setShowLivesGuide(false)} aria-label="Close Nine Lives guide">×</button><div className="lives-header"><span className="lives-seal">9</span><div><span className="eyebrow">OPTIONAL LONG-TERM CHALLENGES</span><h2 id="lives-title">Nine Lives Trials</h2><p>Your café, cats, and upgrades stay intact. Start a trial and bake its target in <strong>new</strong> biscuits while one modifier is active. Cancel any time without losing anything.</p></div></div><div className="lives-body"><div className="life-selector" role="tablist" aria-label="Nine Lives trials">{CHALLENGES.map((life, index) => <button role="tab" aria-selected={selectedLife === index} key={life.id} className={`${selectedLife === index ? "selected" : ""} ${index < completedLives ? "done" : ""} ${index === activeChallenge ? "active" : ""}`} onClick={() => setSelectedLife(index)}><span>{index < completedLives ? "✓" : life.icon}</span><b>{life.name}</b></button>)}</div><div className="life-detail"><span className="life-detail-icon">{selectedChallenge.icon}</span><span className="eyebrow">LIFE {selectedLife + 1} OF 9</span><h3>{selectedChallenge.name}</h3><div className="modifier-box"><small>TRIAL RULE</small><strong>{selectedChallenge.modifier}</strong></div><dl><div><dt>Fresh-biscuit goal</dt><dd>{format(selectedChallenge.goal)}</dd></div><div><dt>Permanent reward</dt><dd>{selectedChallenge.reward}</dd></div></dl>{selectedLife < completedLives ? <button disabled>✓ Conquered</button> : activeChallenge === selectedLife ? <><div className="active-trial-progress"><div className="meter"><i style={{ width: `${Math.min(100, challengeProgress / selectedChallenge.goal * 100)}%` }} /></div><span>{format(challengeProgress)} / {format(selectedChallenge.goal)}</span></div><button className="danger" onClick={cancelChallenge}>Pause this trial</button></> : <button disabled={selectedLife !== completedLives || lifetime < 25000 || activeChallenge !== null} onClick={() => startChallenge(selectedLife)}>{lifetime < 25000 ? "Unlocks at 25K lifetime" : selectedLife !== completedLives ? "Complete earlier lives first" : activeChallenge !== null ? "Finish or pause active trial" : "Start this life"}</button>}</div></div></div></div>}
      {toast && <div className="toast" role="status">✦ {toast}</div>}
      {zoomiesActive && <div className="zoomies-streaks" aria-hidden="true"><i /><i /><i /><i /></div>}
    </main>
  );
}
