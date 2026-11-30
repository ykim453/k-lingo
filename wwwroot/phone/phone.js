// Voice recordings belong to one practice session. Leaving its screen releases them.
const PhonePractice = (() => {
  let session = null;

  function stopAudio() {
    if (!session) return;
    session.player?.pause();
    root.querySelectorAll('audio').forEach(audio => audio.pause());
  }

  function close() {
    KoreanCorrection.stopDictation();
    if (!session) return;
    const old = session;
    stopAudio();
    session = null;
    if (old.recorder?.state === 'recording') old.recorder.stop();
    old.stream?.getTracks().forEach(track => track.stop());
    old.recordings.forEach(url => { if (url) URL.revokeObjectURL(url); });
  }

  async function open() {
    close();
    const active = session = { scenes: [], scene: null, index: 0, recordings: [], busy: false };
    root.innerHTML = '<h1>한국어 통화 연습</h1><p role="status">연습을 불러오는 중…</p>';
    try {
      if (window.phonePreview) active.scenes = window.phonePreview.scenes;
      else {
        const response = await fetch('phone/scenarios.json');
        if (!response.ok) throw Error();
        active.scenes = await response.json();
      }
      if (active === session) menu();
    } catch {
      if (active === session) {
        root.innerHTML = '<h1>한국어 통화 연습</h1><p>연습을 불러오지 못했어요.</p><button id="phone-retry">다시 시도</button>';
        document.querySelector('#phone-retry').onclick = open;
      }
    }
  }

  function menu() {
    root.innerHTML = '<h1>한국어 통화 연습</h1><p class="muted">통화 상황을 골라 한국어 질문을 듣고, 직접 답해 보세요.</p><div class="phone-menu"></div>';
    const list = root.querySelector('.phone-menu');
    session.scenes.forEach(scene => {
      const card = document.createElement('article');
      card.className = 'panel phone-card';
      card.innerHTML = `<span class="tag">${esc(scene.partner)} · 질문 ${scene.turns.length}개</span><h2>${esc(scene.title)}</h2><p>${esc(scene.brief)}</p><button>연습 시작</button>`;
      card.querySelector('button').onclick = () => {
        session.scene = scene;
        renderTurn();
        play('question');
      };
      list.append(card);
    });
  }

  function audioUrl(scene, index, part) {
    const name = `${scene.id}-${index + 1}-${part}.wav`;
    return window.phonePreview?.audio[name] ?? 'phone/audio/' + name;
  }

  function play(part) {
    const active = session;
    if (!active || active.busy) return;
    stopAudio();
    const player = new Audio(audioUrl(active.scene, active.index, part));
    active.player = player;
    player.play().catch(() => {
      if (active === session && active.player === player)
        toast('소리를 재생할 수 없어요. 듣기 버튼을 다시 눌러 주세요.');
    });
  }

  function recordingPlayer(url) {
    if (!url) return '';
    return `<label class="voice-replay">내 답변<audio controls preload="metadata" src="${esc(url)}"></audio></label>`;
  }

  function renderTurn() {
    const { scene, index, recordings } = session;
    const turn = scene.turns[index];
    root.innerHTML = `<div class="phone-top"><h1>${esc(scene.title)}</h1><button class="secondary" id="phone-exit">연습 나가기</button></div>
      <article class="phone-call">
        <div class="phone-meta"><span>${esc(scene.role)}</span><span>질문 ${index + 1} / ${scene.turns.length}</span></div>
        <h2 lang="ko">${esc(turn.question)}</h2>
        <button id="hear-question">▷ 질문 다시 듣기</button>
        <details><summary>영어 뜻</summary><p>${esc(turn.meaning)}</p></details>
      </article>
      <section class="panel phone-answer"><h2>내 차례</h2><p>${esc(turn.cue)}</p>
        <details><summary>답변 예시</summary><p lang="ko">${esc(turn.example)}</p><button id="hear-example" class="secondary">예시 듣기</button></details>
        <div id="reply-playback">${recordingPlayer(recordings[index])}</div>
        <div class="controls"><button id="record" class="secondary">${recordings[index] ? '다시 녹음' : '내 답변 녹음'}</button>
        <button id="advance">${index + 1 === scene.turns.length ? '연습 마치기' : '다음 질문'} →</button></div>
        <small class="muted" id="record-status" role="status">소리 내어 답한 뒤 넘어가세요. 녹음은 선택 사항이며 이 연습 화면에서만 보관해요.</small>
        <div id="phone-correction"></div>
      </section>`;
    KoreanCorrection.mount(root.querySelector('#phone-correction'), turn.question, stopAudio);
    root.querySelector('#phone-exit').onclick = open;
    root.querySelector('#hear-question').onclick = () => play('question');
    root.querySelector('#hear-example').onclick = () => play('example');
    root.querySelector('#record').onclick = toggleRecorder;
    root.querySelector('#advance').onclick = () => {
      if (session.busy) return;
      stopAudio();
      KoreanCorrection.stopDictation();
      if (++session.index === scene.turns.length) review();
      else { renderTurn(); play('question'); }
    };
  }

  function recorderControls(locked, label, message, canClick) {
    session.busy = locked;
    for (const id of ['advance', 'hear-question', 'hear-example'])
      root.querySelector('#' + id).disabled = locked;
    const button = root.querySelector('#record');
    button.textContent = label;
    button.disabled = !canClick;
    root.querySelector('#record-status').textContent = message;
  }

  async function toggleRecorder() {
    const active = session;
    if (active.recorder?.state === 'recording') {
      recorderControls(true, '녹음 마치는 중', '내 답변을 준비하고 있어요.', false);
      active.recorder.stop();
      return;
    }
    if (active.busy) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      toast('이 브라우저에서는 녹음을 사용할 수 없어요. 소리 내어 답한 뒤 다음 질문으로 넘어가세요.');
      return;
    }
    KoreanCorrection.stopDictation();
    stopAudio();
    recorderControls(true, '마이크 연결 중', '브라우저에서 마이크 사용을 허용해 주세요.', false);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (active !== session) { stream.getTracks().forEach(t => t.stop()); return; }
      active.stream = stream;
      const recorder = active.recorder = new MediaRecorder(stream);
      const chunks = [];
      let failed = false;
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onerror = () => { failed = true; };
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (active !== session) return;
        active.stream = active.recorder = null;
        if (chunks.length && !failed) {
          const previous = active.recordings[active.index];
          const url = URL.createObjectURL(new Blob(chunks, {type:recorder.mimeType || chunks[0].type}));
          active.recordings[active.index] = url;
          if (previous) URL.revokeObjectURL(previous);
          root.querySelector('#reply-playback').innerHTML = recordingPlayer(url);
        }
        recorderControls(false, active.recordings[active.index] ? '다시 녹음' : '내 답변 녹음',
          chunks.length && !failed ? '녹음을 마쳤어요. 내 답변을 들어볼 수 있어요.' : '녹음을 마치지 못했어요. 다시 시도하거나 다음 질문으로 넘어가세요.', true);
      };
      recorder.start();
      recorderControls(true, '녹음 마치기', '녹음 중 · 답변을 마치면 녹음 마치기를 누르세요.', true);
    } catch {
      stream?.getTracks().forEach(t => t.stop());
      if (active !== session) return;
      active.stream = active.recorder = null;
      recorderControls(false, '녹음 다시 시도', '마이크를 사용할 수 없어요. 권한을 확인하거나 녹음 없이 계속하세요.', true);
    }
  }

  function review() {
    const { scene, recordings } = session;
    root.innerHTML = `<h1>통화 연습을 마쳤어요</h1><p class="muted">${esc(scene.title)} · 질문 ${scene.turns.length}개</p>
      ${scene.turns.map((turn,index) => `<article class="panel phone-review">
        <h2 lang="ko">${esc(turn.question)}</h2><p>예시 답변 · <span lang="ko">${esc(turn.example)}</span></p>
        <audio controls preload="none" aria-label="예시 답변 듣기" src="${esc(audioUrl(scene,index,'example'))}"></audio>
        ${recordingPlayer(recordings[index])}</article>`).join('')}
      <button id="phone-finish">다른 상황 연습하기</button>`;
    root.querySelector('#phone-finish').onclick = open;
  }

  window.addEventListener('pagehide', close);
  window.addEventListener('pageshow', e => { if (e.persisted && location.hash === '#phone') open(); });
  return { open, close };
})();
