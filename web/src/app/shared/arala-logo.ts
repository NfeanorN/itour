import { Component, input } from '@angular/core';

@Component({
  selector: 'app-arala-logo',
  template: `
    @if (variant() === 'full') {
      <img src="/media/arala-logo.jpg" alt="ARALA Tours" class="full-mark" />
    } @else {
      <span class="arala-logo" [class]="'arala-logo arala-logo--' + variant()">
        <img src="/media/arala-mark.png" alt="" aria-hidden="true" class="mark-img" />
        <span class="word">
          <strong>arala</strong>
          @if (showSub()) {
            <small>TOURS</small>
          }
        </span>
      </span>
    }
  `,
  styles: `
    .full-mark {
      display: block;
      width: 72px;
      height: 72px;
      border-radius: 16px;
      object-fit: cover;
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28);
    }

    .arala-logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      user-select: none;
    }

    .mark-img {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      object-fit: cover;
      flex: none;
      box-shadow: 0 4px 12px rgba(203, 14, 28, 0.24);
    }

    .word {
      display: flex;
      flex-direction: column;
      line-height: 1;
    }

    .word strong {
      font-family: var(--font-sans);
      font-size: 21px;
      font-weight: 800;
      letter-spacing: -0.04em;
      text-transform: lowercase;
    }

    .word small {
      margin-top: 2px;
      font-family: var(--font-mono);
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      opacity: 0.65;
    }

    .arala-logo--badge .word strong {
      color: var(--text);
    }

    .arala-logo--badge .word small {
      color: var(--text-subtle);
    }

    .arala-logo--light .word strong {
      color: #ffffff;
    }

    .arala-logo--light .word small {
      color: #c8cdd8;
    }
  `,
})
export class AralaLogo {
  readonly variant = input<'badge' | 'light' | 'full'>('badge');
  readonly showSub = input(true);
}
