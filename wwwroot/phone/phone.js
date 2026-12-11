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
    root.innerHTML = '<h1>'+ui("한국어 통화 연습", "Korean call practice")+'</h1><p role="status">'+ui("연습을 불러오는 중…", "Loading practice…")+'</p>';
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
        root.innerHTML = '<h1>'+ui("한국어 통화 연습", "Korean call practice")+'</h1><p>'+ui("연습을 불러오지 못했어요.", "Could not load practice.")+'</p><button id="phone-retry">'+ui("다시 시도", "Try again")+'</button>';
        document.querySelector('#phone-retry').onclick = open;
      }
    }
  }

  const englishScenes = {
    hotel: ['Book a hotel room', 'Hotel reception', 'Call to book a room for two nights starting Friday.', ['Say you would like to book a room.', 'Say you will arrive on Friday.', 'Say you will stay for two nights.']],
    dinner: ['Reserve a table', 'Restaurant staff', 'Reserve a table for two for dinner tonight.', ['Say you would like to reserve a table tonight.', 'Say there will be two of you.', 'Ask whether 7 p.m. is available.']],
    plans: ['Reschedule with a friend', 'Your friend Jamie', 'Call a friend to move today’s plans to tomorrow.', ['Apologize and say you cannot meet today.', 'Suggest tomorrow afternoon.', 'Agree and say you will see your friend tomorrow.']]
  };
  const sceneTitle = scene => ui(scene.title, englishScenes[scene.id]?.[0] || scene.title);
  const scenePartner = (scene, field) => ui(scene[field], englishScenes[scene.id]?.[1] || scene[field]);

  function menu() {
    root.innerHTML = '<h1>'+ui("한국어 통화 연습", "Korean call practice")+'</h1><p class="muted">'+ui("통화 상황을 골라 한국어 질문을 듣고, 직접 답해 보세요.", "Choose a scenario, listen to the Korean questions and try answering aloud.")+'</p><div class="phone-menu"></div>';
    const list = root.querySelector('.phone-menu');
    session.scenes.forEach(scene => {
      const card = document.createElement('article');
      card.className = 'panel phone-card';
      card.innerHTML = `<span class="tag">${esc(scenePartner(scene, 'partner'))} · ${ui('질문 '+scene.turns.length+'개',scene.turns.length+' questions')}</span><h2>${esc(sceneTitle(scene))}</h2><p>${esc(ui(scene.brief,englishScenes[scene.id]?.[2]||scene.brief))}</p><button>${ui("연습 시작", "Start practice")}</button>`;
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
        toast(ui("소리를 재생할 수 없어요. 듣기 버튼을 다시 눌러 주세요.", "Could not play the audio. Try pressing Listen again."));
    });
  }

  function recordingPlayer(url) {
    if (!url) return '';
    return `<label class="voice-replay">${ui('내 답변','My answer')}<audio controls preload="metadata" src="${esc(url)}"></audio></label>`;
  }

  function renderTurn() {
    const { scene, index, recordings } = session;
    const turn = scene.turns[index];
    root.innerHTML = `<div class="phone-top"><h1>${esc(sceneTitle(scene))}</h1><button class="secondary" id="phone-exit">${ui("연습 나가기", "Exit practice")}</button></div>
      <article class="phone-call">
        <div class="phone-meta"><span>${esc(scenePartner(scene, 'role'))}</span><span>${ui('질문','Question')} ${index + 1} / ${scene.turns.length}</span></div>
        <h2 lang="ko">${esc(turn.question)}</h2>
        <button id="hear-question">${ui("▷ 질문 다시 듣기", "▷ Replay question")}</button>
        <details><summary>${ui("영어 뜻", "English meaning")}</summary><p>${esc(turn.meaning)}</p></details>
      </article>
      <section class="panel phone-answer"><h2>${ui("내 차례", "Your turn")}</h2><p>${esc(ui(turn.cue,englishScenes[scene.id]?.[3][index]||turn.cue))}</p>
        <details><summary>${ui("답변 예시", "Example answer")}</summary><p lang="ko">${esc(turn.example)}</p><button id="hear-example" class="secondary">${ui("예시 듣기", "Listen to the example")}</button></details>
        <div id="reply-playback">${recordingPlayer(recordings[index])}</div>
        <div class="controls"><button id="record" class="secondary">${recordings[index] ? ui("다시 녹음", "Record again") : ui("내 답변 녹음", "Record my answer")}</button>
        <button id="advance">${index + 1 === scene.turns.length ? ui("연습 마치기", "Finish practice") : ui("다음 질문", "Next question")} →</button></div>
        <small class="muted" id="record-status" role="status">${ui("소리 내어 답한 뒤 넘어가세요. 녹음은 선택 사항이며 이 연습 화면에서만 보관해요.", "Answer aloud before continuing. Recording is optional and stays on this practice screen.")}</small>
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
      recorderControls(true, ui("녹음 마치는 중", "Finishing recording"), ui("내 답변을 준비하고 있어요.", "Preparing your recording."), false);
      active.recorder.stop();
      return;
    }
    if (active.busy) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      toast(ui("이 브라우저에서는 녹음을 사용할 수 없어요. 소리 내어 답한 뒤 다음 질문으로 넘어가세요.", "Recording is unavailable. Answer aloud and continue to the next question."));
      return;
    }
    KoreanCorrection.stopDictation();
    stopAudio();
    recorderControls(true, ui("마이크 연결 중", "Connecting microphone"), ui("브라우저에서 마이크 사용을 허용해 주세요.", "Allow microphone access in the browser to record."), false);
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
        recorderControls(false, active.recordings[active.index] ? ui("다시 녹음", "Record again") : ui("내 답변 녹음", "Record my answer"),
          chunks.length && !failed ? ui("녹음을 마쳤어요. 내 답변을 들어볼 수 있어요.", "Recording saved for this practice. Listen to your answer below.") : ui("녹음을 마치지 못했어요. 다시 시도하거나 다음 질문으로 넘어가세요.", "Recording failed. Try again or continue to the next question."), true);
      };
      recorder.start();
      recorderControls(true, ui("녹음 마치기", "Stop recording"), ui("녹음 중 · 답변을 마치면 녹음 마치기를 누르세요.", "Recording. Choose Stop recording when you finish."), true);
    } catch {
      stream?.getTracks().forEach(t => t.stop());
      if (active !== session) return;
      active.stream = active.recorder = null;
      recorderControls(false, ui("녹음 다시 시도", "Retry recording"), ui("마이크를 사용할 수 없어요. 권한을 확인하거나 녹음 없이 계속하세요.", "Microphone unavailable. Check permissions or continue without recording."), true);
    }
  }

  function review() {
    const { scene, recordings } = session;
    root.innerHTML = `<h1>${ui("통화 연습을 마쳤어요", "Call practice complete")}</h1><p class="muted">${esc(sceneTitle(scene))} · ${ui('질문 '+scene.turns.length+'개', scene.turns.length+' questions')}</p>
      ${scene.turns.map((turn,index) => `<article class="panel phone-review">
        <h2 lang="ko">${esc(turn.question)}</h2><p>${ui('예시 답변','Example answer')} · <span lang="ko">${esc(turn.example)}</span></p>
        <audio controls preload="none" aria-label="${ui('예시 답변 듣기','Listen to example answer')}" src="${esc(audioUrl(scene,index,'example'))}"></audio>
        ${recordingPlayer(recordings[index])}</article>`).join('')}
      <button id="phone-finish">${ui("다른 상황 연습하기", "Try another scenario")}</button>`;
    root.querySelector('#phone-finish').onclick = open;
  }

  window.addEventListener('pagehide', close);
  window.addEventListener('pageshow', e => { if (e.persisted && location.hash === '#phone') open(); });
  return { open, close };
})();
