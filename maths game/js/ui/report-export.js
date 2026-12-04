import { BADGES, MODS } from "../config/constants.js";
import { SFX } from "../core/audio.js";
import { state } from "../core/state.js";
import { bi as translateBi, tx as translate } from "../config/i18n.js";

export function createReportExport({ getRank, verifyCode, getTopErrorSubTypes, toast }) {
  const tx = key => translate(key, state.lang);
  const bi = value => translateBi(value, state.lang);
  function exportPNG() {
    if (!CanvasRenderingContext2D.prototype.roundRect) {
      CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
        const rad = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2);
        this.moveTo(x + rad, y);
        this.arcTo(x + w, y, x + w, y + h, rad);
        this.arcTo(x + w, y + h, x, y + h, rad);
        this.arcTo(x, y + h, x, y, rad);
        this.arcTo(x, y, x + w, y, rad);
        this.closePath();
        return this;
      };
    }
    const isEn = state.lang === 'en';
    const W = 920, H = 740, dpr = 2, cv = document.createElement('canvas');
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#101c48'); bg.addColorStop(1, '#080e26');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#fbbf24'; g.lineWidth = 4; g.strokeRect(18, 18, W - 36, H - 36);

    g.fillStyle = '#fde68a'; g.font = 'bold 24px "Noto Sans TC", Inter, sans-serif';
    g.fillText(isEn ? 'TWGHs Tsoi Wing Sing Primary School · P4 Math Report' : '東華三院蔡榮星小學 · P4 榮星數學成績單', 42, 62);
    g.fillStyle = '#fca5a5'; g.font = 'bold 13px "Noto Sans TC", Inter, sans-serif';
    g.fillText(isEn ? 'Motto: Diligence, Frugality, Loyalty & Faithfulness  |  Tomorrow\'s Leaders' : '校訓：勤・儉・忠・信  ｜  明日領袖學校 (TWGHs Tsoi Wing Sing Primary School)', 42, 85);

    const acc = state.totA ? Math.round((state.totC / state.totA) * 100) : 0;
    const rankStr = bi(getRank());
    g.fillStyle = '#e2e8f0'; g.font = 'bold 15px "Noto Sans TC", Inter, sans-serif';
    const stuLine = isEn
      ? `Student: ${state.stu.name || '—'}  |  Class: ${state.stu.cls || '—'}  |  No.: ${state.stu.no || '—'}  |  Rank: ${rankStr}`
      : `學生：${state.stu.name || '未填寫'}  |  班別：${state.stu.cls || '—'}  |  學號：${state.stu.no || '—'}  |  段位：${rankStr}`;
    g.fillText(stuLine, 42, 114, 836);
    g.fillStyle = '#7dd3fc'; g.font = '13px Inter, sans-serif';
    g.fillText(
      isEn
        ? `Verify Code: ${verifyCode()}   |   Date: ${new Date().toLocaleDateString()}   |   Total: ${state.totC}/${state.totA} (${acc}%)   |   Bosses: ${state.bosses.length}/10`
        : `校本核對碼：${verifyCode()}   |   日期：${new Date().toLocaleDateString()}   |   總答對：${state.totC}/${state.totA} (${acc}%)   |   已破魔王：${state.bosses.length}/10`,
      42, 138
    );

    MODS.forEach((m, i) => {
      const col = i % 2, row = Math.floor(i / 2), x = 42 + col * 425, y = 162 + row * 92;
      const st = state.st[m.id], a = st.t ? Math.round((st.c / st.t) * 100) : null;
      g.fillStyle = 'rgba(15,23,42,0.88)'; g.beginPath(); g.roundRect(x, y, 405, 78, 12); g.fill();
      g.strokeStyle = 'rgba(148,163,184,0.35)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = m.c; g.font = 'bold 15px "Noto Sans TC", Inter, sans-serif'; g.fillText(`${m.code} · ${bi(m.topic)}`, x + 14, y + 26);
      g.fillStyle = '#f8fafc'; g.font = 'bold 14px Inter, sans-serif'; g.fillText(`${st.c}/${st.t}  ${a !== null ? `(${a}%)` : (isEn ? '(Unpracticed)' : '(未練習)')}`, x + 14, y + 48);
      g.fillStyle = '#1e293b'; g.beginPath(); g.roundRect(x + 14, y + 58, 377, 8, 4); g.fill();
      if (a !== null) { g.fillStyle = a >= 80 ? '#34d399' : a >= 60 ? '#fbbf24' : '#f87171'; g.beginPath(); g.roundRect(x + 14, y + 58, Math.round(3.77 * a), 8, 4); g.fill(); }
    });

    const topErrs = getTopErrorSubTypes(3);
    g.fillStyle = 'rgba(15,23,42,0.88)'; g.beginPath(); g.roundRect(42, 540, 836, 152, 14); g.fill();
    g.strokeStyle = 'rgba(251,191,36,0.4)'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#fda4af'; g.font = 'bold 14px "Noto Sans TC", Inter, sans-serif';
    const errText = topErrs.length
      ? topErrs.map((e, i) => `#${i + 1} ${bi(e.label)} (${e.count}${isEn ? 'x' : '次'})`).join('  ｜  ')
      : (isEn ? 'No missed sub-topics recorded—great diligence!' : '目前未有錯題紀錄，繼續發揚勤學精神！');
    g.fillText(`${isEn ? '🎯 Top Missed Sub-Topics: ' : '🎯 最常出錯子題型 Top 3：'}${errText}`, 58, 572, 800);

   const unlockedBadges = BADGES.filter(b => state.badges.includes(b.id));
    g.fillStyle = '#fde68a'; g.font = 'bold 14px "Noto Sans TC", Inter, sans-serif';
    const badgePrefix = isEn ? `🏅 Badges (${unlockedBadges.length}/${BADGES.length}): ` : `🏅 已獲榮星勳章 (${unlockedBadges.length}/${BADGES.length})：`;
    if (!unlockedBadges.length) {
      g.fillText(`${badgePrefix}${isEn ? 'Continue practicing to unlock Wing Sing Badges!' : '繼續修煉解鎖榮星勤學勳章！'}`, 58, 608, 800);
    } else if (unlockedBadges.length <= 4) {
      const row1 = unlockedBadges.map(b => `${b.ic} ${bi(b.n)}`).join('   ');
      g.fillText(`${badgePrefix}${row1}`, 58, 608, 800);
    } else {
      const row1 = unlockedBadges.slice(0, 4).map(b => `${b.ic} ${bi(b.n)}`).join('   ');
      const row2 = unlockedBadges.slice(4).map(b => `${b.ic} ${bi(b.n)}`).join('   ');
      g.fillText(`${badgePrefix}${row1}`, 58, 604, 800);
      g.fillText(row2, 82, 628, 776);
    }
    g.fillStyle = '#94a3b8'; g.font = '12px "Noto Sans TC", Inter, sans-serif';
    g.fillText(
      isEn
        ? 'TWGHs Tsoi Wing Sing Primary School · P4 Math Adventure · Official Self-Learning Report'
        : '東華三院蔡榮星小學（TWGHs Tsoi Wing Sing Primary School）・P4 數學大冒險自主學習紀錄',
      58, 658
    );

    const a = document.createElement('a');
    a.download = `TWSPS_P4_Math_${state.stu.cls || '4A'}_${state.stu.no || '00'}.png`;
    a.href = cv.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    a.remove();
    SFX.buy(); toast(tx('pngOk'));
  }

  function copyReport() {
    const isEn = state.lang === 'en';
    const acc = state.totA ? Math.round((state.totC / state.totA) * 100) : 0;
    const lines = MODS.map(m => {
      const st = state.st[m.id], a = st.t ? `${Math.round((st.c / st.t) * 100)}%` : (isEn ? 'Unpracticed' : '未練習');
      return `- ${m.code} ${bi(m.topic)}: ${st.c}/${st.t} (${a})`;
    }).join('\n');
    const topErrs = getTopErrorSubTypes(3);
    const errSec = topErrs.length
      ? topErrs.map((e, i) => `  #${i + 1} ${bi(e.label)} (${e.count}${isEn ? 'x' : '次'})`).join('\n')
      : (isEn ? '  None (Great job!)' : '  暫無錯題（繼續保持！）');

    const txt = isEn
      ? `【TWGHs Tsoi Wing Sing Primary School · P4 Math Report】\nMotto: Diligence, Frugality, Loyalty & Faithfulness\nStudent: ${state.stu.name || '—'} | Class: ${state.stu.cls || '—'} | No.: ${state.stu.no || '—'} | Rank: ${bi(getRank())}\nVerify Code: ${verifyCode()} | Total: ${state.totC}/${state.totA} (${acc}%) | Bosses: ${state.bosses.length}/10 | Badges: ${state.badges.length}/${BADGES.length}\n${lines}\nTop Missed Sub-Topics:\n${errSec}`
      : `【東華三院蔡榮星小學・P4 榮星數學成績單】\n校訓：勤・儉・忠・信 ｜ 明日領袖學校\n學生：${state.stu.name || '未填寫'} | 班別：${state.stu.cls || '—'} | 學號：${state.stu.no || '—'} | 段位：${bi(getRank())}\n核對碼：${verifyCode()} | 總答對：${state.totC}/${state.totA} (${acc}%) | 魔王：${state.bosses.length}/10 | 勳章：${state.badges.length}/${BADGES.length}\n${lines}\n最常出錯子題型 Top 3：\n${errSec}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(() => {});
    }
    const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch {}
    document.body.removeChild(ta); SFX.buy(); toast(tx('copyOk'));
  }

  return { exportPNG, copyReport };
}
