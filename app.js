const {
  useState,
  useEffect,
  useCallback,
  useRef
} = React;
const STORAGE_KEY = "missions-du-jour-data";
const EMOJI_CHOICES = ["🧘", "🏃", "📖", "💧", "😴", "✍️", "🎨", "🧹", "📞", "🚶", "🥗", "🎯", "☀️", "🌙", "💪", "🧠"];
const defaultData = {
  fixedMissions: [{
    id: "m1",
    emoji: "🧘",
    name: "Méditation",
    points: 10
  }, {
    id: "m2",
    emoji: "🏃",
    name: "Sport",
    points: 15
  }, {
    id: "m3",
    emoji: "📖",
    name: "Lecture",
    points: 10
  }, {
    id: "m4",
    emoji: "💧",
    name: "Boire de l'eau",
    points: 5
  }],
  bonusPool: [{
    id: "b1",
    emoji: "🚶",
    name: "Marche 15 min",
    points: 8
  }, {
    id: "b2",
    emoji: "🧹",
    name: "Ranger un espace",
    points: 6
  }, {
    id: "b3",
    emoji: "📞",
    name: "Appeler un proche",
    points: 8
  }, {
    id: "b4",
    emoji: "✍️",
    name: "Écrire 5 min",
    points: 8
  }],
  rewardsPool: [{
    id: "r1",
    emoji: "🍫",
    name: "Petit plaisir sucré",
    cost: 15
  }, {
    id: "r2",
    emoji: "🎬",
    name: "Soirée film au choix",
    cost: 40
  }, {
    id: "r3",
    emoji: "🛍️",
    name: "Un achat plaisir",
    cost: 120
  }],
  days: {},
  redemptions: []
};
function dateKey(d) {
  const y = d.getFullYear(),
    m = String(d.getMonth() + 1).padStart(2, "0"),
    day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function prettyDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
}
function computeStreak(days) {
  let streak = 0,
    d = new Date(),
    key = dateKey(d);
  if (days[key] && days[key].doneIds.length > 0) streak++;
  d.setDate(d.getDate() - 1);
  while (true) {
    key = dateKey(d);
    if (days[key] && days[key].doneIds.length > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return streak;
}
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}
function newId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
function motivationLine(done, total, streak) {
  if (total === 0) return "Ajoute ta première mission pour commencer.";
  if (done === 0) return streak > 0 ? "Ta série t'attend, une petite mission suffit." : "Une première mission, et c'est parti.";
  if (done < total) return "Bien engagé, encore un peu.";
  return "Toutes tes missions sont faites. Belle journée.";
}
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...defaultData,
        ...parsed,
        rewardsPool: parsed.rewardsPool || defaultData.rewardsPool,
        redemptions: parsed.redemptions || []
      };
    }
  } catch (e) {}
  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultData));
  return defaultData;
}
function App() {
  const [data, setData] = useState(loadData);
  const [tab, setTab] = useState("today");
  const [addingBonus, setAddingBonus] = useState(false);
  const [editSection, setEditSection] = useState("fixed");
  const [formOpen, setFormOpen] = useState(null);
  const [rewardFormOpen, setRewardFormOpen] = useState(null);
  const [celebrate, setCelebrate] = useState(false);
  const [rewardCelebrate, setRewardCelebrate] = useState(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);
  const persist = useCallback(updater => {
    setData(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  }, []);
  const todayKey = dateKey(new Date());
  const today = data.days[todayKey] || {
    activeBonusIds: [],
    doneIds: []
  };
  const streak = computeStreak(data.days);
  const allMissionsById = {};
  data.fixedMissions.forEach(m => allMissionsById[m.id] = m);
  data.bonusPool.forEach(m => allMissionsById[m.id] = m);
  const pointsToday = today.doneIds.reduce((s, id) => s + (allMissionsById[id]?.points || 0), 0);
  function updateToday(mutator) {
    persist(prev => {
      const cur = prev.days[todayKey] || {
        activeBonusIds: [],
        doneIds: []
      };
      const next = mutator({
        ...cur,
        doneIds: [...cur.doneIds],
        activeBonusIds: [...cur.activeBonusIds]
      });
      return {
        ...prev,
        days: {
          ...prev.days,
          [todayKey]: next
        }
      };
    });
  }
  function toggleDone(id) {
    updateToday(day => {
      day.doneIds = day.doneIds.includes(id) ? day.doneIds.filter(x => x !== id) : [...day.doneIds, id];
      return day;
    });
  }
  const wasCompleteRef = useRef(data.fixedMissions.length > 0 && data.fixedMissions.every(m => today.doneIds.includes(m.id)));
  useEffect(() => {
    const isComplete = data.fixedMissions.length > 0 && data.fixedMissions.every(m => today.doneIds.includes(m.id));
    if (isComplete && !wasCompleteRef.current) {
      setCelebrate(true);
      if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
      const t = setTimeout(() => setCelebrate(false), 1800);
      wasCompleteRef.current = isComplete;
      return () => clearTimeout(t);
    }
    wasCompleteRef.current = isComplete;
  }, [today.doneIds, data.fixedMissions]);
  const totalEarned = Object.values(data.days).reduce((s, day) => s + day.doneIds.reduce((s2, id) => s2 + (allMissionsById[id]?.points || 0), 0), 0);
  const totalSpent = data.redemptions.reduce((s, r) => s + r.cost, 0);
  const balance = totalEarned - totalSpent;
  const redemptionsCountRef = useRef(data.redemptions.length);
  useEffect(() => {
    if (data.redemptions.length > redemptionsCountRef.current) {
      setRewardCelebrate(data.redemptions[data.redemptions.length - 1]);
      if (navigator.vibrate) navigator.vibrate([20, 40, 20, 40, 20]);
      const t = setTimeout(() => setRewardCelebrate(null), 1800);
      redemptionsCountRef.current = data.redemptions.length;
      return () => clearTimeout(t);
    }
    redemptionsCountRef.current = data.redemptions.length;
  }, [data.redemptions]);
  function redeemReward(reward) {
    persist(prev => {
      const earned = Object.values(prev.days).reduce((s, day) => s + day.doneIds.reduce((s2, id) => {
        const m = prev.fixedMissions.find(x => x.id === id) || prev.bonusPool.find(x => x.id === id);
        return s2 + (m?.points || 0);
      }, 0), 0);
      const spent = prev.redemptions.reduce((s, r) => s + r.cost, 0);
      if (earned - spent < reward.cost) return prev;
      return {
        ...prev,
        redemptions: [...prev.redemptions, {
          id: newId("rdm"),
          emoji: reward.emoji,
          name: reward.name,
          cost: reward.cost,
          at: Date.now()
        }]
      };
    });
  }
  function saveReward(reward) {
    persist(prev => {
      const exists = prev.rewardsPool.some(r => r.id === reward.id);
      const nextList = exists ? prev.rewardsPool.map(r => r.id === reward.id ? reward : r) : [...prev.rewardsPool, {
        ...reward,
        id: newId("r")
      }];
      return {
        ...prev,
        rewardsPool: nextList
      };
    });
    setRewardFormOpen(null);
  }
  function deleteReward(id) {
    persist(prev => ({
      ...prev,
      rewardsPool: prev.rewardsPool.filter(r => r.id !== id)
    }));
  }
  function addBonusToToday(id) {
    updateToday(day => {
      if (!day.activeBonusIds.includes(id)) day.activeBonusIds = [...day.activeBonusIds, id];
      return day;
    });
    setAddingBonus(false);
  }
  function removeBonusFromToday(id) {
    updateToday(day => {
      day.activeBonusIds = day.activeBonusIds.filter(x => x !== id);
      day.doneIds = day.doneIds.filter(x => x !== id);
      return day;
    });
  }
  function saveMission(section, mission) {
    const key = section === "fixed" ? "fixedMissions" : "bonusPool";
    persist(prev => {
      const list = prev[key];
      const exists = list.some(m => m.id === mission.id);
      const nextList = exists ? list.map(m => m.id === mission.id ? mission : m) : [...list, {
        ...mission,
        id: newId(section)
      }];
      return {
        ...prev,
        [key]: nextList
      };
    });
    setFormOpen(null);
  }
  function deleteMission(section, id) {
    const key = section === "fixed" ? "fixedMissions" : "bonusPool";
    persist(prev => ({
      ...prev,
      [key]: prev[key].filter(m => m.id !== id)
    }));
  }
  const activeBonusMissions = today.activeBonusIds.map(id => data.bonusPool.find(m => m.id === id)).filter(Boolean);
  const availableBonus = data.bonusPool.filter(m => !today.activeBonusIds.includes(m.id));
  const fixedDoneCount = data.fixedMissions.filter(m => today.doneIds.includes(m.id)).length;
  const historyEntries = Object.keys(data.days).sort((a, b) => a < b ? 1 : -1).slice(0, 21).map(key => {
    const day = data.days[key];
    const pts = day.doneIds.reduce((s, id) => s + (allMissionsById[id]?.points || 0), 0);
    const fixedDone = data.fixedMissions.filter(m => day.doneIds.includes(m.id)).length;
    return {
      key,
      pts,
      fixedDone,
      total: data.fixedMissions.length
    };
  });
  const weekActiveDays = Object.keys(data.days).filter(key => {
    const diff = (new Date() - new Date(key)) / 86400000;
    return diff >= 0 && diff < 7 && data.days[key].doneIds.length > 0;
  }).length;
  return /*#__PURE__*/React.createElement("div", {
    className: "app"
  }, tab === "today" && /*#__PURE__*/React.createElement("div", {
    className: "screen"
  }, /*#__PURE__*/React.createElement("div", {
    className: "topline"
  }, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, prettyDate(todayKey)), streak > 0 && /*#__PURE__*/React.createElement("span", {
    className: "streak"
  }, "🔥 ", streak, " j")), /*#__PURE__*/React.createElement("h1", {
    className: "greeting"
  }, greeting()), /*#__PURE__*/React.createElement("p", {
    className: "subtext"
  }, motivationLine(fixedDoneCount, data.fixedMissions.length, streak)), /*#__PURE__*/React.createElement("div", {
    className: "statsRow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "leafTrack"
  }, data.fixedMissions.map(m => /*#__PURE__*/React.createElement("span", {
    key: m.id,
    className: `leafDot ${today.doneIds.includes(m.id) ? "on" : ""}`
  }, "🍃"))), /*#__PURE__*/React.createElement("div", {
    className: "pointsBadge"
  }, /*#__PURE__*/React.createElement("span", {
    className: "pointsNum"
  }, pointsToday), /*#__PURE__*/React.createElement("span", {
    className: "pointsLabel"
  }, "points"))), /*#__PURE__*/React.createElement("section", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cardHeadRow"
  }, /*#__PURE__*/React.createElement("h2", null, "Missions du jour"), /*#__PURE__*/React.createElement("span", {
    className: "countPill"
  }, fixedDoneCount, "/", data.fixedMissions.length)), /*#__PURE__*/React.createElement("ul", {
    className: "missionList"
  }, data.fixedMissions.map(m => /*#__PURE__*/React.createElement(MissionRow, {
    key: m.id,
    mission: m,
    done: today.doneIds.includes(m.id),
    onToggle: () => toggleDone(m.id)
  })), data.fixedMissions.length === 0 && /*#__PURE__*/React.createElement(EmptyHint, {
    text: "Ajoute tes missions dans l'onglet Missions."
  }))), /*#__PURE__*/React.createElement("section", {
    className: "card bonusCard"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cardHeadRow"
  }, /*#__PURE__*/React.createElement("h2", null, "Bonus du jour"), /*#__PURE__*/React.createElement("button", {
    className: "ghostBtn",
    onClick: () => setAddingBonus(v => !v)
  }, "+ Ajouter")), addingBonus && /*#__PURE__*/React.createElement("div", {
    className: "bonusPicker"
  }, availableBonus.length === 0 && /*#__PURE__*/React.createElement(EmptyHint, {
    text: "Toutes les missions bonus sont déjà ajoutées."
  }), availableBonus.map(m => /*#__PURE__*/React.createElement("button", {
    key: m.id,
    className: "bonusPickBtn",
    onClick: () => addBonusToToday(m.id)
  }, /*#__PURE__*/React.createElement("span", null, m.emoji), " ", m.name, /*#__PURE__*/React.createElement("span", {
    className: "miniPts"
  }, "+", m.points)))), /*#__PURE__*/React.createElement("ul", {
    className: "missionList"
  }, activeBonusMissions.map(m => /*#__PURE__*/React.createElement(MissionRow, {
    key: m.id,
    mission: m,
    done: today.doneIds.includes(m.id),
    bonus: true,
    onToggle: () => toggleDone(m.id),
    onRemove: () => removeBonusFromToday(m.id)
  })), activeBonusMissions.length === 0 && !addingBonus && /*#__PURE__*/React.createElement(EmptyHint, {
    text: "Aucune mission bonus aujourd'hui, et c'est très bien ainsi."
  })))), tab === "history" && /*#__PURE__*/React.createElement("div", {
    className: "screen"
  }, /*#__PURE__*/React.createElement("div", {
    className: "topline"
  }, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, "Historique")), /*#__PURE__*/React.createElement("h1", {
    className: "greeting"
  }, "Ta régularité"), /*#__PURE__*/React.createElement("p", {
    className: "subtext"
  }, "Cette semaine : ", weekActiveDays, "/7 jours actifs"), /*#__PURE__*/React.createElement("section", {
    className: "card"
  }, /*#__PURE__*/React.createElement("ul", {
    className: "historyList"
  }, historyEntries.length === 0 && /*#__PURE__*/React.createElement(EmptyHint, {
    text: "Ton historique apparaîtra ici dès ta première journée."
  }), historyEntries.map(h => /*#__PURE__*/React.createElement("li", {
    key: h.key,
    className: "historyRow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "historyDate"
  }, /*#__PURE__*/React.createElement("span", {
    className: "historyDay"
  }, prettyDate(h.key)), /*#__PURE__*/React.createElement("span", {
    className: "historyFixed"
  }, h.fixedDone, "/", h.total, " missions fixes")), /*#__PURE__*/React.createElement("span", {
    className: "historyPts"
  }, h.pts, " pts")))))), tab === "manage" && /*#__PURE__*/React.createElement("div", {
    className: "screen"
  }, /*#__PURE__*/React.createElement("div", {
    className: "topline"
  }, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, "Missions")), /*#__PURE__*/React.createElement("h1", {
    className: "greeting"
  }, "Gérer tes missions"), /*#__PURE__*/React.createElement("div", {
    className: "segControl"
  }, /*#__PURE__*/React.createElement("button", {
    className: editSection === "fixed" ? "segOn" : "",
    onClick: () => setEditSection("fixed")
  }, "Fixes"), /*#__PURE__*/React.createElement("button", {
    className: editSection === "bonus" ? "segOn" : "",
    onClick: () => setEditSection("bonus")
  }, "Bonus")), /*#__PURE__*/React.createElement("section", {
    className: "card"
  }, /*#__PURE__*/React.createElement("ul", {
    className: "manageList"
  }, (editSection === "fixed" ? data.fixedMissions : data.bonusPool).map(m => /*#__PURE__*/React.createElement("li", {
    key: m.id,
    className: "manageRow"
  }, /*#__PURE__*/React.createElement("span", {
    className: "manageEmoji"
  }, m.emoji), /*#__PURE__*/React.createElement("div", {
    className: "manageInfo"
  }, /*#__PURE__*/React.createElement("span", {
    className: "manageName"
  }, m.name), /*#__PURE__*/React.createElement("span", {
    className: "managePts"
  }, m.points, " pts")), /*#__PURE__*/React.createElement("button", {
    className: "iconBtn",
    onClick: () => setFormOpen({
      section: editSection,
      mission: m
    })
  }, "✎"), /*#__PURE__*/React.createElement("button", {
    className: "iconBtn danger",
    onClick: () => deleteMission(editSection, m.id)
  }, "🗑"))), (editSection === "fixed" ? data.fixedMissions : data.bonusPool).length === 0 && /*#__PURE__*/React.createElement(EmptyHint, {
    text: "Aucune mission ici pour le moment."
  })), /*#__PURE__*/React.createElement("button", {
    className: "addMissionBtn",
    onClick: () => setFormOpen({
      section: editSection,
      mission: null
    })
  }, "+ Nouvelle mission ", editSection === "fixed" ? "fixe" : "bonus"))), tab === "rewards" && /*#__PURE__*/React.createElement("div", {
    className: "screen"
  }, /*#__PURE__*/React.createElement("div", {
    className: "topline"
  }, /*#__PURE__*/React.createElement("span", {
    className: "eyebrow"
  }, "Récompenses")), /*#__PURE__*/React.createElement("h1", {
    className: "greeting"
  }, "Ta cagnotte"), /*#__PURE__*/React.createElement("p", {
    className: "subtext"
  }, "Échange tes points contre des petits plaisirs que tu choisis toi-même."), /*#__PURE__*/React.createElement("div", {
    className: "balanceRow"
  }, /*#__PURE__*/React.createElement("span", {
    className: "balanceNum"
  }, balance), /*#__PURE__*/React.createElement("span", {
    className: "balanceLabel"
  }, "points disponibles")), /*#__PURE__*/React.createElement("section", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cardHeadRow"
  }, /*#__PURE__*/React.createElement("h2", null, "Catalogue"), /*#__PURE__*/React.createElement("button", {
    className: "ghostBtn",
    onClick: () => setRewardFormOpen({
      reward: null
    })
  }, "+ Ajouter")), /*#__PURE__*/React.createElement("ul", {
    className: "manageList"
  }, data.rewardsPool.map(r => /*#__PURE__*/React.createElement(RewardRow, {
    key: r.id,
    reward: r,
    balance: balance,
    onRedeem: () => redeemReward(r),
    onEdit: () => setRewardFormOpen({
      reward: r
    }),
    onDelete: () => deleteReward(r.id)
  })), data.rewardsPool.length === 0 && /*#__PURE__*/React.createElement(EmptyHint, {
    text: "Ajoute une récompense pour commencer à dépenser tes points."
  }))), data.redemptions.length > 0 && /*#__PURE__*/React.createElement("section", {
    className: "card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cardHeadRow"
  }, /*#__PURE__*/React.createElement("h2", null, "Échangé récemment")), /*#__PURE__*/React.createElement("ul", {
    className: "historyList"
  }, [...data.redemptions].reverse().slice(0, 10).map(r => /*#__PURE__*/React.createElement("li", {
    key: r.id,
    className: "historyRow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "historyDate"
  }, /*#__PURE__*/React.createElement("span", {
    className: "redemptionName"
  }, r.emoji, " ", r.name), /*#__PURE__*/React.createElement("span", {
    className: "historyFixed"
  }, new Date(r.at).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long"
  }))), /*#__PURE__*/React.createElement("span", {
    className: "historyPts"
  }, "-", r.cost, " pts")))))), /*#__PURE__*/React.createElement("nav", {
    className: "tabbar"
  }, /*#__PURE__*/React.createElement(TabBtn, {
    active: tab === "today",
    onClick: () => setTab("today"),
    icon: "🏠",
    label: "Aujourd'hui"
  }), /*#__PURE__*/React.createElement(TabBtn, {
    active: tab === "history",
    onClick: () => setTab("history"),
    icon: "🕐",
    label: "Historique"
  }), /*#__PURE__*/React.createElement(TabBtn, {
    active: tab === "rewards",
    onClick: () => setTab("rewards"),
    icon: "🎁",
    label: "Récompenses"
  }), /*#__PURE__*/React.createElement(TabBtn, {
    active: tab === "manage",
    onClick: () => setTab("manage"),
    icon: "⚙️",
    label: "Missions"
  })), formOpen && /*#__PURE__*/React.createElement(MissionForm, {
    section: formOpen.section,
    mission: formOpen.mission,
    onCancel: () => setFormOpen(null),
    onSave: m => saveMission(formOpen.section, m)
  }), rewardFormOpen && /*#__PURE__*/React.createElement(RewardForm, {
    reward: rewardFormOpen.reward,
    onCancel: () => setRewardFormOpen(null),
    onSave: saveReward
  }), celebrate && /*#__PURE__*/React.createElement(Celebration, {
    text: "Journée complète 🎉",
    bits: ["🍃", "✨", "🍃", "✨", "🍃", "✨", "🍃", "✨", "🍃", "✨", "🍃", "✨"]
  }), rewardCelebrate && /*#__PURE__*/React.createElement(Celebration, {
    text: `${rewardCelebrate.emoji} Récompense débloquée !`,
    bits: ["🎁", "✨", "🎉", "✨", "🎁", "✨", "🎉", "✨", "🎁", "✨", "🎉", "✨"]
  }));
}
function Celebration({
  text,
  bits
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "celebrateOverlay"
  }, /*#__PURE__*/React.createElement("div", {
    className: "celebrateBurst"
  }, bits.map((b, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    className: "celebrateBit",
    style: {
      "--i": i
    }
  }, b))), /*#__PURE__*/React.createElement("div", {
    className: "celebrateToast"
  }, text));
}
function RewardRow({
  reward,
  balance,
  onRedeem,
  onEdit,
  onDelete
}) {
  const canAfford = balance >= reward.cost;
  return /*#__PURE__*/React.createElement("li", {
    className: "rewardRow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "manageRow"
  }, /*#__PURE__*/React.createElement("span", {
    className: "manageEmoji"
  }, reward.emoji), /*#__PURE__*/React.createElement("div", {
    className: "manageInfo"
  }, /*#__PURE__*/React.createElement("span", {
    className: "manageName"
  }, reward.name), /*#__PURE__*/React.createElement("span", {
    className: "managePts"
  }, reward.cost, " pts")), /*#__PURE__*/React.createElement("button", {
    className: "iconBtn",
    onClick: onEdit
  }, "✎"), /*#__PURE__*/React.createElement("button", {
    className: "iconBtn danger",
    onClick: onDelete
  }, "🗑")), /*#__PURE__*/React.createElement("button", {
    className: "redeemBtn",
    disabled: !canAfford,
    onClick: onRedeem
  }, canAfford ? "Échanger" : `Encore ${reward.cost - balance} pts`));
}
function MissionRow({
  mission,
  done,
  bonus,
  onToggle,
  onRemove
}) {
  return /*#__PURE__*/React.createElement("li", {
    className: `missionRow ${done ? "done" : ""}`
  }, /*#__PURE__*/React.createElement("button", {
    className: "checkBtn",
    onClick: onToggle
  }, done ? "✓" : ""), /*#__PURE__*/React.createElement("span", {
    className: "missionEmoji"
  }, mission.emoji), /*#__PURE__*/React.createElement("span", {
    className: "missionName"
  }, mission.name), /*#__PURE__*/React.createElement("span", {
    className: "missionPts"
  }, "+", mission.points), bonus && onRemove && /*#__PURE__*/React.createElement("button", {
    className: "removeBtn",
    onClick: onRemove
  }, "✕"));
}
function TabBtn({
  active,
  onClick,
  icon,
  label
}) {
  return /*#__PURE__*/React.createElement("button", {
    className: `tabBtn ${active ? "tabOn" : ""}`,
    onClick: onClick
  }, /*#__PURE__*/React.createElement("span", {
    className: "tabIcon"
  }, icon), /*#__PURE__*/React.createElement("span", null, label));
}
function EmptyHint({
  text
}) {
  return /*#__PURE__*/React.createElement("li", {
    className: "emptyHint"
  }, text);
}
function ItemForm({
  title,
  numberLabel,
  numberPlaceholder,
  namePlaceholder,
  initial,
  onCancel,
  onSave
}) {
  const [emoji, setEmoji] = useState(initial?.emoji || EMOJI_CHOICES[0]);
  const [name, setName] = useState(initial?.name || "");
  const [value, setValue] = useState(initial?.value ?? 10);
  function submit() {
    if (!name.trim()) return;
    onSave({
      emoji,
      name: name.trim(),
      value: Math.max(0, Math.round(Number(value)) || 0)
    });
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "modalOverlay",
    onClick: onCancel
  }, /*#__PURE__*/React.createElement("div", {
    className: "modalCard",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("h3", null, title), /*#__PURE__*/React.createElement("label", {
    className: "formLabel"
  }, "Icône"), /*#__PURE__*/React.createElement("div", {
    className: "emojiGrid"
  }, EMOJI_CHOICES.map(e => /*#__PURE__*/React.createElement("button", {
    key: e,
    className: `emojiBtn ${emoji === e ? "emojiOn" : ""}`,
    onClick: () => setEmoji(e)
  }, e))), /*#__PURE__*/React.createElement("label", {
    className: "formLabel"
  }, "Nom"), /*#__PURE__*/React.createElement("input", {
    className: "formInput",
    value: name,
    onChange: e => setName(e.target.value),
    placeholder: namePlaceholder
  }), /*#__PURE__*/React.createElement("label", {
    className: "formLabel"
  }, numberLabel), /*#__PURE__*/React.createElement("input", {
    className: "formInput",
    type: "number",
    min: "0",
    value: value,
    onChange: e => setValue(e.target.value)
  }), /*#__PURE__*/React.createElement("div", {
    className: "formActions"
  }, /*#__PURE__*/React.createElement("button", {
    className: "secondaryBtn",
    onClick: onCancel
  }, "Annuler"), /*#__PURE__*/React.createElement("button", {
    className: "primaryBtn",
    onClick: submit
  }, "Enregistrer"))));
}
function MissionForm({
  section,
  mission,
  onCancel,
  onSave
}) {
  return /*#__PURE__*/React.createElement(ItemForm, {
    title: `${mission ? "Modifier la mission" : "Nouvelle mission"} ${section === "bonus" ? "bonus" : "fixe"}`,
    numberLabel: "Points",
    namePlaceholder: "Ex : Méditation",
    initial: mission ? {
      emoji: mission.emoji,
      name: mission.name,
      value: mission.points
    } : null,
    onCancel: onCancel,
    onSave: v => onSave({
      id: mission?.id,
      emoji: v.emoji,
      name: v.name,
      points: v.value
    })
  });
}
function RewardForm({
  reward,
  onCancel,
  onSave
}) {
  return /*#__PURE__*/React.createElement(ItemForm, {
    title: reward ? "Modifier la récompense" : "Nouvelle récompense",
    numberLabel: "Coût en points",
    namePlaceholder: "Ex : Soirée film",
    initial: reward ? {
      emoji: reward.emoji,
      name: reward.name,
      value: reward.cost
    } : null,
    onCancel: onCancel,
    onSave: v => onSave({
      id: reward?.id,
      emoji: v.emoji,
      name: v.name,
      cost: v.value
    })
  });
}
ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(App, null));