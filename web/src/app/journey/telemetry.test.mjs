import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  buildTelemetryPaths,
  cameraZoomForPhase,
  craftSpeed,
  flightAltitude,
  formatDuration,
  railElevation,
  statusForPhase,
} from './telemetry.ts';
import {
  ADVANTAGES,
  CHAPTERS,
  EXCLUDED,
  FOUNDERS,
  INCLUDED,
  LEGS,
  MOMENTS,
  TOUR_WAVES,
  WHATSAPP_TOURS,
  whatsappLink,
} from '../data/tour.ts';
import { APPROVED_VISAS, VISA_HERO_COPY } from '../data/visa.ts';

test('flightAltitude climbs from 0, cruises near peak, and lands cleanly at 0', () => {
  assert.equal(flightAltitude(0, 11000), 0);
  assert.equal(flightAltitude(1, 11000), 0);
  const cruise = flightAltitude(0.5, 11000);
  assert.ok(cruise >= 10800 && cruise <= 11000, `expected cruise near 11000, got ${cruise}`);
  assert.ok(flightAltitude(0.12, 11000) > 1000 && flightAltitude(0.12, 11000) < 9500);
});

test('railElevation interpolates smoothly from Zürich to Mürren (408m → 1650m)', () => {
  assert.equal(railElevation(0, 408, 1200, 1650), 408);
  assert.equal(railElevation(1, 408, 1200, 1650), 1650);
  const mid = railElevation(0.5, 408, 1200, 1650);
  assert.ok(mid > 900 && mid < 1400, `unexpected mid elevation ${mid}`);
});

test('craftSpeed ramps up and down smoothly without negative values or NaN', () => {
  assert.equal(craftSpeed(0, 840), 0);
  assert.equal(craftSpeed(1, 840), 0);
  const mid = craftSpeed(0.5, 840);
  assert.ok(mid >= 820 && mid <= 840);
  assert.equal(craftSpeed(-0.5, 300), 0);
  assert.equal(craftSpeed(1.5, 300), 0);
});

test('formatDuration renders human-readable flight and rail durations', () => {
  assert.equal(formatDuration(0), '0m');
  assert.equal(formatDuration(55), '55m');
  assert.equal(formatDuration(145), '2h 25m');
  assert.equal(formatDuration(340), '5h 40m');
});

test('buildTelemetryPaths handles empty, single, and multi-point samples without NaN', () => {
  const empty = buildTelemetryPaths([], 11000, 840, 600, 64);
  assert.equal(empty.altLine, '');
  assert.equal(empty.altArea, '');
  assert.equal(empty.speedLine, '');

  const single = buildTelemetryPaths([{ alt: 5000, speed: 420 }], 11000, 840, 600, 64);
  assert.ok(single.altLine.startsWith('M'));
  assert.ok(!single.altLine.includes('NaN'));

  const multi = buildTelemetryPaths(
    [
      { alt: 0, speed: 0 },
      { alt: 5500, speed: 500 },
      { alt: 11000, speed: 840 },
      { alt: 0, speed: 0 },
    ],
    11000,
    840,
    600,
    64,
  );
  assert.ok(multi.altLine.includes('L') && !multi.altLine.includes('NaN'));
  assert.ok(multi.altArea.endsWith('Z') && !multi.altArea.includes('NaN'));
  assert.ok(multi.speedLine.includes('L') && !multi.speedLine.includes('NaN'));
});

test('cameraZoomForPhase zooms tight on departure & arrival and pulls back at cruise', () => {
  const dep = cameraZoomForPhase(0.02, true, 5.2);
  const cruise = cameraZoomForPhase(0.5, true, 5.2);
  const arr = cameraZoomForPhase(0.98, true, 5.2);
  assert.ok(dep > cruise + 1.0, `expected departure zoom ${dep} > cruise ${cruise}`);
  assert.ok(arr > cruise + 1.0, `expected arrival zoom ${arr} > cruise ${cruise}`);
  assert.ok(Math.abs(cruise - 5.2) < 0.25);
});

test('statusForPhase supports both Kazakh (default) and Russian status labels', () => {
  assert.equal(statusForPhase(0.01, 'plane', false, 'kk').label, 'ҰШУ АЛАҢЫНДА');
  assert.equal(statusForPhase(0.45, 'plane', false, 'kk').label, 'ӘУЕДЕ');
  assert.equal(statusForPhase(0.45, 'train', false, 'kk').label, 'ЖЫЛДАМ ПОЙЫЗ');
  assert.equal(statusForPhase(0.45, 'train', true, 'kk').label, 'АЛЬПІГЕ КӨТЕРІЛУ');
  assert.equal(statusForPhase(0.97, 'plane', false, 'kk').label, 'ҚОНДЫ');

  assert.equal(statusForPhase(0.45, 'plane', false, 'ru').label, 'В ПОЛЁТЕ');
  assert.equal(statusForPhase(0.97, 'plane', false, 'ru').tone, 'arrived');
});

test('ARALA bilingual Classic Eurotour data prioritizes Winter-Spring, clarifies intra-Europe transfers, and has complete kk & ru pairs', () => {
  assert.equal(TOUR_WAVES.length, 8);
  assert.equal(TOUR_WAVES[0].season, 'winter-spring');
  assert.equal(TOUR_WAVES[0].price.kk, '1 190 000 ₸');
  const summer = TOUR_WAVES.filter((w) => w.season === 'summer-2027');
  const winterSpring = TOUR_WAVES.filter((w) => w.season === 'winter-spring');
  assert.equal(summer.length, 4);
  assert.equal(winterSpring.length, 4);
  assert.equal(summer[0].dates.kk, '2–12 маусым 2027');
  assert.equal(summer[1].dates.kk, '28 маусым – 6 шілде 2027');
  assert.equal(summer[2].dates.kk, '19–29 шілде 2027');
  assert.equal(summer[3].dates.kk, '18–26 тамыз 2027');
  assert.equal(summer[0].price.kk, 'WhatsApp-тан білу');
  assert.equal(summer[0].price.ru, 'По запросу');
  assert.equal(winterSpring[0].price.kk, '1 190 000 ₸');
  assert.equal(winterSpring[3].price.ru, '1 250 000 ₸');

  assert.equal(INCLUDED.length, 7);
  assert.ok(INCLUDED[0].kk.includes('Астана') && INCLUDED[0].kk.includes('Шымкент') && INCLUDED[0].kk.includes('Ақтау'));
  assert.ok(INCLUDED[1].kk.includes('Еуропа ішіндегі') && INCLUDED[1].kk.includes('пойыз') && INCLUDED[1].kk.includes('авиабилеттер'));
  assert.ok(INCLUDED[1].ru.includes('поезда') && INCLUDED[1].ru.includes('авиабилеты'));
  assert.ok(FOUNDERS.names.kk.startsWith('Қайрат') && FOUNDERS.names.ru.startsWith('Қайрат'), 'Kairat must be listed first');
  assert.equal(EXCLUDED.length, 6);
  assert.equal(ADVANTAGES.length, 6);
  assert.ok(ADVANTAGES.some((a) => a.title.kk.includes('5 ел')));
  assert.equal(MOMENTS.length, 8);
  assert.equal(CHAPTERS.length, 7);
  assert.ok(CHAPTERS.some((c) => c.id === 'barcelona' && c.countryKey === 'spain'));
  assert.equal(LEGS.length, 12);
  assert.ok(LEGS.some((l) => l.id === 'fco-bcn' && l.from === 'rome' && l.to === 'barcelona'));
  assert.ok(LEGS.some((l) => l.id === 'bcn-cdg' && l.from === 'barcelona' && l.to === 'paris'));

  const tourSrc = readFileSync(resolve(import.meta.dirname, '..', 'data', 'tour.ts'), 'utf8');
  for (const stalePhoto of [
    'photo-1513581166391-887a96ddeafd',
    'photo-1533777857889-4be7c70b33f7',
    'photo-1414235077428-338989a2e8c0',
    'photo-1517248135467-4c7edcad34c4',
    'photo-1528722828814-77b9b83aafb2',
    'photo-1467269204594-9661b134dd2b',
    'photo-1416453072034-c8dbfa2856b5',
  ]) {
    assert.ok(!tourSrc.includes(stalePhoto), `stale photo ${stalePhoto} still in tour.ts`);
  }
  assert.ok(!/Жаңадан қосылды|Новинка|\+ Барселона/.test(tourSrc), 'no новинка / + Барселона labels allowed in tour.ts');

  for (const item of [...INCLUDED, ...EXCLUDED]) {
    assert.ok(item.kk.trim().length > 0 && item.ru.trim().length > 0);
  }
  const url = whatsappLink(WHATSAPP_TOURS, 'Сәлеметсіз бе! 2–12 маусым 2027');
  assert.ok(url.startsWith('https://wa.me/77066089508?text='));
  assert.ok(url.includes(encodeURIComponent('2–12 маусым 2027')));
});

test('map uses preloaded local 50m vector canvas (zero external tiles), Kazakh-native fonts, and clean regressions', () => {
  const i18nSrc = readFileSync(resolve(import.meta.dirname, '..', 'core', 'i18n.ts'), 'utf8');
  assert.ok(i18nSrc.includes("return 'kk'"), 'Kazakh must be the default language');

  const indexHtml = readFileSync(resolve(import.meta.dirname, '..', '..', '..', 'src', 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('Golos+Text'), 'must load Kazakh-native Golos Text');
  assert.ok(indexHtml.includes('IBM+Plex+Mono'), 'must load Kazakh-native IBM Plex Mono');
  assert.ok(!indexHtml.includes('Lora'), 'must not load Lora (switched to Swiss-Alpine palette)');
  assert.ok(!indexHtml.includes('favicon.svg'), 'must not reference removed favicon.svg');
  assert.ok(!indexHtml.includes('Manrope'), 'must not use Manrope (missing Kazakh glyphs)');
  assert.ok(!indexHtml.includes('JetBrains+Mono'), 'must not use JetBrains Mono (missing Kazakh glyphs)');

  assert.ok(existsSync(resolve(import.meta.dirname, '..', '..', '..', 'public', 'media', 'arala-mark.png')));
  assert.ok(existsSync(resolve(import.meta.dirname, '..', '..', '..', 'public', 'media', 'arala-logo.jpg')));
  const logoSrc = readFileSync(resolve(import.meta.dirname, '..', 'shared', 'arala-logo.ts'), 'utf8');
  assert.ok(logoSrc.includes('/media/arala-mark.png') && logoSrc.includes('/media/arala-logo.jpg'));

  const vectorData = JSON.parse(
    readFileSync(resolve(import.meta.dirname, '..', '..', '..', 'public', 'data', 'eurasia-map.json'), 'utf8'),
  );
  assert.ok(vectorData.countries.length > 150, 'vector dataset must include Eurasia country polygons');
  assert.ok(vectorData.lakes.length > 50, 'vector dataset must include lakes');

  const appCfg = readFileSync(resolve(import.meta.dirname, '..', 'app.config.ts'), 'utf8');
  assert.ok(appCfg.includes("anchorScrolling: 'enabled'"), 'anchorScrolling must be enabled');

  const modalSrc = readFileSync(resolve(import.meta.dirname, '..', 'shared', 'booking-modal.ts'), 'utf8');
  assert.ok(modalSrc.includes('overflow-y: auto'), 'booking modal sheet must scroll vertically on short viewports');
  assert.ok(modalSrc.includes('window.open(url'), 'booking modal must open WhatsApp directly on submit');
  assert.ok(!modalSrc.includes('+ Барселона'), 'booking modal optgroup must not show + Барселона');

  const homeTs = readFileSync(resolve(import.meta.dirname, '..', 'pages', 'home.ts'), 'utf8');
  assert.ok(homeTs.includes('window.open(url'), 'inline booking form must open WhatsApp directly on submit');

  const homeHtml = readFileSync(resolve(import.meta.dirname, '..', 'pages', 'home.html'), 'utf8');
  assert.ok(!homeHtml.includes('app-hotel-showcase'), 'exaggerated hotel showcase must be removed');
  assert.ok(!homeHtml.includes('bento-details'), 'redundant bento-details block must be removed');
  assert.ok(!/Жаңадан қосылды|Новинка|\+ Барселона/.test(homeHtml), 'no новинка / + Барселона badges in home.html');
  assert.ok(homeHtml.includes('5 ел · 9 қала') && homeHtml.includes('ВАТИКАН'), 'home.html must reflect 5 countries incl. Vatican');
  assert.ok(
    homeHtml.includes('Астана') && homeHtml.includes('Шымкент') && homeHtml.includes('Ақтау'),
    'home.html must mention Astana, Shymkent, Aktau departures',
  );
  assert.ok(
    homeHtml.includes('пойыз және авиабилеттер'),
    'home.html must explicitly state intra-Europe trains and flights are included',
  );
  assert.ok(
    homeHtml.indexOf('winterSpringWaves') < homeHtml.indexOf('summerWaves'),
    'Winter-Spring section must appear before Summer 2027',
  );

  const stylesSrc = readFileSync(resolve(import.meta.dirname, '..', '..', '..', 'src', 'styles.scss'), 'utf8');
  assert.ok(!stylesSrc.includes('.reveal'), 'scroll sections must render immediately without .reveal opacity hiding');
  assert.equal(existsSync(resolve(import.meta.dirname, '..', 'core', 'reveal.ts')), false, 'reveal.ts must be deleted');

  const mapSrc = readFileSync(resolve(import.meta.dirname, 'journey-map.ts'), 'utf8');
  assert.ok(mapSrc.includes('/data/eurasia-map.json'), 'map must preload local vector JSON');
  assert.ok(!mapSrc.includes('leaflet'), 'map must not depend on flaky raster Leaflet tiles');
  assert.ok(mapSrc.indexOf('this.destroyRef.onDestroy') < mapSrc.indexOf('if (reduced)'), 'onDestroy before reduced return');
});

test('dedicated /visa page route, navigation, 90% copy, and curated approved visa images exist without count clutter', () => {
  const routesSrc = readFileSync(resolve(import.meta.dirname, '..', 'app.routes.ts'), 'utf8');
  assert.ok(routesSrc.includes("path: 'visa'"), 'app.routes.ts must register /visa route');

  const navSrc = readFileSync(resolve(import.meta.dirname, '..', 'layout', 'nav.ts'), 'utf8');
  assert.ok(navSrc.includes('routerLink="/visa"'), 'nav.ts must link to /visa');

  assert.ok(APPROVED_VISAS.length >= 10, `expected at least 10 curated visa items, got ${APPROVED_VISAS.length}`);
  assert.equal(APPROVED_VISAS.length, 12, 'expected 12 curated landscape visa items');
  for (const visa of APPROVED_VISAS) {
    assert.ok(visa.country.kk && visa.country.ru);
    assert.ok(visa.type.kk && visa.type.ru);
    const rel = visa.image.replace(/^\//, '');
    assert.ok(existsSync(resolve(import.meta.dirname, '..', '..', '..', 'public', rel)), `missing visa image ${rel}`);
  }

  assert.equal(VISA_HERO_COPY.title.kk, 'Виза бойынша уайымдамаңыз!');
  assert.equal(VISA_HERO_COPY.rate, '90%');

  const homeHtml = readFileSync(resolve(import.meta.dirname, '..', 'pages', 'home.html'), 'utf8');
  const visaHtml = readFileSync(resolve(import.meta.dirname, '..', 'pages', 'visa.html'), 'utf8');
  assert.ok(homeHtml.includes('routerLink="/visa"'), 'home.html must link to /visa');
  assert.ok(visaHtml.includes('id="proof"') && visaHtml.includes('visa-strip'), 'visa.html must include proof horizontal strip');
  assert.ok(homeHtml.includes('visaHero') && visaHtml.includes('heroCopy.lead'), 'pages must render Visa 90% copy');

  for (const [label, src] of [
    ['home.html', homeHtml],
    ['visa.html', visaHtml],
    ['nav.ts', navSrc],
  ]) {
    assert.ok(
      !/18 фото|18 нақты виза|18 реальных виз/i.test(src),
      `${label} must not contain embarrassing "18 фото" file-count strings`,
    );
  }
});
