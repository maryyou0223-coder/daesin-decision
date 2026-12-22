/* 대신결정해드립니다 — app.js
   전부 브라우저에서 계산하는 무료 결정 도구. 서버 저장 없음. 한글과 숫자만 사용. */

(function () {
  'use strict';

  /* ============================================================
     1. 사주 기초 상수 (한글 표기만 사용)
     ============================================================ */

  const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  // 0 나무(목) · 1 불(화) · 2 흙(토) · 3 쇠(금) · 4 물(수)
  const ELEMENTS = ['나무(목)', '불(화)', '흙(토)', '쇠(금)', '물(수)'];
  const STEM_ELEMENT = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  const GENERATES = [1, 2, 3, 4, 0];   // 앞 기운이 뒤 기운을 키운다
  const OVERCOMES = [2, 3, 4, 0, 1];   // 앞 기운이 뒤 기운을 누른다
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  const TEMPLATES = [
    [
      '{stem} 일간, 오늘도 {b} 기운이 겹쳐요. 망설이면 그대로 굳어요.',
      '오늘도 {b} 기운, 내 기운과 같은 결이에요. 밀어붙여도 편해요.',
      '{b} 기운이 두 번 겹치는 날. 생각은 짧게, 결론은 그대로 가요.'
    ],
    [
      '내 {b} 기운이 오늘의 {t} 기운을 키우는 날. 먼저 움직이는 쪽이 이겨요.',
      '{b}에서 {t}로 기운이 흐르는 날. 내가 먼저 손 내미는 쪽이 맞아요.',
      '오늘은 내가 힘을 주는 날이에요. 아끼기보다 밀어붙이는 쪽이요.'
    ],
    [
      '오늘의 {t} 기운이 내 {b} 기운을 채워요. 받아들이는 쪽이 편해요.',
      '오늘이 내 {b} 기운을 북돋아 줘요. 굳이 애쓰지 않아도 풀려요.',
      '{t}에서 {b}로 기운이 들어오는 날. 순순히 받는 쪽이 이득이에요.'
    ],
    [
      '내 {b} 기운이 오늘의 {t} 기운을 누르는 날. 내 뜻대로 가도 좋아요.',
      '{b} 기운으로 오늘을 제압하는 날. 확실하게 정하는 쪽이 맞아요.',
      '오늘이 내 {b} 기운 아래로 들어와요. 결정권은 내게 있어요.'
    ],
    [
      '오늘의 {t} 기운이 내 {b} 기운을 누르는 날. 힘 빼는 쪽이 덜 지쳐요.',
      '내 {b} 기운이 눌리는 날이라 과하게 밀면 지쳐요. 가볍게 가요.',
      '오늘은 기운이 역방향이에요. 한 걸음 낮춰서 가는 쪽이 좋아요.'
    ]
  ];

  const TIMINGS = [
    '오늘 오전 10시~12시 사이',
    '오늘 오후 3시~5시 사이',
    '오늘 점심 직후 30분 안에',
    '오늘 해 질 무렵, 오후 5시~7시',
    '내일 오전 9시~11시 사이',
    '내일 오후 1시~3시 사이',
    '오늘 밤 11시 넘기기 전에',
    '이번 주 안에 첫 행동부터'
  ];

  const AVOIDS = [
    '결정한 뒤 남의 반응부터 검색하기',
    '자정 넘겨서 같은 고민 다시 하기',
    '술 한 잔 걸치고 마음 바꾸기',
    '카톡에 고민을 줄줄 길게 쓰기',
    '확신 없다며 결정을 내일로 미루기',
    '컨디션 나쁜 날에 재검토하기',
    '지인 다섯 명에게 투표 부탁하기'
  ];

  /* ============================================================
     2. 날짜·해시 도구
     ============================================================ */

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function parseDateKey(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function todayKey() {
    const now = new Date();
    return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
  }

  function julianDay(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const y2 = y + 4800 - a;
    const m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
      Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normalizeTime(value) {
    const v = String(value == null ? '' : value).trim();
    if (/^\d{1,2}$/.test(v)) {
      const h = Number(v);
      if (h >= 0 && h <= 23) return String(h);
    }
    return '모름';
  }

  /* ============================================================
     3. 결정 계산 (입력값에 대해 항상 같은 결과)
     ============================================================ */

  function computeDecision(input) {
    const birth = parseDateKey(input.birthdate);
    const day = parseDateKey(input.dateKey) || parseDateKey(todayKey());

    const jdnBirth = julianDay(birth.getFullYear(), birth.getMonth() + 1, birth.getDate());
    const dayStemIdx = ((jdnBirth + 9) % 10 + 10) % 10;
    const dayBranchIdx = ((jdnBirth + 1) % 12 + 12) % 12;
    const yearStemIdx = (((birth.getFullYear() - 4) % 10) + 10) % 10;
    const yearBranchIdx = (((birth.getFullYear() - 4) % 12) + 12) % 12;
    const birthElem = STEM_ELEMENT[dayStemIdx];

    const jdnToday = julianDay(day.getFullYear(), day.getMonth() + 1, day.getDate());
    const todayStemIdx = ((jdnToday + 9) % 10 + 10) % 10;
    const todayBranchIdx = ((jdnToday + 1) % 12 + 12) % 12;
    const todayElem = STEM_ELEMENT[todayStemIdx];

    // 기운 관계: 0 같은 기운 · 1 내가 오늘을 키움 · 2 오늘이 나를 채움 · 3 내가 오늘을 누름 · 4 오늘이 나를 누름
    let relation;
    if (birthElem === todayElem) relation = 0;
    else if (GENERATES[birthElem] === todayElem) relation = 1;
    else if (GENERATES[todayElem] === birthElem) relation = 2;
    else if (OVERCOMES[birthElem] === todayElem) relation = 3;
    else relation = 4;

    const time = normalizeTime(input.time);
    let hourBranchIdx = null;
    let hourStemIdx = null;
    if (time !== '모름') {
      const hour = Number(time);
      hourBranchIdx = Math.floor(((hour + 1) % 24) / 2);
      hourStemIdx = ((dayStemIdx % 5) * 2 + hourBranchIdx) % 10;
    }

    const seed = fnv1a([
      input.question, input.optA, input.optB, input.birthdate, time, input.dateKey
    ].join('|'));
    const rng = mulberry32(seed);

    const verdictA = rng() < 0.5;
    const confidence = Math.round(58 + rng() * 36);
    const timing = TIMINGS[Math.floor(rng() * TIMINGS.length)];
    const avoid = AVOIDS[Math.floor(rng() * AVOIDS.length)];
    const template = TEMPLATES[relation][Math.floor(rng() * TEMPLATES[relation].length)];

    const letter = verdictA ? 'A' : 'B';
    const option = verdictA ? input.optA : input.optB;
    const reason = template
      .replace(/\{stem\}/g, STEMS[dayStemIdx])
      .replace(/\{b\}/g, ELEMENTS[birthElem])
      .replace(/\{t\}/g, ELEMENTS[todayElem]) + ' 오늘의 답은 ' + letter + ' 선택.';

    const dateLabel = day.getFullYear() + '.' + pad2(day.getMonth() + 1) + '.' + pad2(day.getDate()) +
      ' ' + WEEKDAYS[day.getDay()] + '요일';
    const cardNo = input.dateKey.replace(/-/g, '') + '-' + String(100 + (seed % 900));
    const dayMaster = STEMS[dayStemIdx] + ' · ' + ELEMENTS[birthElem] + ' 일간';

    return {
      question: input.question,
      optA: input.optA,
      optB: input.optB,
      letter: letter,
      option: option,
      confidence: confidence,
      reason: reason,
      timing: timing,
      avoid: avoid,
      dayMaster: dayMaster,
      dateLabel: dateLabel,
      cardNo: cardNo,
      dateKey: input.dateKey,
      birthdate: input.birthdate,
      // 아래 값들은 계산 근거를 남겨 두기 위한 정보
      meta: {
        dayStem: STEMS[dayStemIdx],
        dayBranch: BRANCHES[dayBranchIdx],
        yearStem: STEMS[yearStemIdx],
        yearBranch: BRANCHES[yearBranchIdx],
        birthElement: ELEMENTS[birthElem],
        todayStem: STEMS[todayStemIdx],
        todayBranch: BRANCHES[todayBranchIdx],
        todayElement: ELEMENTS[todayElem],
        relation: relation,
        hourStem: hourStemIdx === null ? null : STEMS[hourStemIdx],
        hourBranch: hourBranchIdx === null ? null : BRANCHES[hourBranchIdx]
      }
    };
  }

  /* ============================================================
     4. 화면 요소
     ============================================================ */

  const $ = function (sel) { return document.querySelector(sel); };

  const inputView = $('#view-input');
  const resultView = $('#view-result');
  const decisionForm = $('#decision-form');
  const questionInput = $('#question');
  const optAInput = $('#optA');
  const optBInput = $('#optB');
  const birthdateInput = $('#birthdate');
  const timeSelect = $('#birthtime');
  const formError = $('#form-error');
  const chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  const actionNote = $('#action-note');
  const waitlistForm = $('#waitlist-form');
  const waitlistEmail = $('#waitlist-email');
  const waitlistPay = $('#waitlist-pay');
  const waitlistNote = $('#waitlist-note');

  let currentState = null;
  let currentDecision = null;

  /* ============================================================
     5. 결과 렌더링 (DOM 카드)
     ============================================================ */

  function renderResult(d) {
    $('#card-no').textContent = 'NO. ' + d.cardNo;
    $('#card-question').textContent = d.question;
    $('#card-badge').textContent = d.letter;
    $('#card-kicker').textContent = d.letter + ' 선택';
    $('#card-option').textContent = d.option;
    $('#card-pct').textContent = d.confidence + '%';
    $('#card-meter-track').setAttribute('aria-label', '결정 확신도 ' + d.confidence + '%');
    $('#card-reason').textContent = d.reason;
    $('#card-timing').textContent = d.timing;
    $('#card-avoid').textContent = d.avoid;
    $('#card-daymaster').textContent = d.dayMaster;
    $('#card-date').textContent = d.dateLabel;

    const fill = $('#card-meter');
    fill.style.width = '0%';
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        fill.style.width = d.confidence + '%';
      });
    });

    actionNote.textContent = '';
    waitlistNote.textContent = '';
  }

  function showInput() {
    resultView.hidden = true;
    inputView.hidden = false;
  }

  function showResult() {
    inputView.hidden = true;
    resultView.hidden = false;
    window.scrollTo(0, 0);
  }

  /* ============================================================
     6. 주소 해시로 결과 공유
     ============================================================ */

  function buildHash(state) {
    const p = new URLSearchParams();
    p.set('q', state.question);
    p.set('a', state.optA);
    p.set('b', state.optB);
    p.set('bd', state.birthdate);
    p.set('bt', state.time);
    p.set('d', state.dateKey);
    return '#' + p.toString();
  }

  function readHash() {
    const raw = window.location.hash.replace(/^#/, '');
    if (!raw) return null;
    let p;
    try {
      p = new URLSearchParams(raw);
    } catch (err) {
      return null;
    }
    const state = {
      question: String(p.get('q') || '').trim().slice(0, 60),
      optA: String(p.get('a') || '').trim().slice(0, 20),
      optB: String(p.get('b') || '').trim().slice(0, 20),
      birthdate: String(p.get('bd') || ''),
      time: normalizeTime(p.get('bt')),
      dateKey: String(p.get('d') || todayKey())
    };
    if (!state.question || !state.optA || !state.optB) return null;
    if (!parseDateKey(state.birthdate) || state.birthdate < '1900-01-01') return null;
    if (!parseDateKey(state.dateKey)) state.dateKey = todayKey();
    return state;
  }

  /* ============================================================
     7. 입력 폼
     ============================================================ */

  function clearInvalid() {
    [questionInput, optAInput, optBInput, birthdateInput].forEach(function (el) {
      el.classList.remove('is-invalid');
    });
    formError.hidden = true;
    formError.textContent = '';
  }

  function fillFromState(state) {
    questionInput.value = state.question;
    optAInput.value = state.optA;
    optBInput.value = state.optB;
    birthdateInput.value = state.birthdate;
    timeSelect.value = state.time;
  }

  decisionForm.addEventListener('submit', function (event) {
    event.preventDefault();
    clearInvalid();

    const state = {
      question: questionInput.value.trim(),
      optA: optAInput.value.trim(),
      optB: optBInput.value.trim(),
      birthdate: birthdateInput.value,
      time: normalizeTime(timeSelect.value),
      dateKey: todayKey()
    };

    const invalid = [];
    if (!state.question) { invalid.push(questionInput); }
    if (!state.optA) { invalid.push(optAInput); }
    if (!state.optB) { invalid.push(optBInput); }
    if (!state.birthdate) { invalid.push(birthdateInput); }

    let message = '';
    if (invalid.length) {
      message = '고민 한 줄과 선택지 A, B, 생년월일을 모두 입력해 주세요.';
      invalid.forEach(function (el) { el.classList.add('is-invalid'); });
    } else if (!parseDateKey(state.birthdate) || state.birthdate < '1900-01-01') {
      message = '생년월일을 1900년 이후 날짜로 다시 골라 주세요.';
      birthdateInput.classList.add('is-invalid');
      invalid.push(birthdateInput);
    } else if (state.birthdate > state.dateKey) {
      message = '아직 오지 않은 날짜예요. 생년월일을 다시 확인해 주세요.';
      birthdateInput.classList.add('is-invalid');
      invalid.push(birthdateInput);
    }

    if (message) {
      formError.textContent = message;
      formError.hidden = false;
      if (invalid[0]) invalid[0].focus();
      return;
    }

    currentState = state;
    currentDecision = computeDecision(state);
    renderResult(currentDecision);

    const hash = buildHash(state);
    try {
      window.history.replaceState(null, '', hash);
    } catch (err) {
      window.location.hash = hash.slice(1);
    }
    showResult();
  });

  chips.forEach(function (chip) {
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', function () {
      questionInput.value = chip.dataset.q;
      optAInput.value = chip.dataset.a;
      optBInput.value = chip.dataset.b;
      chips.forEach(function (c) {
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      clearInvalid();
      if (!birthdateInput.value) birthdateInput.focus();
      else questionInput.focus();
    });
  });

  [questionInput, optAInput, optBInput].forEach(function (el) {
    el.addEventListener('input', function () {
      chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    });
  });

  birthdateInput.max = todayKey();

  function backToInput() {
    showInput();
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (err) {
      window.location.hash = '';
    }
    window.scrollTo(0, 0);
    questionInput.focus({ preventScroll: true });
  }

  $('#btn-again').addEventListener('click', backToInput);
  $('#btn-new-top').addEventListener('click', backToInput);

  /* ============================================================
     8. 링크 복사
     ============================================================ */

  function setActionNote(text) {
    actionNote.textContent = text;
  }

  function copyLink() {
    const url = window.location.href;
    const done = '링크를 복사했어요. 같은 고민이면 같은 답이 나와요.';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        setActionNote(done);
      }).catch(function () {
        fallbackCopy(url) ? setActionNote(done) : setActionNote('복사가 막혀 있어요. 주소창의 링크를 길게 눌러 복사해 주세요.');
      });
      return;
    }
    fallbackCopy(url) ? setActionNote(done) : setActionNote('복사가 막혀 있어요. 주소창의 링크를 길게 눌러 복사해 주세요.');
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  $('#btn-copy').addEventListener('click', copyLink);

  /* ============================================================
     9. 결과 카드 이미지 저장 (캔버스 1080 x 1350, 4:5 PNG)
     ============================================================ */

  const CANVAS_W = 1080;
  const CANVAS_H = 1350;
  const PALETTE = {
    bg: '#FAF9F6',
    paper: '#FFFDF8',
    ink: '#141413',
    muted: '#736E65',
    line: '#DCD6CA',
    track: '#E8E2D7',
    accent: '#D9482F',
    cream: '#FFFDF8'
  };
  const SANS = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
  const SERIF = '"Noto Serif KR", Batang, Georgia, serif';

  function setFont(ctx, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function drawText(ctx, text, x, y, font, color, align) {
    setFont(ctx, font, color, align);
    ctx.fillText(text, x, y);
  }

  function wrapLines(ctx, text, maxWidth) {
    const lines = [];
    String(text).split('\n').forEach(function (para) {
      const words = para.split(' ');
      let line = '';
      words.forEach(function (word) {
        const candidate = line ? line + ' ' + word : word;
        if (ctx.measureText(candidate).width <= maxWidth) {
          line = candidate;
          return;
        }
        if (line) {
          lines.push(line);
          line = '';
        }
        if (ctx.measureText(word).width <= maxWidth) {
          line = word;
          return;
        }
        // 단어 하나가 한 줄을 넘으면 글자 단위로 쪼갠다
        let chunk = '';
        Array.from(word).forEach(function (ch) {
          const test = chunk + ch;
          if (chunk && ctx.measureText(test).width > maxWidth) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk = test;
          }
        });
        line = chunk;
      });
      if (line) lines.push(line);
    });
    return lines;
  }

  function fitLines(ctx, text, maxWidth, maxLines, fontFn, start, min) {
    let size = start;
    let lines = [];
    while (size >= min) {
      ctx.font = fontFn(size);
      lines = wrapLines(ctx, text, maxWidth);
      if (lines.length <= maxLines) break;
      size -= 2;
    }
    if (size < min) {
      size = min;
      ctx.font = fontFn(size);
      lines = wrapLines(ctx, text, maxWidth);
      if (lines.length > maxLines) {
        lines = lines.slice(0, maxLines);
        let cut = lines[maxLines - 1];
        while (cut.length > 1 && ctx.measureText(cut + '…').width > maxWidth) {
          cut = cut.slice(0, -1);
        }
        lines[maxLines - 1] = cut + '…';
      }
    }
    return { size: size, lines: lines };
  }

  function fitOneLine(ctx, text, maxWidth, fontFn, start, min) {
    let size = start;
    while (size > min) {
      ctx.font = fontFn(size);
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  function renderCardCanvas(d) {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    const M = 84;
    const R = CANVAS_W - M;
    const MAXW = R - M;

    // 바탕과 테두리
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(43, 43, CANVAS_W - 86, CANVAS_H - 86);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, CANVAS_W - 84, CANVAS_H - 84);

    // 헤더
    drawText(ctx, '대신결정해드립니다', M, 128, '800 30px ' + SANS, PALETTE.ink, 'left');
    drawText(ctx, 'NO. ' + d.cardNo, R, 126, '500 23px ' + SANS, PALETTE.muted, 'right');
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, 158);
    ctx.lineTo(R, 158);
    ctx.stroke();

    // 고민
    drawText(ctx, '오늘의 고민', M, 216, '700 23px ' + SANS, PALETTE.muted, 'left');
    const q = fitLines(ctx, d.question, MAXW, 2, function (s) { return '700 ' + s + 'px ' + SERIF; }, 50, 30);
    const qLineH = Math.round(q.size * 1.3);
    const qFirst = 216 + 18 + q.size;
    setFont(ctx, '700 ' + q.size + 'px ' + SERIF, PALETTE.ink, 'left');
    q.lines.forEach(function (ln, i) {
      ctx.fillText(ln, M, qFirst + i * qLineH);
    });
    let y = qFirst + (q.lines.length - 1) * qLineH + 34;

    // 결론 배지와 선택지
    const badge = 92;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(M, y + 6, badge, badge);
    drawText(ctx, d.letter, M + badge / 2, y + 6 + badge / 2 + 20, '900 58px ' + SERIF, PALETTE.cream, 'center');

    const tx = M + badge + 22;
    const tw = R - tx;
    drawText(ctx, d.letter + ' 선택', tx, y + 36, '700 28px ' + SANS, PALETTE.accent, 'left');
    const optSize = fitOneLine(ctx, d.option, tw, function (s) { return '900 ' + s + 'px ' + SERIF; }, 66, 34);
    const optBaseline = y + 36 + 16 + optSize;
    drawText(ctx, d.option, tx, optBaseline, '900 ' + optSize + 'px ' + SERIF, PALETTE.ink, 'left');
    y = optBaseline + 26;

    // 확신도 막대
    const meterLabelY = y + 36;
    drawText(ctx, '결정 확신도', M, meterLabelY, '600 24px ' + SANS, PALETTE.muted, 'left');
    drawText(ctx, d.confidence + '%', R, meterLabelY + 2, '700 34px ' + SANS, PALETTE.ink, 'right');
    const barY = meterLabelY + 16;
    ctx.fillStyle = PALETTE.track;
    ctx.fillRect(M, barY, MAXW, 14);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(M, barY, Math.round(MAXW * d.confidence / 100), 14);
    let fy = barY + 14 + 40;

    // 근거·타이밍·피할 것 — 남는 세로 공간을 세 구역 사이에 고르게 나눈다
    const facts = [
      { label: '한 줄 근거', text: d.reason, maxLines: 2 },
      { label: '추천 타이밍', text: d.timing, maxLines: 1 },
      { label: '오늘 피할 것', text: d.avoid, maxLines: 1 }
    ];
    const fits = facts.map(function (f) {
      const fit = fitLines(ctx, f.text, MAXW, f.maxLines, function (s) { return '500 ' + s + 'px ' + SANS; }, 33, 25);
      const lineH = Math.round(fit.size * 1.42);
      const height = 26 + 16 + fit.size + (fit.lines.length - 1) * lineH + 22;
      return { fit: fit, lineH: lineH, height: height };
    });
    const baseGap = 34;
    const totalH = fits.reduce(function (acc, f) { return acc + f.height; }, 0) + baseGap * (facts.length - 1);
    const footerLineY = 1176;
    const available = footerLineY - 30 - fy;
    const extra = Math.max(0, available - totalH);
    const gap = baseGap + Math.min(64, Math.floor(extra / (facts.length - 1)));

    facts.forEach(function (f, idx) {
      const fit = fits[idx].fit;
      const lineH = fits[idx].lineH;
      drawText(ctx, f.label, M, fy + 26, '700 23px ' + SANS, PALETTE.accent, 'left');
      const firstBase = fy + 26 + 16 + fit.size;
      setFont(ctx, '500 ' + fit.size + 'px ' + SANS, PALETTE.ink, 'left');
      fit.lines.forEach(function (ln, i) {
        ctx.fillText(ln, M, firstBase + i * lineH);
      });
      const lastBase = firstBase + (fit.lines.length - 1) * lineH;
      fy = lastBase + 22;
      if (idx < facts.length - 1) {
        const nextTop = fy + gap;
        const dividerY = Math.round((fy + nextTop) / 2);
        ctx.strokeStyle = PALETTE.line;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(M, dividerY);
        ctx.lineTo(R, dividerY);
        ctx.stroke();
        fy = nextTop;
      }
    });

    // 하단 도장과 날짜
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, footerLineY);
    ctx.lineTo(R, footerLineY);
    ctx.stroke();

    ctx.save();
    ctx.translate(M + 40, 1234);
    ctx.rotate(-3 * Math.PI / 180);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(-40, -36, 80, 80);
    drawText(ctx, '결정', 0, 10, '800 26px ' + SERIF, PALETTE.cream, 'center');
    ctx.restore();

    drawText(ctx, d.dayMaster, M + 106, 1230, '700 27px ' + SANS, PALETTE.ink, 'left');
    drawText(ctx, d.dateLabel + ' · 재미로 보는 결정 가이드', M + 106, 1270, '500 22px ' + SANS, PALETTE.muted, 'left');

    return canvas;
  }

  function loadCanvasFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const sample = '대신결정해드립니다 오늘의 답은 결정 선택';
    const loads = [
      document.fonts.load('700 50px "Noto Serif KR"', sample),
      document.fonts.load('900 60px "Noto Serif KR"', sample),
      document.fonts.load('800 30px "Pretendard Variable"', sample),
      document.fonts.load('700 30px "Pretendard Variable"', sample),
      document.fonts.load('600 30px "Pretendard Variable"', sample),
      document.fonts.load('500 30px "Pretendard Variable"', sample)
    ];
    return Promise.all(loads).catch(function () { return []; }).then(function () {
      return document.fonts.ready.catch(function () { return null; });
    });
  }

  function exportResultImage() {
    if (!currentDecision || !currentState) return;
    setActionNote('결과 이미지를 만드는 중이에요...');
    loadCanvasFonts().then(function () {
      const canvas = renderCardCanvas(currentDecision);
      const filename = 'daesin-decision-' + currentState.dateKey.replace(/-/g, '') + '.png';

      function triggerDownload(href) {
        const a = document.createElement('a');
        a.href = href;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      function finish() {
        setActionNote('결과 이미지를 저장했어요. 스토리·스레드·카톡에 바로 올려 보세요.');
      }

      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) {
            const url = URL.createObjectURL(blob);
            triggerDownload(url);
            window.setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
            finish();
          } else {
            try {
              triggerDownload(canvas.toDataURL('image/png'));
              finish();
            } catch (err) {
              setActionNote('이미지 저장이 브라우저에서 막혔어요. 화면을 캡처해서 올려 주세요.');
            }
          }
        }, 'image/png');
      } else {
        try {
          triggerDownload(canvas.toDataURL('image/png'));
          finish();
        } catch (err) {
          setActionNote('이미지 저장이 브라우저에서 막혔어요. 화면을 캡처해서 올려 주세요.');
        }
      }
    });
  }

  $('#btn-save').addEventListener('click', exportResultImage);

  /* ============================================================
     10. 출시 알림 신청 (서버 없음 · 이 기기에만 저장)
     ============================================================ */

  const WAITLIST_KEY = 'daesin_waitlist_v1';

  waitlistForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const email = waitlistEmail.value.trim();
    const pay = waitlistPay.checked;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 80) {
      waitlistNote.textContent = '이메일 주소를 한 번 더 확인해 주세요.';
      waitlistEmail.focus();
      return;
    }

    let saved = false;
    try {
      const raw = window.localStorage.getItem(WAITLIST_KEY);
      let list = [];
      try { list = raw ? JSON.parse(raw) : []; } catch (err) { list = []; }
      if (!Array.isArray(list)) list = [];
      const item = {
        email: email,
        pay: pay,
        at: new Date().toISOString(),
        decision: currentDecision ? currentDecision.cardNo : null
      };
      const idx = list.findIndex(function (x) { return x && x.email === email; });
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      window.localStorage.setItem(WAITLIST_KEY, JSON.stringify(list));
      saved = true;
    } catch (err) {
      saved = false;
    }

    if (saved) {
      waitlistNote.textContent = '알림 신청을 이 기기에 저장해 두었어요. 자동 발송 서버는 아직 연결 전이라 메일은 따로 가지 않아요.';
    } else {
      waitlistNote.textContent = '브라우저 저장 공간이 막혀 있어 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    }
  });

  /* ============================================================
     11. 태어난 시간 목록과 첫 화면
     ============================================================ */

  function populateTimeSelect() {
    for (let h = 0; h < 24; h += 1) {
      const opt = document.createElement('option');
      opt.value = String(h);
      if (h === 0) opt.textContent = '0시 (자정)';
      else if (h < 12) opt.textContent = '오전 ' + h + '시';
      else if (h === 12) opt.textContent = '낮 12시';
      else opt.textContent = '오후 ' + (h - 12) + '시';
      timeSelect.appendChild(opt);
    }
  }

  function init() {
    populateTimeSelect();
    birthdateInput.max = todayKey();

    const fromHash = readHash();
    if (fromHash) {
      applyState(fromHash);
    }
  }

  function applyState(state) {
    fillFromState(state);
    currentState = state;
    currentDecision = computeDecision(state);
    renderResult(currentDecision);
    showResult();
  }

  // 주소만 바꿔서 공유 링크를 여는 경우에도 결과를 바로 보여 준다
  window.addEventListener('hashchange', function () {
    const state = readHash();
    if (state) applyState(state);
  });

  init();
})();
