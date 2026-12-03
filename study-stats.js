(function (global) {
  "use strict";

  var KEY_QUIZ = "jksQuizAcc";
  var KEY_KANJI = "jksKanjiMiss";
  var KEY_DAYS = "jksStudyDays";
  var legacyMerged = false;

  function lsGet(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      if (v == null) return fallback;
      return JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  }

  function lsSet(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function hanChars(s) {
    var out = [];
    if (!s) return out;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (/\p{Script=Han}/u.test(c)) out.push(c);
    }
    return out;
  }

  function touchStudyDay() {
    var days = lsGet(KEY_DAYS, []);
    var t = todayStr();
    if (days.indexOf(t) === -1) {
      days.push(t);
      days.sort();
      lsSet(KEY_DAYS, days);
    }
  }

  function recordQuiz(isRead, ok) {
    touchStudyDay();
    var acc = lsGet(KEY_QUIZ, { mean: { ok: 0, total: 0 }, read: { ok: 0, total: 0 } });
    var k = isRead ? "read" : "mean";
    if (!acc[k]) acc[k] = { ok: 0, total: 0 };
    acc[k].total++;
    if (ok) acc[k].ok++;
    lsSet(KEY_QUIZ, acc);
  }

  function bumpKanji(chars, n) {
    if (!chars || !chars.length) return;
    var m = lsGet(KEY_KANJI, {});
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      m[c] = (m[c] || 0) + (n || 1);
    }
    lsSet(KEY_KANJI, m);
  }

  function recordKanjiMiss(wordKanji) {
    bumpKanji(hanChars(wordKanji), 1);
  }

  function mergeLegacy(CNT, CR) {
    if (legacyMerged) return;
    var m = lsGet(KEY_KANJI, {});
    var empty = Object.keys(m).length === 0;
    if (!empty) {
      legacyMerged = true;
      return;
    }
    function addMap(map) {
      if (!map) return;
      Object.keys(map).forEach(function (word) {
        var n = map[word] || 0;
        if (n > 0) bumpKanji(hanChars(word), n);
      });
    }
    addMap(CNT);
    addMap(CR);
    legacyMerged = true;
  }

  function startOfWeek(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var day = x.getDay();
    var diff = day === 0 ? -6 : 1 - day;
    x.setDate(x.getDate() + diff);
    return x;
  }

  function countThisWeek(days) {
    var start = startOfWeek(new Date());
    var end = new Date(start.getTime());
    end.setDate(end.getDate() + 7);
    var n = 0;
    for (var i = 0; i < days.length; i++) {
      var t = new Date(days[i] + "T12:00:00");
      if (t >= start && t < end) n++;
    }
    return n;
  }

  function pct(ok, total) {
    if (!total) return null;
    return Math.round((ok / total) * 100);
  }

  function topKanjiMiss(n) {
    var m = lsGet(KEY_KANJI, {});
    var list = Object.keys(m).map(function (k) {
      return { k: k, n: m[k] };
    });
    list.sort(function (a, b) {
      return b.n - a.n;
    });
    return list.slice(0, n || 5);
  }

  function mergeWordMiss(CNT, CR) {
    var merged = {};
    function add(map) {
      if (!map) return;
      Object.keys(map).forEach(function (word) {
        var c = map[word] || 0;
        if (c > 0) merged[word] = (merged[word] || 0) + c;
      });
    }
    add(CNT);
    add(CR);
    return merged;
  }

  function topWordMiss(CNT, CR, n) {
    var merged = mergeWordMiss(CNT, CR);
    var list = Object.keys(merged).map(function (word) {
      return { k: word, n: merged[word] };
    });
    list.sort(function (a, b) {
      return b.n - a.n;
    });
    return list.slice(0, n || 5);
  }

  function getStats(CNT, CR) {
    if (CNT || CR) mergeLegacy(CNT, CR);
    var acc = lsGet(KEY_QUIZ, { mean: { ok: 0, total: 0 }, read: { ok: 0, total: 0 } });
    var days = lsGet(KEY_DAYS, []);
    return {
      meanPct: pct(acc.mean.ok, acc.mean.total),
      readPct: pct(acc.read.ok, acc.read.total),
      meanDetail: acc.mean,
      readDetail: acc.read,
      topKanji: topKanjiMiss(5),
      topWords: topWordMiss(CNT, CR, 5),
      weekDays: countThisWeek(days),
      totalDays: days.length
    };
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderBar(label, pctVal, detail, barClass) {
    var sub = detail.total
      ? detail.ok + " / " + detail.total + "문항"
      : "아직 기록이 없어요";
    var w = pctVal == null ? 0 : pctVal;
    var txt = pctVal == null ? "—" : w + "%";
    return (
      "<div class=\"stat-bar-block\">" +
      "<div class=\"stat-bar-head\"><span>" + esc(label) + "</span><strong>" + txt + "</strong></div>" +
      "<div class=\"stat-bar-track\" aria-hidden=\"true\"><div class=\"stat-bar-fill " + barClass + "\" style=\"width:" + w + "%\"></div></div>" +
      "<div class=\"stat-bar-sub\">" + esc(sub) + "</div>" +
      "</div>"
    );
  }

  function render(el, CNT, CR) {
    if (!el) return;
    var s = getStats(CNT, CR);
    var topHtml = "";
    if (s.topKanji.length) {
      topHtml = "<ol class=\"stat-top-list\">";
      s.topKanji.forEach(function (row, i) {
        topHtml +=
          "<li><span class=\"stat-rank\">" + (i + 1) + "</span>" +
          "<span class=\"stat-kanji\">" + esc(row.k) + "</span>" +
          "<span class=\"stat-miss\">" + row.n + "회</span></li>";
      });
      topHtml += "</ol>";
    } else {
      topHtml = "<p class=\"stat-empty\">아직 틀린 한자 기록이 없어요.</p>";
    }
    var wordHtml = "";
    if (s.topWords.length) {
      wordHtml = "<ol class=\"stat-top-list\">";
      s.topWords.forEach(function (row, i) {
        wordHtml +=
          "<li><span class=\"stat-rank\">" + (i + 1) + "</span>" +
          "<span class=\"stat-kanji stat-word-entry\">" + esc(row.k) + "</span>" +
          "<span class=\"stat-miss\">" + row.n + "회</span></li>";
      });
      wordHtml += "</ol>";
    } else {
      wordHtml = "<p class=\"stat-empty\">아직 틀린 단어 기록이 없어요.</p>";
    }
    el.innerHTML =
      "<section class=\"stat-section\" aria-labelledby=\"stat-acc-title\">" +
      "<h3 id=\"stat-acc-title\">뜻 · 읽는 법 정답률</h3>" +
      "<p class=\"stat-hint\">미니 퀴즈 결과만 모아요.</p>" +
      renderBar("한글 뜻", s.meanPct, s.meanDetail, "mean") +
      renderBar("읽는 법", s.readPct, s.readDetail, "read") +
      "</section>" +
      "<section class=\"stat-section\" aria-labelledby=\"stat-top-title\">" +
      "<h3 id=\"stat-top-title\">자주 틀리는 한자 TOP5</h3>" +
      "<p class=\"stat-hint\">한 글자 단위로 모아요.</p>" +
      topHtml +
      "</section>" +
      "<section class=\"stat-section\" aria-labelledby=\"stat-word-title\">" +
      "<h3 id=\"stat-word-title\">자주 틀린 단어 TOP5</h3>" +
      "<p class=\"stat-hint\">뜻·읽기 퀴즈 오답을 합쳐요.</p>" +
      wordHtml +
      "</section>" +
      "<section class=\"stat-section stat-days\" aria-labelledby=\"stat-days-title\">" +
      "<h3 id=\"stat-days-title\">학습 일수</h3>" +
      "<div class=\"stat-day-grid\">" +
      "<div class=\"stat-day-card\"><span class=\"stat-day-num\">" + s.weekDays + "</span><span class=\"stat-day-label\">이번 주</span></div>" +
      "<div class=\"stat-day-card\"><span class=\"stat-day-num\">" + s.totalDays + "</span><span class=\"stat-day-label\">누적</span></div>" +
      "</div>" +
      "</section>";
  }

  function resetWrongRecords() {
    lsSet(KEY_KANJI, {});
    legacyMerged = false;
  }

  global.StudyStats = {
    touchStudyDay: touchStudyDay,
    recordQuiz: recordQuiz,
    recordKanjiMiss: recordKanjiMiss,
    resetWrongRecords: resetWrongRecords,
    getStats: getStats,
    render: render
  };
})(typeof window !== "undefined" ? window : this);