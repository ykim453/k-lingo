function watchPage() {
  root.innerHTML = `<h1>넷플릭스로 한국어 연습</h1>
    <section class="panel watch-panel"><h2>이중 자막으로 듣고 한 문장씩 반복하기</h2>
    <ol><li>PC의 Chrome에 <a href="https://chromewebstore.google.com/detail/trancy-ai-translator-dual/mjdbhokoopacimoekfgkcoogikbfgngb" target="_blank" rel="noopener noreferrer">Trancy 확장 프로그램</a>을 설치하세요.</li>
    <li>같은 브라우저에서 넷플릭스에 로그인하고 한국어 자막을 지원하는 작품을 재생하세요.</li>
    <li>재생 화면의 Trancy에서 학습 언어를 한국어, 번역 언어를 원하는 언어로 고르세요. 극장 모드에서 문장 반복을 켜면 선택한 구간을 다시 들을 수 있어요.</li></ol>
    <div class="controls"><a class="btn" href="https://www.netflix.com/browse" target="_blank" rel="noopener noreferrer">넷플릭스 열기 ↗</a>
    <a href="https://manual.trancy.org/en/get-started/use-extension/bilingual-subtitles/theater-mode" target="_blank" rel="noopener noreferrer">Trancy 사용 안내 ↗</a></div>
    <small class="muted">시청·자막·반복은 넷플릭스 탭과 외부 확장에서 동작해요. 작품에 따라 자막 언어가 다를 수 있어요.</small></section>
    <section class="panel watch-panel"><h2>배운 표현으로 내 문장 만들기</h2><div id="watch-editor"></div></section>`;
  KoreanCorrection.mount(root.querySelector('#watch-editor'));
}
