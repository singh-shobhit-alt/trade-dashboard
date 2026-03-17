import { useState, useEffect, useRef } from "react";

const TRADE = {
  stock: "TATAMOTORS",
  entryLow: 635,
  entryHigh: 645,
  stopLoss: 620,
  target1: 680,
  target2: 710,
  shares: 50,
  capital: 32000,
  maxLoss: 1000,
};

const fmt = (n) => `₹${n.toFixed(2)}`;

function PulsingDot({ color }) {
  return (
    <span style={{ position: "relative", display: "inline-flex", width: 12, height: 12 }}>
      <span style={{
        position: "absolute", inset: 0, borderRadius: "50%",
        background: color, opacity: 0.4,
        animation: "ping 1.2s cubic-bezier(0,0,0.2,1) infinite"
      }} />
      <span style={{ borderRadius: "50%", width: 12, height: 12, background: color, display: "block" }} />
    </span>
  );
}

export default function TradeDashboard() {
  const [price, setPrice] = useState("");
  const [livePrice, setLivePrice] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [checklist, setChecklist] = useState({
    c1: false, c2: false, c3: false, c4: false, c5: false,
  });
  const [phase, setPhase] = useState("waiting"); // waiting | watch | enter | sl | t1 | t2
  const [pnl, setPnl] = useState(null);
  const [qty, setQty] = useState(TRADE.shares);
  const [t1Hit, setT1Hit] = useState(false);
  const alertsEndRef = useRef(null);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');
      @keyframes ping { 75%,100%{transform:scale(2);opacity:0} }
      @keyframes slideIn { from{transform:translateX(40px);opacity:0} to{transform:translateX(0);opacity:1} }
      @keyframes scanline { 0%{top:-10%} 100%{top:110%} }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { background: #060a0f; }
      ::-webkit-scrollbar { width: 4px; }
      ::-webkit-scrollbar-track { background: #0d1117; }
      ::-webkit-scrollbar-thumb { background: #1e3a2f; border-radius: 4px; }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  useEffect(() => {
    alertsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [alerts]);

  const addAlert = (msg, type = "info") => {
    setAlerts(prev => [...prev, { msg, type, time: new Date().toLocaleTimeString() }]);
  };

  const analyzePrice = (p) => {
    const n = parseFloat(p);
    if (isNaN(n)) return;
    setLivePrice(n);

    let newPhase = phase;
    let currentQty = t1Hit ? Math.floor(qty / 2) : qty;
    const unrealizedPnl = (n - TRADE.entryLow) * currentQty;

    if (n <= TRADE.stopLoss) {
      newPhase = "sl";
      setPnl(-TRADE.maxLoss);
      addAlert(`🚨 STOP LOSS HIT at ${fmt(n)} — EXIT ALL ${qty} SHARES NOW`, "danger");
    } else if (n >= TRADE.target2 && t1Hit) {
      newPhase = "t2";
      const profit = (TRADE.target1 - TRADE.entryLow) * Math.floor(TRADE.shares / 2) +
                     (n - TRADE.entryLow) * Math.ceil(TRADE.shares / 2);
      setPnl(profit);
      addAlert(`🎯 TARGET 2 HIT at ${fmt(n)} — EXIT REMAINING ${Math.ceil(qty/2)} SHARES`, "success");
    } else if (n >= TRADE.target1 && !t1Hit) {
      newPhase = "t1";
      const profit = (n - TRADE.entryLow) * Math.floor(TRADE.shares / 2);
      setPnl(profit);
      setT1Hit(true);
      addAlert(`✅ TARGET 1 HIT at ${fmt(n)} — SELL ${Math.floor(TRADE.shares/2)} SHARES, MOVE SL TO ₹${TRADE.entryLow}`, "success");
    } else if (n >= TRADE.entryLow && n <= TRADE.entryHigh) {
      newPhase = "enter";
      setPnl(unrealizedPnl);
      addAlert(`📍 PRICE IN ENTRY ZONE ${fmt(n)} — BUY 50 SHARES if all conditions met`, "warning");
    } else if (n > TRADE.entryHigh && newPhase !== "t1" && newPhase !== "t2") {
      newPhase = "watch";
      addAlert(`👀 Price ${fmt(n)} above entry zone — WAIT for pullback to ₹635–645`, "info");
    } else if (n < TRADE.entryLow && newPhase === "waiting") {
      addAlert(`⏳ Price ${fmt(n)} below entry zone — DO NOT enter yet`, "info");
    } else {
      setPnl(unrealizedPnl);
    }
    setPhase(newPhase);
  };

  const handleInput = (e) => {
    const v = e.target.value;
    setPrice(v);
    if (v) analyzePrice(v);
  };

  const checklistItems = {
    c1: "Nifty is stable / not crashing at open",
    c2: "TATAMOTORS volume is rising in first 15 min",
    c3: "Price holds above ₹635 after 9:30 AM",
    c4: "No major negative news on auto sector",
    c5: "Set stop loss order on broker BEFORE entry",
  };

  const checkedCount = Object.values(checklist).filter(Boolean).length;
  const readyToTrade = checkedCount >= 4;

  const phaseConfig = {
    waiting:  { label: "WAITING", color: "#4a9eff", bg: "#0a1628" },
    watch:    { label: "WATCHING", color: "#f5a623", bg: "#1a1200" },
    enter:    { label: "ENTRY ZONE", color: "#00ff88", bg: "#001a0f" },
    sl:       { label: "STOP LOSS", color: "#ff4444", bg: "#1a0000" },
    t1:       { label: "TARGET 1 ✓", color: "#00ff88", bg: "#001a0f" },
    t2:       { label: "TARGET 2 ✓", color: "#ffd700", bg: "#1a1200" },
  };
  const pc = phaseConfig[phase];

  const alertColors = {
    danger:  { bg: "#1a0808", border: "#ff4444", text: "#ff8888" },
    success: { bg: "#081a10", border: "#00ff88", text: "#66ffaa" },
    warning: { bg: "#1a1000", border: "#f5a623", text: "#ffc84a" },
    info:    { bg: "#081018", border: "#4a9eff", text: "#88c4ff" },
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#060a0f",
      fontFamily: "'DM Sans', sans-serif",
      color: "#c8d8e8", padding: "20px",
      backgroundImage: "radial-gradient(ellipse at 20% 0%, #0a1f12 0%, transparent 50%), radial-gradient(ellipse at 80% 100%, #0a0f1f 0%, transparent 50%)",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 38, letterSpacing: 6, color: "#00ff88", lineHeight: 1 }}>
          INTRADAY WAR ROOM
        </div>
        <div style={{ fontFamily: "'Share Tech Mono'", fontSize: 12, color: "#3a6a4a", letterSpacing: 4, marginTop: 4 }}>
          TATAMOTORS · NSE · MARCH 19, 2026
        </div>
      </div>

      {/* Phase Status Banner */}
      <div style={{
        background: pc.bg, border: `1px solid ${pc.color}`,
        borderRadius: 8, padding: "12px 20px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        marginBottom: 20, boxShadow: `0 0 20px ${pc.color}22`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <PulsingDot color={pc.color} />
          <span style={{ fontFamily: "'Bebas Neue'", fontSize: 22, letterSpacing: 3, color: pc.color }}>{pc.label}</span>
        </div>
        {pnl !== null && (
          <div style={{ fontFamily: "'Share Tech Mono'", fontSize: 18, color: pnl >= 0 ? "#00ff88" : "#ff4444" }}>
            {pnl >= 0 ? "+" : ""}₹{Math.abs(pnl).toFixed(0)} P&L
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        {/* Trade Levels */}
        <div style={{ background: "#0a0f15", border: "1px solid #1a2a1a", borderRadius: 10, padding: 18 }}>
          <div style={{ fontFamily: "'Bebas Neue'", letterSpacing: 3, color: "#3a6a4a", fontSize: 13, marginBottom: 14 }}>TRADE LEVELS</div>
          {[
            { label: "ENTRY ZONE", val: `₹635 – ₹645`, color: "#4a9eff" },
            { label: "STOP LOSS", val: "₹620", color: "#ff4444" },
            { label: "TARGET 1 (50%)", val: "₹680", color: "#00cc66" },
            { label: "TARGET 2 (50%)", val: "₹710", color: "#00ff88" },
            { label: "SHARES", val: "50", color: "#c8d8e8" },
            { label: "MAX LOSS", val: "₹1,000", color: "#ff8888" },
            { label: "MAX PROFIT", val: "~₹3,250", color: "#66ffaa" },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid #0f1a12" }}>
              <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 11, color: "#4a6a5a", letterSpacing: 1 }}>{label}</span>
              <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 14, color, fontWeight: 600 }}>{val}</span>
            </div>
          ))}
        </div>

        {/* Price Checker */}
        <div style={{ background: "#0a0f15", border: "1px solid #1a2a1a", borderRadius: 10, padding: 18 }}>
          <div style={{ fontFamily: "'Bebas Neue'", letterSpacing: 3, color: "#3a6a4a", fontSize: 13, marginBottom: 14 }}>LIVE PRICE CHECKER</div>
          <div style={{ marginBottom: 14 }}>
            <input
              type="number"
              value={price}
              onChange={handleInput}
              placeholder="Enter current price..."
              style={{
                width: "100%", background: "#060a0f",
                border: `1px solid ${livePrice ? pc.color : "#1a2a1a"}`,
                borderRadius: 6, padding: "12px 14px",
                fontFamily: "'Share Tech Mono'", fontSize: 22,
                color: livePrice ? pc.color : "#4a6a5a",
                outline: "none", transition: "all 0.3s",
                boxShadow: livePrice ? `0 0 12px ${pc.color}33` : "none",
              }}
            />
          </div>

          {/* Visual price bar */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 10, color: "#ff4444" }}>SL ₹620</span>
              <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 10, color: "#4a9eff" }}>Entry ₹635-645</span>
              <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 10, color: "#00cc66" }}>T1 ₹680</span>
              <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 10, color: "#00ff88" }}>T2 ₹710</span>
            </div>
            <div style={{ height: 6, background: "#0f1a12", borderRadius: 6, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: "0%", width: "12%", height: "100%", background: "#ff4444" }} />
              <div style={{ position: "absolute", left: "12%", width: "14%", height: "100%", background: "#4a9eff" }} />
              <div style={{ position: "absolute", left: "26%", width: "42%", height: "100%", background: "#1a3a2a" }} />
              <div style={{ position: "absolute", left: "68%", width: "10%", height: "100%", background: "#00cc66" }} />
              <div style={{ position: "absolute", left: "78%", width: "22%", height: "100%", background: "#00ff88" }} />
              {livePrice && (() => {
                const min = 610, max = 720;
                const pct = Math.min(100, Math.max(0, ((livePrice - min) / (max - min)) * 100));
                return (
                  <div style={{
                    position: "absolute", left: `${pct}%`, top: -3,
                    width: 3, height: 12, background: "white",
                    borderRadius: 2, transform: "translateX(-50%)",
                    boxShadow: "0 0 6px white",
                  }} />
                );
              })()}
            </div>
          </div>

          {/* Signal box */}
          <div style={{
            background: pc.bg, border: `1px solid ${pc.color}44`,
            borderRadius: 8, padding: "10px 14px", textAlign: "center",
            minHeight: 50, display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 12, color: pc.color, lineHeight: 1.5 }}>
              {!livePrice && "Enter price above to get signal"}
              {livePrice && phase === "waiting" && `Price below entry zone. Wait for ₹635+`}
              {livePrice && phase === "watch" && `Above zone. Wait for pullback to ₹635–645`}
              {livePrice && phase === "enter" && `✅ In entry zone! Check all 5 conditions`}
              {livePrice && phase === "sl" && `🔴 EXIT NOW. Take the loss, protect capital.`}
              {livePrice && phase === "t1" && `✅ Book 25 shares. Move SL to ₹635 (breakeven)`}
              {livePrice && phase === "t2" && `🏆 Exit remaining 25 shares. Trade complete!`}
            </span>
          </div>
        </div>
      </div>

      {/* Pre-Trade Checklist */}
      <div style={{ background: "#0a0f15", border: "1px solid #1a2a1a", borderRadius: 10, padding: 18, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontFamily: "'Bebas Neue'", letterSpacing: 3, color: "#3a6a4a", fontSize: 13 }}>
            PRE-TRADE CHECKLIST
          </div>
          <div style={{
            fontFamily: "'Share Tech Mono'", fontSize: 11,
            color: readyToTrade ? "#00ff88" : "#f5a623",
            background: readyToTrade ? "#001a0f" : "#1a1000",
            border: `1px solid ${readyToTrade ? "#00ff88" : "#f5a623"}`,
            borderRadius: 4, padding: "3px 10px"
          }}>
            {checkedCount}/5 — {readyToTrade ? "READY TO TRADE" : "NOT READY"}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {Object.entries(checklistItems).map(([key, label]) => (
            <label key={key} style={{
              display: "flex", alignItems: "center", gap: 10,
              cursor: "pointer", padding: "10px 14px",
              background: checklist[key] ? "#061a0e" : "#060a0f",
              border: `1px solid ${checklist[key] ? "#00ff8844" : "#1a2a1a"}`,
              borderRadius: 6, transition: "all 0.2s",
            }}>
              <div style={{
                width: 18, height: 18, borderRadius: 4,
                border: `2px solid ${checklist[key] ? "#00ff88" : "#2a4a3a"}`,
                background: checklist[key] ? "#00ff88" : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, transition: "all 0.2s",
              }}
                onClick={() => setChecklist(p => ({ ...p, [key]: !p[key] }))}
              >
                {checklist[key] && <span style={{ color: "#060a0f", fontSize: 12, fontWeight: 700 }}>✓</span>}
              </div>
              <span style={{ fontSize: 12.5, color: checklist[key] ? "#88ffcc" : "#5a7a6a", lineHeight: 1.3 }}>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Alerts Feed */}
      <div style={{ background: "#0a0f15", border: "1px solid #1a2a1a", borderRadius: 10, padding: 18 }}>
        <div style={{ fontFamily: "'Bebas Neue'", letterSpacing: 3, color: "#3a6a4a", fontSize: 13, marginBottom: 14 }}>
          SIGNAL LOG
        </div>
        <div style={{ maxHeight: 200, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
          {alerts.length === 0 && (
            <div style={{ fontFamily: "'Share Tech Mono'", fontSize: 12, color: "#2a4a3a", textAlign: "center", padding: 20 }}>
              — Awaiting price input —
            </div>
          )}
          {alerts.map((a, i) => {
            const ac = alertColors[a.type];
            return (
              <div key={i} style={{
                background: ac.bg, border: `1px solid ${ac.border}44`,
                borderLeft: `3px solid ${ac.border}`,
                borderRadius: 6, padding: "8px 12px",
                animation: "slideIn 0.3s ease",
                display: "flex", justifyContent: "space-between", alignItems: "flex-start"
              }}>
                <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 12, color: ac.text, lineHeight: 1.5 }}>{a.msg}</span>
                <span style={{ fontFamily: "'Share Tech Mono'", fontSize: 10, color: "#2a4a3a", flexShrink: 0, marginLeft: 10 }}>{a.time}</span>
              </div>
            );
          })}
          <div ref={alertsEndRef} />
        </div>
      </div>

      {/* Footer note */}
      <div style={{ textAlign: "center", marginTop: 16, fontFamily: "'Share Tech Mono'", fontSize: 10, color: "#1e3a2a", letterSpacing: 2 }}>
        NOT SEBI ADVICE · MANAGE YOUR RISK · SQUARE OFF BY 3:15 PM
      </div>
    </div>
  );
}
