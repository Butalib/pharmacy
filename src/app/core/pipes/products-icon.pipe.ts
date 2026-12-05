import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ProductsIconName, productsIconPaths } from '../models/products/icons';

@Pipe({
  name: 'productsIcon',
  standalone: false,
})
export class ProductsIconPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(name: ProductsIconName, className = 'h-4 w-4'): SafeHtml {
    const path = productsIconPaths[name];
    const svg = `<svg viewBox="0 0 24 24" fill="none" class="${className}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
