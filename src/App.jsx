import React, { useState, useEffect, useMemo, useRef } from 'react';
import { STAGES, ENDINGS, computeEnding, DANMAKU_POOL } from './gameData';
import { audioEngine } from './audioEngine';
import { PixelSprite } from './PixelSprites';
import { PixelRadar, exportIdentityPoster } from './RadarAndPoster';

const SPARK_COLORS = ['#00f5d4', '#ff2ed1', '#ffe047', '#ff3366', '#70e000', '#ffffff'];

const EXAMINER_QUIPS = [
  { mood: '🤖', text: '正在扫描你的 2026 年度词元残留…' },
  { mood: '🤨', text: '居然不内耗？系统有点看不懂你了…' },
  { mood: '😅', text: '警告：碳基幽默浓度正在飙升！' },
  { mood: '😱', text: '你连模板都不要？我的算力在冒烟！' },
  { mood: '🥵', text: '含人量太高了，审核主机温度过载！' },
  { mood: '💥', text: 'ERROR 99%！卡死你，看你还有什么暗号！' },
];

function makeSparks(count = 24) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
    const dist = 70 + Math.random() * 145;
    return {
      id: `${Date.now()}-${i}-${Math.random()}`,
      tx: `${Math.round(Math.cos(angle) * dist)}px`,
      ty: `${Math.round(Math.sin(angle) * dist)}px`,
      color: SPARK_COLORS[i % SPARK_COLORS.length],
    };
  });
}

function makeDanmaku(count = 16) {
  return Array.from({ length: count }, (_, i) => ({
    id: `dm-${Date.now()}-${i}-${Math.random()}`,
    text: DANMAKU_POOL[Math.floor(Math.random() * DANMAKU_POOL.length)],
    top: `${6 + ((i * 19 + Math.floor(Math.random() * 11)) % 82)}%`,
    color: SPARK_COLORS[i % SPARK_COLORS.length],
    size: i % 3 === 0 ? 21 : 16,
    duration: `${1.6 + (i % 4) * 0.35}s`,
    delay: `${(i % 6) * 0.08}s`,
  }));
}

export default function App() {
  const shellRef = useRef(null);
  const [phase, setPhase] = useState('title'); // title | alarm | play | result
  const [stageIdx, setStageIdx] = useState(0);
  const [purity, setPurity] = useState(8.6);
  const [combo, setCombo] = useState(0);
  const [stats, setStats] = useState({ ai: 45, chill: 20, craft: 20, meme: 20 });
  const [flags, setFlags] = useState({ isUltimatePass: false, isAiTrap: false, isSoupEnding: false });
  const [reaction, setReaction] = useState(null);
  const [smashState, setSmashState] = useState(null); // { taps: 0, needed: 5, payload }
  const [shaking, setShaking] = useState(false);
  const [redFlash, setRedFlash] = useState(false);
  const [sparks, setSparks] = useState([]);
  const [danmaku, setDanmaku] = useState([]);
  const [ripples, setRipples] = useState([]);
  const [floatScores, setFloatScores] = useState([]);
  const [muted, setMuted] = useState(false);
  const [captchaChecked, setCaptchaChecked] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [unlockedIds, setUnlockedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('carbon2026_unlocked') || '[]');
    } catch {
      return [];
    }
  });

  const serialNo = useMemo(() => String(Math.floor(100000 + Math.random() * 899999)), [phase]);
  const currentStage = STAGES[stageIdx];

  const spawnTapFx = (e, labelText = '') => {
    if (!shellRef.current || !e) return;
    const rect = shellRef.current.getBoundingClientRect();
    const x = (e.clientX || rect.left + rect.width / 2) - rect.left;
    const y = (e.clientY || rect.top + rect.height / 2) - rect.top;
    const id = `${Date.now()}-${Math.random()}`;
    setRipples((prev) => [...prev.slice(-4), { id, x, y }]);
    setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== id)), 480);

    if (labelText) {
      setFloatScores((prev) => [...prev.slice(-4), { id, x, y: y - 10, text: labelText }]);
      setTimeout(() => setFloatScores((prev) => prev.filter((f) => f.id !== id)), 920);
    }
  };

  const triggerShake = (withRed = false) => {
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
    if (withRed) {
      setRedFlash(false);
      requestAnimationFrame(() => setRedFlash(true));
    }
    setTimeout(() => setShaking(false), 400);
  };

  const triggerBurst = (count = 24) => {
    setSparks(makeSparks(count));
    setTimeout(() => setSparks([]), 750);
  };

  const handleCaptchaClick = (e) => {
    if (captchaChecked) return;
    spawnTapFx(e, 'SCANNING...');
    setCaptchaChecked(true);
    audioEngine.init();
    audioEngine.playClick();
    setTimeout(() => {
      audioEngine.playAlarm(true);
      triggerShake(true);
      setPhase('alarm');
    }, 320);
  };

  const startGame = (e) => {
    spawnTapFx(e, 'GO!!');
    audioEngine.playBling(false);
    audioEngine.startBGM();
    setPhase('play');
    setStageIdx(0);
    setPurity(8.6);
    setCombo(0);
    setStats({ ai: 45, chill: 20, craft: 20, meme: 20 });
    setFlags({ isUltimatePass: false, isAiTrap: false, isSoupEnding: false });
    setReaction(null);
    setSmashState(null);
  };

  useEffect(() => {
    if (phase === 'play' && currentStage?.isFinal) {
      if (purity >= 70) setPurity(99);
      audioEngine.playGlitch99();
      triggerShake(true);
    }
  }, [phase, stageIdx]);

  const handleSelectOption = (opt, e) => {
    if (reaction || smashState) return;
    audioEngine.playClick();

    const nextStats = {
      ai: Math.max(5, Math.min(100, stats.ai + opt.stats.ai)),
      chill: Math.max(5, Math.min(100, stats.chill + opt.stats.chill)),
      craft: Math.max(5, Math.min(100, stats.craft + opt.stats.craft)),
      meme: Math.max(5, Math.min(100, stats.meme + opt.stats.meme)),
    };
    const nextFlags = {
      ...flags,
      isUltimatePass: flags.isUltimatePass || Boolean(opt.isUltimatePass),
      isAiTrap: flags.isAiTrap || Boolean(opt.isAiTrap),
      isSoupEnding: flags.isSoupEnding || Boolean(opt.isSoupEnding),
    };
    const nextCombo = opt.isHuman ? combo + 1 : 0;

    // Interactive 99% Shield-Smash Mini-Game when picking "懂你意思"!
    if (opt.isUltimatePass) {
      spawnTapFx(e, '⚡ 破盾启动！');
      setStats(nextStats);
      setFlags(nextFlags);
      setCombo(nextCombo);
      setSmashState({
        taps: 0,
        needed: 5,
        payload: { opt, nextStats, nextFlags, nextPurity: 100 },
      });
      return;
    }

    spawnTapFx(e, opt.isHuman ? `+${opt.purityDelta}% 含人量!` : `⚠ 含AI量 +${opt.stats.ai}`);
    setStats(nextStats);
    setFlags(nextFlags);
    setCombo(nextCombo);

    let nextPurity = purity + opt.purityDelta;
    if (!currentStage.isFinal) {
      nextPurity = Math.min(99, Math.max(5, Math.round(nextPurity)));
    } else if (opt.isSoupEnding) {
      nextPurity = 101;
    } else {
      nextPurity = Math.max(12, Math.round(nextPurity));
    }
    setPurity(nextPurity);

    if (!opt.isHuman) {
      audioEngine.playAiBuzz();
      setTimeout(() => audioEngine.playVoice('warning', 0.85), 140);
      triggerShake(true);
    } else if (opt.callout === 'BLING BLING') {
      audioEngine.playBling(true);
      triggerShake(false);
      triggerBurst(26);
    } else {
      audioEngine.playStagePass(opt.callout, nextCombo);
      triggerShake(false);
      triggerBurst(28);
    }

    setReaction({ opt, nextStats, nextFlags, nextPurity });
  };

  // Interactive 99% Boss Shield-Smash Tap Handler!
  const handleSmashTap = (e) => {
    if (!smashState) return;
    const nextTaps = smashState.taps + 1;
    audioEngine.playSmashTap(nextTaps);
    triggerShake(false);
    spawnTapFx(e, nextTaps < smashState.needed ? '懂你意思!!' : '💥 100% 破盾!!');

    // Fire a wave of 8-bit danmaku on EVERY tap!
    setDanmaku((prev) => [...prev.slice(-24), ...makeDanmaku(10)]);

    if (nextTaps >= smashState.needed) {
      const payload = smashState.payload;
      setSmashState(null);
      setPurity(100);
      audioEngine.playUltimateVictory();
      triggerBurst(44);
      setDanmaku((prev) => [...prev.slice(-16), ...makeDanmaku(36)]);
      setTimeout(() => setDanmaku([]), 4000);
      setReaction(payload);
    } else {
      setSmashState({ ...smashState, taps: nextTaps });
    }
  };

  const handleNext = () => {
    audioEngine.playClick();
    const snap = reaction;
    setReaction(null);
    if (stageIdx < STAGES.length - 1) {
      setStageIdx((i) => i + 1);
    } else {
      const finalEnding = computeEnding({
        stats: snap.nextStats,
        flags: snap.nextFlags,
        rawPurity: snap.nextPurity,
      });
      if (!unlockedIds.includes(finalEnding.id)) {
        const updated = [...unlockedIds, finalEnding.id];
        setUnlockedIds(updated);
        try {
          localStorage.setItem('carbon2026_unlocked', JSON.stringify(updated));
        } catch {
          // ignore
        }
      }
      setPhase('result');
    }
  };

  const handleToggleMute = () => {
    const m = audioEngine.toggleMute();
    setMuted(m);
  };

  const handleRestart = () => {
    audioEngine.playClick();
    setCaptchaChecked(false);
    setPhase('title');
  };

  const handleCopyShare = async () => {
    audioEngine.playBling(false);
    const shareUrl = window.location.href;
    const text = `【2026 碳基生物通关认证】我测出是「${finalEnding.rank} · ${finalEnding.title}」，含人量 ${finalEnding.purityDisplay}%！测测你是野生人类还是在逃数字员工 👉 ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback ignored
    }
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2000);
  };

  const finalEnding = useMemo(
    () => computeEnding({ stats, flags, rawPurity: purity }),
    [stats, flags, purity]
  );

  const isStuck99 = phase === 'play' && currentStage?.isFinal && purity === 99 && !smashState;
  const examinerQuip = EXAMINER_QUIPS[Math.min(stageIdx, EXAMINER_QUIPS.length - 1)];

  return (
    <div
      ref={shellRef}
      className={`arcade-shell ${shaking ? 'shake-hard' : ''} ${isStuck99 ? 'glitch-99' : ''}`}
    >
      {redFlash && <div className="flash-red" />}

      {/* Tap Shockwave Ripples */}
      {ripples.map((r) => (
        <div key={r.id} className="tap-ripple" style={{ left: r.x, top: r.y }} />
      ))}

      {/* Floating Arcade Score Popups */}
      {floatScores.map((f) => (
        <div key={f.id} className="float-score" style={{ left: f.x, top: f.y }}>
          {f.text}
        </div>
      ))}

      {/* Pixel Particle Explosion Layer */}
      {sparks.length > 0 && (
        <div className="particle-layer">
          {sparks.map((s) => (
            <div
              key={s.id}
              className="pixel-spark"
              style={{ '--tx': s.tx, '--ty': s.ty, backgroundColor: s.color }}
            />
          ))}
        </div>
      )}

      {/* 600万 Danmaku Storm Layer */}
      {danmaku.length > 0 && (
        <div className="danmaku-layer">
          {danmaku.map((d) => (
            <div
              key={d.id}
              className="danmaku-item"
              style={{
                top: d.top,
                color: d.color,
                fontSize: `${d.size}px`,
                animationDuration: d.duration,
                animationDelay: d.delay,
              }}
            >
              {d.text}
            </div>
          ))}
        </div>
      )}

      {/* Top HUD */}
      <div className="hud-bar">
        <div className="hud-purity">
          <div className="hud-purity-label">
            <span className="pixel-en">HUMAN PURITY</span>
            <span className="pixel-en" style={{ color: isStuck99 ? '#ff3366' : '#ffe047' }}>
              {isStuck99 ? '99% ERR!' : `${purity}%`}
            </span>
          </div>
          <div className="purity-track">
            <div
              className={`purity-fill ${isStuck99 ? 'stuck99' : ''}`}
              style={{ width: `${Math.min(100, purity)}%` }}
            />
          </div>
        </div>
        {combo >= 2 && <div className="combo-pill">x{combo}</div>}
        <button className="hud-btn" onClick={handleToggleMute}>
          {muted ? '🔇' : '🔊 8-BIT'}
        </button>
      </div>

      {/* PHASE 1: TITLE SCREEN */}
      {phase === 'title' && (
        <div className="title-screen">
          <div>
            <div className="arcade-badge">2026 HUMAN AUDIT // 8-BIT</div>
            <h1 className="game-logo">2026 碳基生物<br />通关认证</h1>
            <p className="game-sub">测测你的 2026 热词纯度 &amp; 含AI量</p>
          </div>

          <div className="hero-sprite-box">
            <PixelSprite name="robot" size={116} className="sprite-float" />
          </div>

          <div style={{ width: '100%' }}>
            <div className="captcha-box" onClick={handleCaptchaClick}>
              <div className="captcha-left">
                <div className="captcha-check">{captchaChecked ? '✓' : ''}</div>
                <div>
                  <div className="captcha-text">我不是机器人</div>
                  <div className="captcha-sub">2026 Carbon-CAPTCHA v26.12</div>
                </div>
              </div>
              <PixelSprite name="boss99" size={44} />
            </div>
            <div className="press-hint">▲ 点击勾选框，开始 2026 人类身份年审 ▲</div>
          </div>
        </div>
      )}

      {/* PHASE 2: AI DETECTED ALARM */}
      {phase === 'alarm' && (
        <div className="alarm-screen">
          <div className="alarm-banner">⚠ WARNING! 验证失败 ⚠</div>
          <PixelSprite name="boss99" size={96} className="sprite-float" />
          <div className="alarm-card">
            <div>系统检测到你 2026 年含 AI 量高达：</div>
            <div className="alarm-stat">91.4% !!</div>
            <div>
              今年天天让<b style={{ color: '#00f5d4' }}>「智能体」</b>干活、狂烧千万
              <b style={{ color: '#ffe047' }}>「词元」</b>、还想开
              <b style={{ color: '#ff2ed1' }}>「一人公司」</b>——行为高度疑似野生
              <b style={{ color: '#ff3366' }}>「数字员工」</b>！
            </div>
          </div>
          <button className="arcade-cta gold" onClick={startGame}>
            ▶ 立刻开始 7 关图灵自证！
          </button>
        </div>
      )}

      {/* PHASE 3: GAMEPLAY */}
      {phase === 'play' && currentStage && (
        <div className="stage-wrap">
          {/* Live AI Examiner Commentary Strip */}
          <div className="examiner-strip">
            <div className="examiner-mood">{examinerQuip.mood}</div>
            <div className="examiner-bubble">
              <span className="examiner-tag">AI审核官:</span>
              {examinerQuip.text}
            </div>
          </div>

          <div className="stage-header">
            <span className="pixel-en">{currentStage.code}</span>
            <span className="stage-tag">{currentStage.tag}</span>
          </div>

          <div className={`stage-monitor ${currentStage.isFinal ? 'boss-mode' : ''}`}>
            <PixelSprite name={currentStage.sprite} size={82} className="sprite-float" />
            <div className="stage-prompt">{currentStage.prompt}</div>
          </div>

          <div className="options-list">
            {currentStage.options.map((opt) => (
              <button
                key={opt.key}
                className="option-btn"
                onClick={(e) => handleSelectOption(opt, e)}
              >
                <div className="opt-key">{opt.key}</div>
                <div>
                  <div className="opt-title">{opt.label}</div>
                  <div className="opt-sub">{opt.sub}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* INTERACTIVE 99% SHIELD SMASH MINI-GAME */}
      {smashState && (
        <div className="smash-overlay">
          <div className="arcade-badge">FINAL BOSS // 冲破 99% 封锁</div>
          <PixelSprite name="boss99" size={104} className="sprite-float" />
          <div className="smash-meter">
            {(99 + smashState.taps * 0.2).toFixed(1)}%
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
            系统死锁在 99%！连点下方按钮发射弹幕雨冲破它！
          </div>
          <button className="smash-btn" onClick={handleSmashTap}>
            ⚡ 狂点发送「懂你意思」({smashState.taps}/{smashState.needed})
          </button>
        </div>
      )}

      {/* EXPLOSIVE REACTION MODAL */}
      {reaction && (
        <div className="reaction-overlay">
          <div className="callout-stamp" style={{ color: reaction.opt.calloutColor }}>
            {reaction.opt.callout}!
          </div>
          <div className="reaction-box">
            <div className="reaction-title">{reaction.opt.reactionTitle}</div>
            <div className="reaction-text">{reaction.opt.reactionText}</div>
            <div className="reaction-badge">{reaction.opt.badge}</div>
            <button className="arcade-cta" onClick={handleNext}>
              {stageIdx < STAGES.length - 1 ? '下一关 ▶' : '揭晓 2026 终极身份卡 ★'}
            </button>
          </div>
        </div>
      )}

      {/* PHASE 4: IDENTITY CARD RESULT */}
      {phase === 'result' && (
        <div className="result-screen">
          <div className="id-card" style={{ borderColor: finalEnding.rankColor }}>
            <div className="id-rank-row">
              <div
                className="id-rank-badge"
                style={{ backgroundColor: finalEnding.rankColor }}
              >
                {finalEnding.rank}
              </div>
              <div className="id-serial">CERT #2026-{serialNo}</div>
            </div>

            <div className="id-title">{finalEnding.title}</div>
            <div className="id-sub">{finalEnding.subtitle}</div>

            <div className="id-mid">
              <PixelSprite name={finalEnding.sprite} size={82} className="sprite-float" />
              <PixelRadar stats={stats} accent={finalEnding.rankColor} />
            </div>

            <div className="id-verdict">
              <div>{finalEnding.verdict}</div>
              <div className="id-prescription">{finalEnding.prescription}</div>
            </div>

            <div className="id-tags">
              {finalEnding.tags.map((t) => (
                <span key={t} className="id-tag">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="result-actions">
            <button
              className="arcade-cta gold"
              onClick={() => {
                audioEngine.playBling(true);
                exportIdentityPoster({ ending: finalEnding, stats, serialNo });
              }}
            >
              💾 保存 1080×1920 专属鉴定卡海报
            </button>
            <div className="result-btn-row">
              <button className="arcade-cta secondary" onClick={handleCopyShare}>
                {copiedToast ? '✅ 已复制战绩！' : '📋 复制战绩分享'}
              </button>
              <button className="arcade-cta secondary" onClick={handleRestart}>
                ↻ 换选项再测
              </button>
            </div>
            <div className="unlocked-bar">
              图鉴进度：已解锁 {unlockedIds.length} / {Object.keys(ENDINGS).length} 种 2026 碳基身份
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
