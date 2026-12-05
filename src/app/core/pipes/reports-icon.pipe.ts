import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ReportsIconName, reportsIconPaths } from '../models/reports/icons';

@Pipe({
  name: 'reportsIcon',
  standalone: false,
})
export class ReportsIconPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(name: ReportsIconName, className = 'h-4 w-4'): SafeHtml {
    const path = reportsIconPaths[name];
    const svg = `<svg viewBox="0 0 24 24" fill="none" class="${className}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
