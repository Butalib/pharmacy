import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PurchasesIconName, purchasesIconPaths } from '../models/purchases/icons';

@Pipe({
  name: 'purchasesIcon',
  standalone: false,
})
export class PurchasesIconPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(name: PurchasesIconName, className = 'h-4 w-4'): SafeHtml {
    const path = purchasesIconPaths[name];
    const svg = `<svg viewBox="0 0 24 24" fill="none" class="${className}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
