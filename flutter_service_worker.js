'use strict';
const MANIFEST = 'flutter-app-manifest';
const TEMP = 'flutter-temp-cache';
const CACHE_NAME = 'flutter-app-cache';

const RESOURCES = {"assets/AssetManifest.bin": "d8f92d87d1c438b3a65370fd3052aa61",
"assets/AssetManifest.bin.json": "f2ad3c0f61becc0e3c0fb27af295a71e",
"assets/assets/audio/hangul/%25EA%25B0%2580.wav": "00b3534e16b1c55750561dc56e305def",
"assets/assets/audio/hangul/%25EA%25B5%25AD%25EB%25B0%25A5.wav": "3c23f65f311b0caabb341ae792db8402",
"assets/assets/audio/hangul/%25EA%25B9%258C.wav": "cf4883a56451521be12e758977548f5c",
"assets/assets/audio/hangul/%25EB%2582%2598.wav": "ea17e383bb0b35c9a638087695b86d35",
"assets/assets/audio/hangul/%25EB%258B%25A4.wav": "9bf4e56f6fbfe294588dd814fdf17671",
"assets/assets/audio/hangul/%25EB%258B%25AC.wav": "4c99651ff118ea10ee8e98f4eced32e9",
"assets/assets/audio/hangul/%25EB%2594%25B0.wav": "1e80c797e4f65b53dab8e4b0b262bb87",
"assets/assets/audio/hangul/%25EB%2594%25B8.wav": "fd77cafdde46dc43e0164aefb71b00ac",
"assets/assets/audio/hangul/%25EB%259D%25BC.wav": "8f1b10bc5dc7debd2b8eddae12f3ca5d",
"assets/assets/audio/hangul/%25EB%25A7%2588.wav": "3859df99a1100e7286dd305b8e763b19",
"assets/assets/audio/hangul/%25EB%25B0%2594.wav": "df87d14f1a20dcae86b4689e2edc006e",
"assets/assets/audio/hangul/%25EB%25B9%25A0.wav": "288c66110c299ec06cc59f8d8ba824ae",
"assets/assets/audio/hangul/%25EC%2582%25AC.wav": "95a792f540c25e14de11f2c7826ff666",
"assets/assets/audio/hangul/%25EC%258B%25B8.wav": "fd3711c4360e1fac72dd0c0fb5f32a92",
"assets/assets/audio/hangul/%25EC%2595%2584%25ED%2595%2598.wav": "78999c09383a7153f11291faab6b4305",
"assets/assets/audio/hangul/%25EC%2595%2584.wav": "5bef8f26015816ca9c09d7a34f319453",
"assets/assets/audio/hangul/%25EC%2595%25BC.wav": "23ffaf995a120e2b155599ce10c1c067",
"assets/assets/audio/hangul/%25EC%2596%25B4.wav": "0db7e2320e5ee08d0e9de00ad07520d7",
"assets/assets/audio/hangul/%25EC%2597%25AC.wav": "b7b07d0b74654ae3811291acaf318d24",
"assets/assets/audio/hangul/%25EC%2598%25A4.wav": "2eac6eaa35a13c2ccb3643cc6fb262d0",
"assets/assets/audio/hangul/%25EC%2598%25B7%25EC%259D%25B4.wav": "7b311a45d78918809dc88b3893f8305e",
"assets/assets/audio/hangul/%25EC%259A%2594.wav": "ff200034a76b1b59216af0646f82526a",
"assets/assets/audio/hangul/%25EC%259A%25B0.wav": "b287c2ccf06e370c185154e7979942d3",
"assets/assets/audio/hangul/%25EC%259C%25A0.wav": "81065ce7f8f065346c3ac4f96b5bceea",
"assets/assets/audio/hangul/%25EC%259C%25BC.wav": "ad5b64a2077149c32f859ce98dbc812f",
"assets/assets/audio/hangul/%25EC%259D%25B4.wav": "2fdad9cc9be7a8539072b6c1e86f3f75",
"assets/assets/audio/hangul/%25EC%259E%2585.wav": "ba543ec6ab9354f69faa4aaebd69c974",
"assets/assets/audio/hangul/%25EC%259E%2590.wav": "b4f9bc2e45483efc51dd5df0369c9481",
"assets/assets/audio/hangul/%25EC%25A2%258B%25EB%258B%25A4.wav": "d167713b75520f00b353159e67b87614",
"assets/assets/audio/hangul/%25EC%25A7%259C.wav": "17e0a5303d7a5f872a38210b879217d2",
"assets/assets/audio/hangul/%25EC%25B0%25A8.wav": "638fe467b46d214cca692b3d86a3e3b3",
"assets/assets/audio/hangul/%25EC%25B9%25B4.wav": "fc67fa4210547223ffb30452191d31e9",
"assets/assets/audio/hangul/%25ED%2583%2580.wav": "8c3ec31aff0c09fcc9e93895ac1a9674",
"assets/assets/audio/hangul/%25ED%2583%2588.wav": "98d5954591ff4f5d2aa7e6930b1ac7f9",
"assets/assets/audio/hangul/%25ED%258C%258C.wav": "9da300d4d2b4f9b74976dc66b96d6850",
"assets/assets/audio/hangul/%25ED%2595%2598.wav": "109f8c4aafa5cf3bebb51ff75b09e12d",
"assets/assets/audio/phone/dinner-1-example.wav": "f57e0f1b25efb45f7fb59d8f2e540203",
"assets/assets/audio/phone/dinner-1-question.wav": "b13cc6087fe97c478f54553bf4f60182",
"assets/assets/audio/phone/dinner-2-example.wav": "ea3712034a6db4b1a85074f92cb906a8",
"assets/assets/audio/phone/dinner-2-question.wav": "3e4583b2768b5261ae7e23cd882d99d2",
"assets/assets/audio/phone/dinner-3-example.wav": "0dbee2aec329f59ccd1c941b27c3395e",
"assets/assets/audio/phone/dinner-3-question.wav": "9aa2cd4193425b9ea2e36e2678faefe9",
"assets/assets/audio/phone/hotel-1-example.wav": "2dd4326932752d490ba731aeac697167",
"assets/assets/audio/phone/hotel-1-question.wav": "e44ff0c60ec763864ee436bfe915c240",
"assets/assets/audio/phone/hotel-2-example.wav": "504c2db22f5f7729f56d943c1bac24aa",
"assets/assets/audio/phone/hotel-2-question.wav": "32a3dabd8223090c9fc9d53a151baafc",
"assets/assets/audio/phone/hotel-3-example.wav": "cdde06b23fc7a15d9458b356798a616d",
"assets/assets/audio/phone/hotel-3-question.wav": "7120e7e8a56e08584c74de5075e88061",
"assets/assets/audio/phone/plans-1-example.wav": "bcce72e6aea5fa9db8ff34a79f0bc06b",
"assets/assets/audio/phone/plans-1-question.wav": "5f0928432319c754035593e498aa40cb",
"assets/assets/audio/phone/plans-2-example.wav": "4d84406bab46008787daded6beefcd5d",
"assets/assets/audio/phone/plans-2-question.wav": "0bf52d452a461c332a3c9cbe9456c6ae",
"assets/assets/audio/phone/plans-3-example.wav": "c1b7c4916771087eefc19178de524831",
"assets/assets/audio/phone/plans-3-question.wav": "2fb3d307c8a0e74cce4136c1fb394c36",
"assets/assets/audio/study/advanced-opinions-1.wav": "12253481b7b849f47e37ebbe4955d85e",
"assets/assets/audio/study/advanced-opinions-2.wav": "7ba4470f8f6858ba5f15dd7402800007",
"assets/assets/audio/study/advanced-opinions-3.wav": "e8ba92126b365903f0da79ad05abaa7e",
"assets/assets/audio/study/advanced-service-1.wav": "639ab4918da921e11bd02d59dc9ba8a5",
"assets/assets/audio/study/advanced-service-2.wav": "c775a15d61b81066f8cb5e24ebd52925",
"assets/assets/audio/study/advanced-service-3.wav": "66da9947ee7d17783feec6b3946900aa",
"assets/assets/audio/study/advanced-story-1.wav": "9b29c2ca31e179ff82d09c9e7d62f1a7",
"assets/assets/audio/study/advanced-story-2.wav": "2e9f92a7ed6fefe6e0ebaaf8f00c46f2",
"assets/assets/audio/study/advanced-story-3.wav": "7570a4044c5bbcafb1e2488b5bf1139a",
"assets/assets/audio/study/basic-directions-1.wav": "0c6643b9638e2fdead1df3a70eeb8d68",
"assets/assets/audio/study/basic-directions-2.wav": "e37b9e808f73f98679103668d79ff1eb",
"assets/assets/audio/study/basic-directions-3.wav": "5045070f3ba0ae825c41692115bb56be",
"assets/assets/audio/study/basic-introductions-1.wav": "174d63e4c0ba0e6a0d175025167375a7",
"assets/assets/audio/study/basic-introductions-2.wav": "505dcc0b59dff92605f1aa11f1afd9ed",
"assets/assets/audio/study/basic-introductions-3.wav": "2132181e86d03c788c0c77aa6da1205f",
"assets/assets/audio/study/basic-shopping-1.wav": "9fb0c4f8f95fb9eaf7933d30c36d03ee",
"assets/assets/audio/study/basic-shopping-2.wav": "f121c329e6ffd3bc48b2c52092a4b616",
"assets/assets/audio/study/basic-shopping-3.wav": "5bf56407781fe45e0f72504332e4fb05",
"assets/assets/audio/study/cafe-1.wav": "ec850247df29781d76079cd592adc089",
"assets/assets/audio/study/cafe-2.wav": "08108ef24a6a829acf7993b13be1ef75",
"assets/assets/audio/study/cafe-3.wav": "078a89cc1414039aee0fcb5650428eb7",
"assets/assets/audio/study/casual.wav": "c8a84d5734fedb8bc8c32d71feade52b",
"assets/assets/audio/study/change-1.wav": "2927a3d76bb85af0850a440092f50eed",
"assets/assets/audio/study/change-2.wav": "920ab03c6ed02a6e9b85e3264b208f1e",
"assets/assets/audio/study/change-3.wav": "91cd0574bb2bb9375d26f4bae6b083c7",
"assets/assets/audio/study/formal.wav": "8c1d0fb7b27ef5fff46f47e2ddba986f",
"assets/assets/audio/study/hotel-1.wav": "2dda726b2b41063fc1d5f672458a5e00",
"assets/assets/audio/study/hotel-2.wav": "84707dfd64bb698e240ba83d438ac180",
"assets/assets/audio/study/hotel-3.wav": "801ed11b1298235afee059075ce33b25",
"assets/assets/audio/study/intermediate-appointments-1.wav": "93280d570e2f894f7f26c6372ede272e",
"assets/assets/audio/study/intermediate-appointments-2.wav": "b24c6ab3d9a5761946196a791b3cb1de",
"assets/assets/audio/study/intermediate-appointments-3.wav": "7259b9151c7f35fc684ac87a4c1eac02",
"assets/assets/audio/study/intermediate-restaurant-1.wav": "563ae15c218b9c4e2cdc10220a3b480c",
"assets/assets/audio/study/intermediate-restaurant-2.wav": "ec7143799fca1aa4eb1769aa81eb670f",
"assets/assets/audio/study/intermediate-restaurant-3.wav": "6927bb4bd4df5657684dae1501075847",
"assets/assets/audio/study/intermediate-weekend-1.wav": "26415992b10deb44f4c5a62bbb50f029",
"assets/assets/audio/study/intermediate-weekend-2.wav": "76861c97983374009272e2e35cc1b52e",
"assets/assets/audio/study/intermediate-weekend-3.wav": "255d63ff62ef457f4d11a52f34c6a5e8",
"assets/assets/audio/study/letter-song.wav": "745e7707760eebd87bd55c18a4a7fb17",
"assets/assets/audio/study/liaison-dictionary.wav": "68eec86b0475d5fa911c53f728e0a7cf",
"assets/assets/audio/study/liaison-did.wav": "ae41d8b55eec45405516110611b09fae",
"assets/assets/audio/study/liaison-eat.wav": "dd79545d66739347517eaa01c72abe42",
"assets/assets/audio/study/liaison-flower.wav": "809136c02fc338dd94191eef33b3a824",
"assets/assets/audio/study/liaison-home.wav": "96f96d081504c1e883fd799b17a71981",
"assets/assets/audio/study/liaison-line-clothes.wav": "d5e316740f579b058907ad9e7b8feb4f",
"assets/assets/audio/study/liaison-line-dictionary.wav": "c57a8715071f6fbb1660a07bd0a89e70",
"assets/assets/audio/study/liaison-line-did.wav": "bba61594a6db7318311d972c08fed83a",
"assets/assets/audio/study/liaison-line-eat.wav": "dc72fd550993523e588c7554747c211d",
"assets/assets/audio/study/liaison-line-flower.wav": "02fe8c1419746badd66edd5465c74a8b",
"assets/assets/audio/study/liaison-line-home.wav": "fc98f8c45aa9d96cabde9305e8bed845",
"assets/assets/audio/study/liaison-line-smile.wav": "e0074a43376c10c42e6db5fb927d1c43",
"assets/assets/audio/study/liaison-line-went.wav": "3bc8c84b25df2bf8aa9f6a45537cfe58",
"assets/assets/audio/study/liaison-rice.wav": "d1830c701e45cd6fa1ed71dd4d5c1437",
"assets/assets/audio/study/liaison-smile.wav": "528c3719d8fa4533984480b665340cab",
"assets/assets/audio/study/liaison-went.wav": "7d55889788b5255a18ab1bb3a0995b05",
"assets/assets/audio/study/notebook.wav": "befb41e9854388420ac53408ac326e5e",
"assets/assets/audio/study/omission-cafe-1.wav": "72a5393f45d043c5d93fd6f93ac8667d",
"assets/assets/audio/study/omission-cafe-2.wav": "6cbc85aeefea20686be9a2720a05e8fb",
"assets/assets/audio/study/omission-home-1.wav": "ddaa285c6eee560bd048ba67fa065509",
"assets/assets/audio/study/omission-home-2.wav": "8aea9a20fdfbea6091ac438d5613de37",
"assets/assets/audio/study/omission-meal-1.wav": "c0c5d7ff0aff87279fa86cd5e163de93",
"assets/assets/audio/study/omission-meal-2.wav": "caa8c0913e0158b0e27a6e74472e7400",
"assets/assets/audio/study/omission-who-1.wav": "5f2dadcb083991c03e513be09f3b7ed2",
"assets/assets/audio/study/omission-who-2.wav": "3865e91e54ecf878f087f060fd98938b",
"assets/assets/audio/study/omission-who-3.wav": "1101859c3957f9e3c0a945dbcdd990c1",
"assets/assets/audio/study/omission-who-4.wav": "68e66f7a303b29a0ca1a07766b019090",
"assets/assets/audio/study/polite.wav": "2d8911feccbc6cf565e8517a5183ee66",
"assets/assets/audio/study/red-casual.wav": "edc2d552f2a6d36f3bf0f456dc9dca3b",
"assets/assets/audio/study/red-polite.wav": "bc1c00b01c1c9bdb422c718b6c525368",
"assets/assets/audio/study/service.wav": "85f3d394fc57866b2d12d57d4419942f",
"assets/assets/audio/study/steak.wav": "b2a565760adf0f838b2f44fc3d1340e8",
"assets/assets/audio/study/subject.wav": "42e3a1cc8714219e4619d2521825d756",
"assets/assets/audio/study/tone-ask.wav": "31f0a3dcb282210074178fd825a85547",
"assets/assets/audio/study/tone-chunks.wav": "bf646fe66cf0bc09208b967a90681953",
"assets/assets/audio/study/tone-object.wav": "a135792da80ab2cd32a4d743c3a96b79",
"assets/assets/audio/study/tone-person.wav": "5587e6bfe5b2173be5574860acabbf9c",
"assets/assets/audio/study/tone-smooth.wav": "694fe97a9fd1b7b90d7f9b0e5bc8731f",
"assets/assets/audio/study/tone-tell.wav": "9860fd94efd96213f3c1fd6a67cc0a4c",
"assets/assets/data/course.json": "3f77ecacd1fa93e1e6922f3cc6f37c17",
"assets/assets/data/daily_words.json": "8ba495e9b5be5444545766aa75abccee",
"assets/assets/data/guides.json": "3eb2aadd9cfc6ed2ad38f2d9c9bb44d2",
"assets/assets/data/lessons.json": "65e15dd7401188b05d2d510979529130",
"assets/assets/data/scenarios.json": "e3a2c5b4048193f38c052c049c8ea2e7",
"assets/assets/images/design/korean-house.svg": "ef9c72371289fe8713390e05548892a1",
"assets/assets/images/design/korean-lobby.svg": "9ba24f8bbbe103955a953e455b7c0cc2",
"assets/assets/images/hangul/articulation.svg": "498428a4643209e874052e67bd7a8c0d",
"assets/assets/images/hangul/back-en.svg": "fa6a1c9e3d15cedd881f637921e0f722",
"assets/assets/images/hangul/back.svg": "7fcf798a0b14745c05eff9bb453ad1d0",
"assets/assets/images/hangul/front-en.svg": "2fbf76015926d7a11d2491b8273f6c2e",
"assets/assets/images/hangul/front.svg": "662aee0a413a20d3bb02277146a0f01f",
"assets/assets/images/hangul/glottis-en.svg": "665ae98d62b0bd639073a83225f995f1",
"assets/assets/images/hangul/glottis.svg": "a8b00dc67674ad03eb9a642b4bc0067f",
"assets/assets/images/hangul/lips-en.svg": "344b52161987399192c67371df597c7f",
"assets/assets/images/hangul/lips.svg": "cfdce51f50d6a1aba80f810ab70795b0",
"assets/assets/images/hangul/slit-en.svg": "e3798598adbbd777698321a60e4a7a3f",
"assets/assets/images/hangul/slit.svg": "35ddaeab89aacb90a42c28f7451126b4",
"assets/assets/images/hangul/tip-en.svg": "5403707150174d1db0b510d7fa979c63",
"assets/assets/images/hangul/tip.svg": "dd8d20d0c592da2b2b032f46f0862f69",
"assets/assets/videos/lesson-1.mp4": "d698652b651001d881936af93a366c68",
"assets/assets/videos/lesson-2.mp4": "3b3b6589792640998b8229da47e5a92c",
"assets/assets/videos/lesson-3.mp4": "3f1d0c94b4415ca421671df6a48c7ccd",
"assets/FontManifest.json": "dc3d03800ccca4601324923c0b1d6d57",
"assets/fonts/MaterialIcons-Regular.otf": "74446dd1d33082c712f68669f4c864d9",
"assets/NOTICES": "5f478e54f27199424119cec9ee0f71d8",
"assets/packages/cupertino_icons/assets/CupertinoIcons.ttf": "33b7d9392238c04c131b6ce224e13711",
"assets/shaders/ink_sparkle.frag": "ecc85a2e95f5e9f53123dcaf8cb9b6ce",
"assets/shaders/stretch_effect.frag": "40d68efbbf360632f614c731219e95f0",
"canvaskit/canvaskit.js": "8331fe38e66b3a898c4f37648aaf7ee2",
"canvaskit/canvaskit.js.symbols": "a3c9f77715b642d0437d9c275caba91e",
"canvaskit/canvaskit.wasm": "9b6a7830bf26959b200594729d73538e",
"canvaskit/chromium/canvaskit.js": "a80c765aaa8af8645c9fb1aae53f9abf",
"canvaskit/chromium/canvaskit.js.symbols": "e2d09f0e434bc118bf67dae526737d07",
"canvaskit/chromium/canvaskit.wasm": "a726e3f75a84fcdf495a15817c63a35d",
"canvaskit/skwasm.js": "8060d46e9a4901ca9991edd3a26be4f0",
"canvaskit/skwasm.js.symbols": "3a4aadf4e8141f284bd524976b1d6bdc",
"canvaskit/skwasm.wasm": "7e5f3afdd3b0747a1fd4517cea239898",
"canvaskit/skwasm_heavy.js": "740d43a6b8240ef9e23eed8c48840da4",
"canvaskit/skwasm_heavy.js.symbols": "0755b4fb399918388d71b59ad390b055",
"canvaskit/skwasm_heavy.wasm": "b0be7910760d205ea4e011458df6ee01",
"favicon.png": "5dcef449791fa27946b3d35ad8803796",
"flutter.js": "24bc71911b75b5f8135c949e27a2984e",
"flutter_bootstrap.js": "75d2956c01c314fcbd5adb8b16138933",
"icons/Icon-192.png": "ac9a721a12bbc803b44f645561ecb1e1",
"icons/Icon-512.png": "96e752610906ba2a93c65f8abe1645f1",
"icons/Icon-maskable-192.png": "c457ef57daa1d16f64b27b786ec2ea3c",
"icons/Icon-maskable-512.png": "301a7604d45b3e739efc881eb04896ea",
"index.html": "afc62a0a5703f2b5d2709a80d879bb0d",
"/": "afc62a0a5703f2b5d2709a80d879bb0d",
"main.dart.js": "7150cb6a368b88db8297436353227e20",
"manifest.json": "fc5a747358d40d52c0605dc5ffa54bae",
"version.json": "ab28c86a61c1cd499d56b1cf2c69b5ec"};
// The application shell files that are downloaded before a service worker can
// start.
const CORE = ["main.dart.js",
"index.html",
"flutter_bootstrap.js",
"assets/AssetManifest.bin.json",
"assets/FontManifest.json"];

// During install, the TEMP cache is populated with the application shell files.
self.addEventListener("install", (event) => {
  self.skipWaiting();
  return event.waitUntil(
    caches.open(TEMP).then((cache) => {
      return cache.addAll(
        CORE.map((value) => new Request(value, {'cache': 'reload'})));
    })
  );
});
// During activate, the cache is populated with the temp files downloaded in
// install. If this service worker is upgrading from one with a saved
// MANIFEST, then use this to retain unchanged resource files.
self.addEventListener("activate", function(event) {
  return event.waitUntil(async function() {
    try {
      var contentCache = await caches.open(CACHE_NAME);
      var tempCache = await caches.open(TEMP);
      var manifestCache = await caches.open(MANIFEST);
      var manifest = await manifestCache.match('manifest');
      // When there is no prior manifest, clear the entire cache.
      if (!manifest) {
        await caches.delete(CACHE_NAME);
        contentCache = await caches.open(CACHE_NAME);
        for (var request of await tempCache.keys()) {
          var response = await tempCache.match(request);
          await contentCache.put(request, response);
        }
        await caches.delete(TEMP);
        // Save the manifest to make future upgrades efficient.
        await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
        // Claim client to enable caching on first launch
        self.clients.claim();
        return;
      }
      var oldManifest = await manifest.json();
      var origin = self.location.origin;
      for (var request of await contentCache.keys()) {
        var key = request.url.substring(origin.length + 1);
        if (key == "") {
          key = "/";
        }
        // If a resource from the old manifest is not in the new cache, or if
        // the MD5 sum has changed, delete it. Otherwise the resource is left
        // in the cache and can be reused by the new service worker.
        if (!RESOURCES[key] || RESOURCES[key] != oldManifest[key]) {
          await contentCache.delete(request);
        }
      }
      // Populate the cache with the app shell TEMP files, potentially overwriting
      // cache files preserved above.
      for (var request of await tempCache.keys()) {
        var response = await tempCache.match(request);
        await contentCache.put(request, response);
      }
      await caches.delete(TEMP);
      // Save the manifest to make future upgrades efficient.
      await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
      // Claim client to enable caching on first launch
      self.clients.claim();
      return;
    } catch (err) {
      // On an unhandled exception the state of the cache cannot be guaranteed.
      console.error('Failed to upgrade service worker: ' + err);
      await caches.delete(CACHE_NAME);
      await caches.delete(TEMP);
      await caches.delete(MANIFEST);
    }
  }());
});
// The fetch handler redirects requests for RESOURCE files to the service
// worker cache.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== 'GET') {
    return;
  }
  var origin = self.location.origin;
  var key = event.request.url.substring(origin.length + 1);
  // Redirect URLs to the index.html
  if (key.indexOf('?v=') != -1) {
    key = key.split('?v=')[0];
  }
  if (event.request.url == origin || event.request.url.startsWith(origin + '/#') || key == '') {
    key = '/';
  }
  // If the URL is not the RESOURCE list then return to signal that the
  // browser should take over.
  if (!RESOURCES[key]) {
    return;
  }
  // If the URL is the index.html, perform an online-first request.
  if (key == '/') {
    return onlineFirst(event);
  }
  event.respondWith(caches.open(CACHE_NAME)
    .then((cache) =>  {
      return cache.match(event.request).then((response) => {
        // Either respond with the cached resource, or perform a fetch and
        // lazily populate the cache only if the resource was successfully fetched.
        return response || fetch(event.request).then((response) => {
          if (response && Boolean(response.ok)) {
            cache.put(event.request, response.clone());
          }
          return response;
        });
      })
    })
  );
});
self.addEventListener('message', (event) => {
  // SkipWaiting can be used to immediately activate a waiting service worker.
  // This will also require a page refresh triggered by the main worker.
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
    return;
  }
  if (event.data === 'downloadOffline') {
    downloadOffline();
    return;
  }
});
// Download offline will check the RESOURCES for all files not in the cache
// and populate them.
async function downloadOffline() {
  var resources = [];
  var contentCache = await caches.open(CACHE_NAME);
  var currentContent = {};
  for (var request of await contentCache.keys()) {
    var key = request.url.substring(origin.length + 1);
    if (key == "") {
      key = "/";
    }
    currentContent[key] = true;
  }
  for (var resourceKey of Object.keys(RESOURCES)) {
    if (!currentContent[resourceKey]) {
      resources.push(resourceKey);
    }
  }
  return contentCache.addAll(resources);
}
// Attempt to download the resource online before falling back to
// the offline cache.
function onlineFirst(event) {
  return event.respondWith(
    fetch(event.request).then((response) => {
      return caches.open(CACHE_NAME).then((cache) => {
        cache.put(event.request, response.clone());
        return response;
      });
    }).catch((error) => {
      return caches.open(CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((response) => {
          if (response != null) {
            return response;
          }
          throw error;
        });
      });
    })
  );
}
