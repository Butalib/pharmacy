import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PosIconName, posIconPaths } from '../models/pos/icons';

@Pipe({
  name: 'posIcon',
  standalone: false,
})
export class PosIconPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(name: PosIconName, className = 'h-4 w-4'): SafeHtml {
    const path = posIconPaths[name];
    const svg = `<svg viewBox="0 0 24 24" fill="none" class="${className}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
