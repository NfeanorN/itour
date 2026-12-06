import { Component, computed, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService } from '../core/i18n';
import { WHATSAPP_VISA, whatsappLink } from '../data/tour';
import {
  APPROVED_VISAS,
  VISA_BASE_DOCS,
  VISA_FAQ,
  VISA_HERO_COPY,
  VISA_PROFILE_DOCS,
  VISA_SEPARATE_FEES,
  VISA_STEPS,
  VISA_SUPPORT_INCLUDED,
  type ApprovedVisa,
  type VisaCountryKey,
  type VisaProfileKey,
} from '../data/visa';

@Component({
  selector: 'app-visa',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './visa.html',
  styleUrl: './visa.scss',
})
export class VisaPage {
  private readonly fb = inject(FormBuilder);
  readonly i18n = inject(I18nService);
  private readonly lightbox = viewChild<ElementRef<HTMLDialogElement>>('visaDialog');

  readonly heroCopy = VISA_HERO_COPY;
  readonly visas = APPROVED_VISAS;
  readonly heroFan = [APPROVED_VISAS[0], APPROVED_VISAS[1], APPROVED_VISAS[4]];
  readonly steps = VISA_STEPS;
  readonly baseDocs = VISA_BASE_DOCS;
  readonly profileDocs = VISA_PROFILE_DOCS;
  readonly supportIncluded = VISA_SUPPORT_INCLUDED;
  readonly separateFees = VISA_SEPARATE_FEES;
  readonly faq = VISA_FAQ;

  readonly countryFilter = signal<VisaCountryKey>('all');
  readonly profileTab = signal<VisaProfileKey>('employee');
  readonly activeFaq = signal<string | null>(VISA_FAQ[0].id);
  readonly activeVisaIndex = signal(-1);

  readonly visibleVisas = computed(() => {
    const filter = this.countryFilter();
    return filter === 'all' ? this.visas : this.visas.filter((v) => v.countryKey === filter);
  });

  readonly activeVisa = computed<ApprovedVisa | null>(() => {
    const idx = this.activeVisaIndex();
    const list = this.visibleVisas();
    return idx >= 0 && idx < list.length ? list[idx] : null;
  });

  readonly currentProfile = computed(
    () => this.profileDocs.find((p) => p.key === this.profileTab()) ?? this.profileDocs[0],
  );

  readonly sent = signal(false);
  readonly err = signal('');
  readonly formTick = signal(0);

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    city: ['Алматы'],
    format: ['eurotour'],
    message: [''],
  });

  readonly waVisaDirectUrl = computed(() =>
    whatsappLink(
      WHATSAPP_VISA,
      this.i18n.t(
        'Сәлеметсіз бе! ARALA арқылы виза рәсімдеу бойынша кеңес алғым келеді.',
        'Здравствуйте! Хочу получить консультацию по визе через ARALA.',
      ),
    ),
  );

  readonly formWaUrl = computed(() => {
    this.formTick();
    const l = this.i18n.lang();
    const v = this.form.getRawValue();
    const formatLabel =
      v.format === 'eurotour'
        ? l === 'kk'
          ? 'ARALA Еуротурымен бірге'
          : 'Вместе с Евротуром ARALA'
        : l === 'kk'
          ? 'Тек виза рәсімдеу (турсыз)'
          : 'Только оформление визы (без тура)';

    const lines = [
      l === 'kk'
        ? 'Сәлеметсіз бе! Виза рәсімдеу бойынша кеңес сұраймын.'
        : 'Здравствуйте! Нужна консультация по оформлению визы.',
      v.name.trim() ? `${l === 'kk' ? 'Есімім' : 'Имя'}: ${v.name.trim()}` : '',
      `${l === 'kk' ? 'Қалам' : 'Город'}: ${v.city}`,
      `${l === 'kk' ? 'Формат' : 'Формат'}: ${formatLabel}`,
      v.message.trim() ? `${l === 'kk' ? 'Сұрағым' : 'Вопрос'}: ${v.message.trim()}` : '',
    ].filter(Boolean);

    return whatsappLink(WHATSAPP_VISA, lines.join('\n'));
  });

  constructor() {
    this.form.valueChanges.subscribe(() => this.formTick.update((n) => n + 1));
  }

  setFilter(key: VisaCountryKey): void {
    this.countryFilter.set(key);
    this.activeVisaIndex.set(-1);
  }

  toggleFaq(id: string): void {
    this.activeFaq.update((cur) => (cur === id ? null : id));
  }

  openVisaAt(index: number): void {
    this.activeVisaIndex.set(index);
    const el = this.lightbox()?.nativeElement;
    if (el && !el.open) {
      el.showModal();
    }
  }

  closeLightbox(): void {
    this.activeVisaIndex.set(-1);
    const el = this.lightbox()?.nativeElement;
    if (el?.open) {
      el.close();
    }
  }

  stepVisa(delta: number): void {
    const len = this.visibleVisas().length;
    if (!len) {
      return;
    }
    this.activeVisaIndex.update((i) => (i + delta + len) % len);
  }

  onBackdrop(e: MouseEvent): void {
    if (e.target === this.lightbox()?.nativeElement) {
      this.closeLightbox();
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (this.activeVisaIndex() < 0) {
      return;
    }
    if (e.key === 'ArrowRight') {
      this.stepVisa(1);
    } else if (e.key === 'ArrowLeft') {
      this.stepVisa(-1);
    }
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
}
