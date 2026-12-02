import { Component, inject, input } from '@angular/core';
import { I18nService } from '../core/i18n';
import { Chapter } from '../data/tour';

@Component({
  selector: 'app-city-chapter',
  templateUrl: './city-chapter.html',
  styleUrl: './city-chapter.scss',
})
export class CityChapter {
  readonly i18n = inject(I18nService);
  readonly chapter = input.required<Chapter>();
}
