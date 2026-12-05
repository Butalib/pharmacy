import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { HistoryIconName, historyIconPaths } from '../models/history/icons';

@Pipe({
  name: 'historyIcon',
  standalone: false,
})
export class HistoryIconPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(name: HistoryIconName, className = 'h-4 w-4'): SafeHtml {
    const path = historyIconPaths[name];
    const svg = `<svg viewBox="0 0 24 24" fill="none" class="${className}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
