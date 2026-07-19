"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type JobId = "baker" | "barista" | "delivery" | "catfluencer" | "quantum";
type TabId = "crew" | "upgrades" | "research" | "collection";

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

const JOBS: Job[] = [
  { id: "baker", name: "Biscuit Baker", icon: "ฅ", description: "Kneads with extremely clean paws.", talent: "Speedy Paws · +25% crew output", baseCost: 15, rate: 0.8, unlock: 0 },
  { id: "barista", name: "Catpuccino Barista", icon: "☕", description: "Draws tiny fish in the foam.", talent: "Nap Genius · rest drains 30% slower", baseCost: 120, rate: 6, unlock: 80 },
  { id: "delivery", name: "Delivery Cat", icon: "➜", description: "Boxes are both vehicle and snack.", talent: "Express Toe Beans · clicks gain +50%", baseCost: 950, rate: 38, unlock: 700 },
  { id: "catfluencer", name: "Catfluencer", icon: "✦", description: "Turns purrs into recurring revenue.", talent: "Celebrity Floof · all jobs gain +35%", baseCost: 9000, rate: 240, unlock: 6000 },
  { id: "quantum", name: "Quantum Kitten", icon: "∞", description: "Bakes and does not bake simultaneously.", talent: "Schrödinger’s Shift · doubles Zoomies", baseCost: 110000, rate: 1800, unlock: 75000 },
];

const UPGRADES = [
  { id: "oven", name: "Warmest Oven", icon: "♨", description: "All cats bake 2× faster.", cost: 350, unlock: 120 },
  { id: "mittens", name: "Clicky Mittens", icon: "✋", description: "Your taps make 5× more biscuits.", cost: 900, unlock: 450 },
  { id: "fish", name: "Premium Fish Breaks", icon: "◇", description: "Rested production bonus is doubled.", cost: 6500, unlock: 3000 },
  { id: "boxes", name: "Ergonomic Boxes", icon: "□", description: "Offline earnings cap increases to 12 hours.", cost: 18000, unlock: 9000 },
  { id: "wifi", name: "Interdimensional Wi-Fi", icon: "⌁", description: "Every job tier boosts the next by 10%.", cost: 85000, unlock: 40000 },
  { id: "sunbeam", name: "Bottled Sunbeams", icon: "☀", description: "Cats never fall below 50% rest.", cost: 420000, unlock: 200000 },
];

const RESEARCH = [
  { id: "pawnomics", name: "Paw-nomics", branch: "Production", description: "+40% automatic production.", cost: 1 },
  { id: "autopurr", name: "Auto-purr", branch: "Automation", description: "Zoomies meter fills 2× faster.", cost: 2 },
  { id: "dreams", name: "Shared Dreams", branch: "Offline", description: "Offline earnings improve from 25% to 60%.", cost: 2 },
  { id: "rhythm", name: "Biscuit Rhythm", branch: "Active", description: "Every 10th tap is worth 20 taps.", cost: 3 },
];

const LOCATIONS = [
  { name: "Tiny Apartment", threshold: 0, icon: "⌂", multiplier: 1 },
  { name: "Corner Cat Café", threshold: 1500, icon: "☕", multiplier: 1.5 },
  { name: "Cat Tower", threshold: 25000, icon: "▥", multiplier: 2.25 },
  { name: "Moon Colony", threshold: 500000, icon: "☾", multiplier: 3.5 },
  { name: "Cosmic Cat Kingdom", threshold: 10000000, icon: "✦", multiplier: 6 },
];

const COLLECTIONS = [
  { name: "Marmalade", type: "Orange Tabby", requirement: "Bake 100 biscuits", threshold: 100, icon: "🐈" },
  { name: "Mochi", type: "Cloud Persian", requirement: "Hire 10 cats", threshold: 1500, icon: "☁" },
  { name: "Bean", type: "Tuxedo Courier", requirement: "Reach the Cat Café", threshold: 5000, icon: "◆" },
  { name: "Pixel", type: "Glitch Shorthair", requirement: "Discover Cat Tower", threshold: 25000, icon: "▦" },
  { name: "Nova", type: "Legendary Starcat", requirement: "Bake 1M biscuits", threshold: 1000000, icon: "★" },
  { name: "???", type: "Void Floof", requirement: "Reach the cosmos", threshold: 10000000, icon: "?" },
];

const CHALLENGES = [
  "No Thumbs", "Mandatory Naps", "One Cat Army", "Fussy Customers", "Tiny Oven", "No Wi-Fi", "Laser Pointer", "The Vacuum", "Final Meow",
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
  const [goldenWhiskers, setGoldenWhiskers] = useState(0);
  const [insight, setInsight] = useState(0);
  const [rest, setRest] = useState(100);
  const [isNapping, setIsNapping] = useState(false);
  const [zoomiesMeter, setZoomiesMeter] = useState(0);
  const [zoomiesUntil, setZoomiesUntil] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>("crew");
  const [policy, setPolicy] = useState<"fish" | "boxes" | null>(null);
  const [orderLevel, setOrderLevel] = useState(0);
  const [orderStart, setOrderStart] = useState(0);
  const [chaos, setChaos] = useState<null | { title: string; copy: string }>(null);
  const [chaosCount, setChaosCount] = useState(0);
  const [completedLives, setCompletedLives] = useState(0);
  const [activeChallenge, setActiveChallenge] = useState<number | null>(null);
  const [challengeStart, setChallengeStart] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState("");
  const [offlineMessage, setOfflineMessage] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [crumbs, setCrumbs] = useState<{ id: number; x: number; y: number; amount: string }[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("cat-cafe-infinite-save-v1");
      if (raw) {
        const save = JSON.parse(raw);
        const savedJobs = { ...emptyJobs, ...(save.jobs || {}) };
        const savedUpgrades = save.ownedUpgrades || [];
        const savedResearch = save.ownedResearch || [];
        const base = JOBS.reduce((sum, job) => sum + savedJobs[job.id] * job.rate, 0);
        const awaySeconds = Math.max(0, (Date.now() - (save.savedAt || Date.now())) / 1000);
        const cap = savedUpgrades.includes("boxes") ? 43200 : 28800;
        const offlineRate = savedResearch.includes("dreams") ? 0.6 : 0.25;
        const earned = Math.min(awaySeconds, cap) * base * offlineRate * (1 + (save.goldenWhiskers || 0) * 0.1);
        setBiscuits((save.biscuits || 0) + earned);
        setLifetime((save.lifetime || 0) + earned);
        setJobs(savedJobs);
        setOwnedUpgrades(savedUpgrades);
        setOwnedResearch(savedResearch);
        setGoldenWhiskers(save.goldenWhiskers || 0);
        setInsight(save.insight || 0);
        setOrderLevel(save.orderLevel || 0);
        setOrderStart(save.orderStart || 0);
        setPolicy(save.policy || null);
        setCompletedLives(save.completedLives || 0);
        if (earned >= 1) setOfflineMessage(`Your cats baked ${format(earned)} biscuits while you were away.`);
      }
    } catch { /* A corrupt save should never defeat a determined kitten. */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      localStorage.setItem("cat-cafe-infinite-save-v1", JSON.stringify({
        biscuits, lifetime, jobs, ownedUpgrades, ownedResearch, goldenWhiskers, insight,
        orderLevel, orderStart, policy, completedLives, savedAt: Date.now(),
      }));
    }, 500);
    return () => clearTimeout(timer);
  }, [biscuits, lifetime, jobs, ownedUpgrades, ownedResearch, goldenWhiskers, insight, orderLevel, orderStart, policy, completedLives, hydrated]);

  const totalCats = Object.values(jobs).reduce((a, b) => a + b, 0);
  const locationIndex = LOCATIONS.reduce((found, location, index) => lifetime >= location.threshold ? index : found, 0);
  const location = LOCATIONS[locationIndex];
  const nextLocation = LOCATIONS[locationIndex + 1];
  const zoomiesActive = zoomiesUntil > now;
  const hasTalent = (job: JobId) => jobs[job] >= 5;

  const multipliers = useMemo(() => {
    let global = location.multiplier * (1 + goldenWhiskers * 0.1);
    if (ownedUpgrades.includes("oven")) global *= 2;
    if (ownedResearch.includes("pawnomics")) global *= 1.4;
    if (hasTalent("baker")) global *= 1.25;
    if (hasTalent("catfluencer")) global *= 1.35;
    if (policy === "fish") global *= 1.25;
    if (activeChallenge !== null) global *= 0.55;
    return global;
  }, [location.multiplier, goldenWhiskers, ownedUpgrades, ownedResearch, jobs, policy, activeChallenge]);

  const production = useMemo(() => {
    let base = JOBS.reduce((sum, job, index) => {
      let rate = jobs[job.id] * job.rate;
      if (ownedUpgrades.includes("wifi") && index > 0) rate *= 1 + jobs[JOBS[index - 1].id] * 0.1;
      return sum + rate;
    }, 0);
    const restBonus = 0.5 + rest / 200;
    const restMultiplier = ownedUpgrades.includes("fish") ? restBonus * restBonus : restBonus;
    const napMultiplier = isNapping ? 0.2 : 1;
    const zoomMultiplier = zoomiesActive ? (hasTalent("quantum") ? 10 : 5) : 1;
    return base * multipliers * restMultiplier * napMultiplier * zoomMultiplier;
  }, [jobs, ownedUpgrades, rest, isNapping, zoomiesActive, multipliers]);

  const clickPower = useMemo(() => {
    let power = 1 + totalCats * 0.05;
    if (ownedUpgrades.includes("mittens")) power *= 5;
    if (hasTalent("delivery")) power *= 1.5;
    power *= 1 + goldenWhiskers * 0.1;
    if (zoomiesActive) power *= hasTalent("quantum") ? 10 : 5;
    return power;
  }, [totalCats, ownedUpgrades, jobs, goldenWhiskers, zoomiesActive]);

  useEffect(() => {
    if (!hydrated) return;
    const interval = setInterval(() => {
      setNow(Date.now());
      if (production > 0) {
        const gain = production / 10;
        setBiscuits(value => value + gain);
        setLifetime(value => value + gain);
      }
      setRest(value => {
        if (isNapping) return Math.min(100, value + 1.1);
        if (ownedUpgrades.includes("sunbeam")) return Math.max(50, value - (hasTalent("barista") ? 0.035 : 0.05));
        return Math.max(8, value - (hasTalent("barista") ? 0.035 : 0.05));
      });
      setZoomiesMeter(value => Math.min(100, value + (ownedResearch.includes("autopurr") ? 0.18 : 0.09)));
    }, 100);
    return () => clearInterval(interval);
  }, [hydrated, production, isNapping, ownedUpgrades, ownedResearch, jobs]);

  useEffect(() => {
    if (zoomiesMeter >= 100 && !zoomiesActive) {
      setZoomiesUntil(Date.now() + 12000);
      setZoomiesMeter(0);
      showToast("THE ZOOMIES! Production went feral for 12 seconds.");
    }
  }, [zoomiesMeter, zoomiesActive]);

  useEffect(() => {
    if (!hydrated || chaos) return;
    const timer = setTimeout(() => {
      const events = [
        { title: "A suspicious box appeared!", copy: "It is humming. It may contain riches. It may contain another, smaller box." },
        { title: "Ingredient avalanche!", copy: "Marmalade knocked over the pantry and is pretending this was market research." },
        { title: "Portal in the espresso machine!", copy: "A paw is reaching through. It seems polite, but dimensionally confusing." },
      ];
      setChaos(events[chaosCount % events.length]);
    }, chaosCount === 0 ? 18000 : 42000);
    return () => clearTimeout(timer);
  }, [hydrated, chaos, chaosCount]);

  const challengeTarget = activeChallenge === null ? 0 : 10000 * (activeChallenge + 1);
  const challengeProgress = activeChallenge === null ? 0 : lifetime - challengeStart;
  useEffect(() => {
    if (activeChallenge !== null && challengeProgress >= challengeTarget) {
      setCompletedLives(value => Math.max(value, activeChallenge + 1));
      setGoldenWhiskers(value => value + 1);
      setActiveChallenge(null);
      showToast("Life conquered! +1 Golden Whisker.");
    }
  }, [activeChallenge, challengeProgress, challengeTarget]);

  const handleBake = (event: React.PointerEvent<HTMLButtonElement>) => {
    const nextTap = tapCount + 1;
    let gain = clickPower;
    if (ownedResearch.includes("rhythm") && nextTap % 10 === 0) gain *= 20;
    setTapCount(nextTap);
    setBiscuits(value => value + gain);
    setLifetime(value => value + gain);
    setZoomiesMeter(value => Math.min(100, value + 3.8));
    const rect = event.currentTarget.getBoundingClientRect();
    const crumb = { id: Date.now(), x: event.clientX - rect.left, y: event.clientY - rect.top, amount: `+${format(gain)}` };
    setCrumbs(value => [...value.slice(-5), crumb]);
    setTimeout(() => setCrumbs(value => value.filter(item => item.id !== crumb.id)), 850);
  };

  const buyJob = (job: Job) => {
    const cost = Math.floor(job.baseCost * Math.pow(1.15, jobs[job.id]));
    if (biscuits < cost) return;
    setBiscuits(value => value - cost);
    setJobs(value => ({ ...value, [job.id]: value[job.id] + 1 }));
    if (jobs[job.id] === 4) showToast(`${job.talent} unlocked!`);
  };

  const buyUpgrade = (upgrade: typeof UPGRADES[number]) => {
    if (biscuits < upgrade.cost || ownedUpgrades.includes(upgrade.id)) return;
    setBiscuits(value => value - upgrade.cost);
    setOwnedUpgrades(value => [...value, upgrade.id]);
    showToast(`${upgrade.name} installed. The cats have unionized around it.`);
  };

  const buyResearch = (research: typeof RESEARCH[number]) => {
    if (insight < research.cost || ownedResearch.includes(research.id)) return;
    setInsight(value => value - research.cost);
    setOwnedResearch(value => [...value, research.id]);
    showToast(`${research.name} researched!`);
  };

  const orderTarget = 1200 * Math.pow(orderLevel + 1, 2);
  const orderProgress = Math.max(0, lifetime - orderStart);
  const claimOrder = () => {
    if (orderProgress < orderTarget) return;
    const reward = 1 + Math.floor(orderLevel / 3);
    setInsight(value => value + reward);
    setOrderLevel(value => value + 1);
    setOrderStart(lifetime);
    showToast(`Community order delivered! +${reward} Insight.`);
  };

  const resolveChaos = (brave: boolean) => {
    if (brave) {
      const reward = Math.max(200, production * 45 + clickPower * 50);
      setBiscuits(value => value + reward);
      setLifetime(value => value + reward);
      showToast(`Fortune favors the floof: +${format(reward)} biscuits!`);
    } else {
      setRest(value => Math.min(100, value + 35));
      showToast("Crisis ignored. The cats respect your boundaries. +35% rest.");
    }
    setChaos(null);
    setChaosCount(value => value + 1);
  };

  const prestigeReward = Math.floor(Math.sqrt(lifetime / 1000000));
  const prestige = () => {
    if (prestigeReward < 1) return;
    if (!window.confirm(`Trade this café for ${prestigeReward} Golden Whisker${prestigeReward === 1 ? "" : "s"}? Cats and basic upgrades will reset.`)) return;
    setGoldenWhiskers(value => value + prestigeReward);
    setInsight(value => value + 1);
    setBiscuits(0); setLifetime(0); setJobs(emptyJobs); setOwnedUpgrades([]); setRest(100);
    setOrderStart(0); setOrderLevel(0); setPolicy(null); setActiveTab("crew");
    showToast("A new café opens beneath a very golden sky.");
  };

  const startChallenge = (index: number) => {
    if (index > completedLives || lifetime < 25000) return;
    setActiveChallenge(index);
    setChallengeStart(lifetime);
    showToast(`Nine Lives challenge started: ${CHALLENGES[index]}. Output is halved.`);
  };

  const locationProgress = nextLocation ? Math.min(100, ((lifetime - location.threshold) / (nextLocation.threshold - location.threshold)) * 100) : 100;

  return (
    <main className={`game-shell location-${locationIndex}`}>
      <header className="topbar">
        <div className="brand-mark"><span className="brand-paw">ฅ</span><div><strong>Cat Café</strong><em>INFINITE</em></div></div>
        <div className="resource-strip" aria-live="polite">
          <div className="resource-main"><span className="cookie-mini">✦</span><div><strong>{format(biscuits)}</strong><small>biscuits</small></div></div>
          <div className="rate"><span className="live-dot" /> {format(production)}/sec</div>
          <div className="whiskers" title="Permanent prestige currency">〰 {goldenWhiskers} <small>whiskers</small></div>
        </div>
        <button className="prestige-button" onClick={prestige} disabled={prestigeReward < 1} title={prestigeReward < 1 ? "Bake 1M lifetime biscuits first" : "Begin a grand reopening"}>
          Ascend <span>+{prestigeReward}</span>
        </button>
      </header>

      <nav className="tabbar" aria-label="Café sections">
        {([ ["crew", "Cat Crew"], ["upgrades", "Upgrades"], ["research", "Research"], ["collection", "Cat-alog"] ] as [TabId, string][]).map(([id, label]) => (
          <button key={id} className={activeTab === id ? "active" : ""} onClick={() => setActiveTab(id)}>{label}</button>
        ))}
      </nav>

      <section className="game-grid">
        <section className="café-scene card">
          <div className="scene-topline">
            <div><span className="eyebrow">CURRENT CAFÉ</span><h1>{location.name}</h1></div>
            <span className="location-icon">{location.icon}</span>
          </div>
          <div className="awning" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
          <div className="scene-window" aria-hidden="true"><span className="moon">☾</span><span className="star one">✦</span><span className="star two">·</span></div>
          <div className="shelf" aria-hidden="true"><span>♨</span><span>▱</span><span>♨</span></div>
          <button className={`baker-cat ${zoomiesActive ? "zooming" : ""}`} onPointerDown={handleBake} aria-label={`Bake ${format(clickPower)} biscuits`}>
            <span className="cat-tail" />
            <span className="cat-body"><i className="apron">✦</i></span>
            <span className="cat-head"><i className="ear left"/><i className="ear right"/><i className="eye left"/><i className="eye right"/><i className="nose"/><i className="whisker left"/><i className="whisker right"/></span>
            <span className="chef-hat"><i/><i/><i/></span>
            {crumbs.map(crumb => <span className="click-crumb" key={crumb.id} style={{ left: crumb.x, top: crumb.y }}>{crumb.amount}</span>)}
          </button>
          <div className="rolling-pin" aria-hidden="true">•━━━━•</div>
          <div className="bake-prompt"><strong>Tap Marmalade to bake!</strong><span>+{format(clickPower)} per tap</span></div>
          <div className={`zoomies-panel ${zoomiesActive ? "is-active" : ""}`}>
            <div className="zoomies-copy"><span>⚡</span><div><strong>{zoomiesActive ? "THE ZOOMIES!" : "Zoomies meter"}</strong><small>{zoomiesActive ? `${Math.max(0, Math.ceil((zoomiesUntil - now) / 1000))}s of magnificent chaos` : "Tap to unleash 5× production"}</small></div></div>
            <div className="meter"><i style={{ width: `${zoomiesActive ? 100 : zoomiesMeter}%` }} /></div>
          </div>
          {nextLocation && <div className="expansion-track"><div><span>Next stop</span><strong>{nextLocation.name}</strong></div><div className="meter slim"><i style={{ width: `${locationProgress}%` }} /></div><small>{format(lifetime)} / {format(nextLocation.threshold)} lifetime</small></div>}
        </section>

        <section className="shop card">
          <div className="panel-heading">
            <div><span className="eyebrow">{activeTab === "crew" ? "RECRUIT & AUTOMATE" : activeTab === "upgrades" ? "SPEND WISELY-ISH" : activeTab === "research" ? "BIG CAT THOUGHTS" : "DISCOVERED FLOOFS"}</span><h2>{activeTab === "crew" ? "Cat Crew" : activeTab === "upgrades" ? "Café Upgrades" : activeTab === "research" ? "Research Tree" : "The Cat-alog"}</h2></div>
            {activeTab === "research" && <span className="insight-pill">✦ {insight} Insight</span>}
            {activeTab === "collection" && <span className="insight-pill">{COLLECTIONS.filter(item => lifetime >= item.threshold).length}/{COLLECTIONS.length}</span>}
          </div>

          <div className="shop-scroll">
            {activeTab === "crew" && JOBS.map(job => {
              const cost = Math.floor(job.baseCost * Math.pow(1.15, jobs[job.id]));
              const locked = lifetime < job.unlock;
              return <button key={job.id} className={`shop-item ${locked ? "locked" : ""}`} onClick={() => buyJob(job)} disabled={locked || biscuits < cost}>
                <span className="item-icon">{locked ? "?" : job.icon}</span>
                <span className="item-copy"><span><strong>{locked ? `Unlock at ${format(job.unlock)}` : job.name}</strong>{!locked && <b>×{jobs[job.id]}</b>}</span><small>{locked ? "Keep baking to meet this mysterious employee." : job.description}</small>{!locked && jobs[job.id] >= 5 && <em>✦ {job.talent}</em>}</span>
                {!locked && <span className="item-price"><strong>{format(cost)}</strong><small>+{format(job.rate)}/s</small></span>}
              </button>;
            })}

            {activeTab === "upgrades" && UPGRADES.map(upgrade => {
              const owned = ownedUpgrades.includes(upgrade.id);
              const locked = lifetime < upgrade.unlock;
              return <button key={upgrade.id} className={`shop-item upgrade ${locked ? "locked" : ""} ${owned ? "owned" : ""}`} disabled={owned || locked || biscuits < upgrade.cost} onClick={() => buyUpgrade(upgrade)}>
                <span className="item-icon">{locked ? "?" : upgrade.icon}</span>
                <span className="item-copy"><span><strong>{locked ? `Secret upgrade · ${format(upgrade.unlock)}` : upgrade.name}</strong></span><small>{locked ? "The blueprint is covered in paw prints." : upgrade.description}</small></span>
                <span className="item-price"><strong>{owned ? "OWNED" : format(upgrade.cost)}</strong></span>
              </button>;
            })}

            {activeTab === "research" && <>
              <div className="research-grid">
                {RESEARCH.map(research => {
                  const owned = ownedResearch.includes(research.id);
                  return <button key={research.id} className={`research-card ${owned ? "owned" : ""}`} onClick={() => buyResearch(research)} disabled={owned || insight < research.cost}>
                    <span>{research.branch}</span><strong>{research.name}</strong><small>{research.description}</small><b>{owned ? "Researched" : `${research.cost} Insight`}</b>
                  </button>;
                })}
              </div>
              <div className={`council-card ${lifetime < 25000 ? "locked-system" : ""}`}>
                <span className="eyebrow">THE CAT COUNCIL</span><h3>{lifetime < 25000 ? "Convenes at 25K lifetime biscuits" : "Choose today’s very serious policy"}</h3>
                {lifetime >= 25000 && <div className="policy-grid">
                  <button className={policy === "fish" ? "selected" : ""} onClick={() => setPolicy("fish")}><strong>Fish Fridays</strong><small>+25% output, but naps recover slower</small></button>
                  <button className={policy === "boxes" ? "selected" : ""} onClick={() => setPolicy("boxes")}><strong>Boxes for All</strong><small>+35% rest recovery while napping</small></button>
                </div>}
              </div>
            </>}

            {activeTab === "collection" && <>
              <div className="collection-grid">
                {COLLECTIONS.map(cat => {
                  const unlocked = lifetime >= cat.threshold;
                  return <article className={unlocked ? "collected" : ""} key={cat.name}><span>{unlocked ? cat.icon : "?"}</span><strong>{unlocked ? cat.name : "Unknown Cat"}</strong><small>{unlocked ? cat.type : cat.requirement}</small></article>;
                })}
              </div>
              <div className="lives-card">
                <div><span className="eyebrow">NINE LIVES</span><h3>Challenge shelf</h3><p>Each life halves output and asks for a fresh biscuit target. Win a permanent Golden Whisker.</p></div>
                <div className="life-pips">{CHALLENGES.map((name, index) => <button key={name} title={name} className={index < completedLives ? "done" : index === activeChallenge ? "active" : ""} disabled={lifetime < 25000 || index > completedLives || activeChallenge !== null} onClick={() => startChallenge(index)}>{index + 1}</button>)}</div>
                {activeChallenge !== null && <div className="challenge-progress"><span>{CHALLENGES[activeChallenge]}</span><div className="meter slim"><i style={{ width: `${Math.min(100, challengeProgress / challengeTarget * 100)}%` }}/></div><small>{format(challengeProgress)} / {format(challengeTarget)}</small></div>}
              </div>
            </>}
          </div>
        </section>
      </section>

      <section className="system-row">
        <article className="system-card nap-card">
          <div className="system-icon">☾</div><div className="system-copy"><span className="eyebrow">NAP MANAGEMENT</span><h3>{isNapping ? "The crew is snoozing" : "Energy of the cat crew"}</h3><div className="meter rest"><i style={{ width: `${rest}%` }}/></div><small>{Math.round(rest)}% rested · higher rest means more output</small></div>
          <button onClick={() => setIsNapping(value => !value)}>{isNapping ? "Wake gently" : "Group nap"}</button>
        </article>
        <article className="system-card order-card">
          <div className="system-icon">▤</div><div className="system-copy"><span className="eyebrow">COMMUNITY ORDER #{orderLevel + 1}</span><h3>{orderProgress >= orderTarget ? "Delivery ready!" : "Bake for the neighborhood"}</h3><div className="meter order"><i style={{ width: `${Math.min(100, orderProgress / orderTarget * 100)}%` }}/></div><small>{format(orderProgress)} / {format(orderTarget)} biscuits · reward: {1 + Math.floor(orderLevel / 3)} Insight</small></div>
          <button onClick={claimOrder} disabled={orderProgress < orderTarget}>Deliver</button>
        </article>
      </section>

      <footer><span>Autosaved locally · the cats remember everything</span><span>Lifetime baked: {format(lifetime)} · Crew: {totalCats}</span></footer>

      {offlineMessage && <div className="modal-backdrop"><div className="event-modal offline-modal"><span className="modal-icon">☾</span><span className="eyebrow">WELCOME BACK, BOSS CAT</span><h2>Productive little loafs.</h2><p>{offlineMessage}</p><button onClick={() => setOfflineMessage("")}>Collect & continue</button></div></div>}
      {chaos && !offlineMessage && <div className="modal-backdrop"><div className="event-modal"><span className="modal-icon">!</span><span className="eyebrow">CAFÉ CHAOS</span><h2>{chaos.title}</h2><p>{chaos.copy}</p><div className="event-actions"><button className="primary" onClick={() => resolveChaos(true)}>Poke it, obviously</button><button onClick={() => resolveChaos(false)}>Absolutely not</button></div></div></div>}
      {toast && <div className="toast" role="status">✦ {toast}</div>}
      {zoomiesActive && <div className="zoomies-streaks" aria-hidden="true"><i/><i/><i/><i/></div>}
    </main>
  );
}
