import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SuppliersIconName, suppliersIconPaths } from '../models/suppliers/icons';

@Pipe({
  name: 'suppliersIcon',
  standalone: false,
})
export class SuppliersIconPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(name: SuppliersIconName, className = 'h-4 w-4'): SafeHtml {
    const path = suppliersIconPaths[name];
    const svg = `<svg viewBox="0 0 24 24" fill="none" class="${className}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
