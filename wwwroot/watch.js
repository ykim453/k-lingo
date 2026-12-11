function watchPage() {
  root.innerHTML = `<h1>${ui("넷플릭스로 한국어 연습", "Practice Korean with Netflix")}</h1>
    <section class="panel watch-panel"><h2>${ui("이중 자막으로 듣고 한 문장씩 반복하기", "Use bilingual subtitles and repeat lines")}</h2>
    <ol><li>${ui("PC의 Chrome에 ", "In Chrome on your computer, install the ")}<a href="https://chromewebstore.google.com/detail/trancy-ai-translator-dual/mjdbhokoopacimoekfgkcoogikbfgngb" target="_blank" rel="noopener noreferrer">${ui("Trancy 확장 프로그램", "Trancy extension")}</a>${ui('을 설치하세요.','. ')}</li>
    <li>${ui("같은 브라우저에서 넷플릭스에 로그인하고 한국어 자막을 지원하는 작품을 재생하세요.", "In the same browser, sign in to Netflix and play a title with Korean subtitles.")}</li>
    <li>${ui("재생 화면의 Trancy에서 학습 언어를 한국어, 번역 언어를 원하는 언어로 고르세요. 극장 모드에서 문장 반복을 켜면 선택한 구간을 다시 들을 수 있어요.", "In Trancy, choose Korean as the learning language and your preferred translation language. Turn on sentence repeat in Theater Mode to replay a line.")}</li></ol>
    <div class="controls"><a class="btn" href="https://www.netflix.com/browse" target="_blank" rel="noopener noreferrer">${ui("넷플릭스 열기 ↗", "Open Netflix")}</a>
    <a href="https://manual.trancy.org/en/get-started/use-extension/bilingual-subtitles/theater-mode" target="_blank" rel="noopener noreferrer">${ui("Trancy 사용 안내 ↗", "Trancy help")}</a></div>
    <small class="muted">${ui("시청·자막·반복은 넷플릭스 탭과 외부 확장에서 동작해요. 작품에 따라 자막 언어가 다를 수 있어요.", "Playback, subtitles and repeat run in the Netflix tab and extension. Subtitle languages vary by title.")}</small></section>
    <section class="panel watch-panel"><h2>${ui("배운 표현으로 내 문장 만들기", "Write a sentence using what you heard")}</h2><div id="watch-editor"></div></section>`;
  KoreanCorrection.mount(root.querySelector('#watch-editor'));
}
