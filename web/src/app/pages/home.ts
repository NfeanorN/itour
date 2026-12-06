import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService } from '../core/i18n';
import {
  ADVANTAGES,
  CHAPTERS,
  EXCLUDED,
  FOUNDERS,
  HERO_IMAGE,
  INCLUDED,
  INSTAGRAM,
  MOMENTS,
  OTHER_OFFERINGS,
  ROUTE_SUMMARY,
  TOUR_WAVES,
  WHATSAPP_TOURS,
  WHATSAPP_VISA,
  whatsappLink,
  type CountryFilter,
  type TourWave,
} from '../data/tour';
import { CityChapter } from '../journey/city-chapter';
import { JourneyMap } from '../journey/journey-map';
import { APPROVED_VISAS, VISA_HERO_COPY } from '../data/visa';
import { BookingModal } from '../shared/booking-modal';
import { MomentsGallery } from '../shared/moments-gallery';

@Component({
  selector: 'app-home',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    JourneyMap,
    CityChapter,
    BookingModal,
    MomentsGallery,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly fb = inject(FormBuilder);
  readonly i18n = inject(I18nService);
  private readonly bookingModal = viewChild<BookingModal>(BookingModal);

  readonly heroImage = HERO_IMAGE;
  readonly routeSummary = ROUTE_SUMMARY;
  readonly waves = TOUR_WAVES;
  readonly summerWaves = TOUR_WAVES.filter((w) => w.season === 'summer-2027');
  readonly winterSpringWaves = TOUR_WAVES.filter((w) => w.season === 'winter-spring');
  readonly chapters = CHAPTERS;
  readonly moments = MOMENTS;
  readonly included = INCLUDED;
  readonly excluded = EXCLUDED;
  readonly advantages = ADVANTAGES;
  readonly founders = FOUNDERS;
  readonly offerings = OTHER_OFFERINGS;
  readonly ig = INSTAGRAM;
  readonly visaHero = VISA_HERO_COPY;
  readonly visaPreview = [
    APPROVED_VISAS[0],
    APPROVED_VISAS[1],
    APPROVED_VISAS[4],
    APPROVED_VISAS[5],
  ];

  readonly countryFilter = signal<CountryFilter>('all');
  readonly visibleChapters = computed(() => {
    const f = this.countryFilter();
    return f === 'all' ? this.chapters : this.chapters.filter((c) => c.countryKey === f);
  });

  readonly sent = signal(false);
  readonly err = signal('');
  readonly formTick = signal(0);

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    waveId: [TOUR_WAVES[0].id],
    guests: ['1'],
    message: [''],
  });

  readonly waDirectUrl = computed(() =>
    whatsappLink(
      WHATSAPP_TOURS,
      this.i18n.t(
        'Сәлеметсіз бе! ARALA Классикалық Еуротуры (Италия, Ватикан, Испания, Франция, Швейцария) қызықтырады.',
        'Здравствуйте! Интересует Классический Евротур ARALA (Италия, Ватикан, Испания, Франция, Швейцария).',
      ),
    ),
  );

  readonly waVisaUrl = computed(() =>
    whatsappLink(
      WHATSAPP_VISA,
      this.i18n.t(
        'Сәлеметсіз бе! ARALA арқылы шенген визасы бойынша кеңес алғым келеді.',
        'Здравствуйте! Хочу проконсультироваться по шенгенской визе через ARALA.',
      ),
    ),
  );

  readonly formWaUrl = computed(() => {
    this.formTick();
    const l = this.i18n.lang();
    const v = this.form.getRawValue();
    const waveText = this.resolveWaveText(v.waveId, l);
    const lines = [
      l === 'kk'
        ? 'Сәлеметсіз бе! ARALA Классикалық Еуротурына өтінім қалдырамын.'
        : 'Здравствуйте! Оставляю заявку на Классический Евротур ARALA.',
      v.name.trim() ? `${l === 'kk' ? 'Есімім' : 'Имя'}: ${v.name.trim()}` : '',
      waveText ? `${l === 'kk' ? 'Күндері' : 'Даты'}: ${waveText}` : '',
      `${l === 'kk' ? 'Адам саны' : 'Количество человек'}: ${v.guests}`,
      v.message.trim() ? `${l === 'kk' ? 'Пікір' : 'Комментарий'}: ${v.message.trim()}` : '',
    ].filter(Boolean);
    return whatsappLink(WHATSAPP_TOURS, lines.join('\n'));
  });

  constructor() {
    this.form.valueChanges.subscribe(() => this.formTick.update((n) => n + 1));
  }

  openBooking(wave?: TourWave): void {
    this.bookingModal()?.open(wave?.id);
  }

  offeringWa(phone: string, text: string): string {
    return whatsappLink(phone, text);
  }

  submit(): void {
    this.err.set('');
    const l = this.i18n.lang();
    const v = this.form.getRawValue();
    if (!v.name.trim()) {
      this.err.set(l === 'kk' ? 'Есіміңізді жазыңыз' : 'Напишите ваше имя');
      return;
    }

    this.formTick.update((n) => n + 1);
    const url = this.formWaUrl();
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (!popup) {
      window.location.href = url;
    }
    this.sent.set(true);
  }

  private resolveWaveText(id: string, lang: 'kk' | 'ru'): string {
    const found = this.waves.find((w) => w.id === id);
    if (!found) {
      return lang === 'kk' ? 'Күн таңдауға көмектесіңізші' : 'Помогите выбрать даты';
    }
    const meta = found.season === 'summer-2027' ? found.tag[lang] : found.price[lang];
    return `${found.dates[lang]} (${meta})`;
  }
}
