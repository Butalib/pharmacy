import { Component, HostListener, inject } from '@angular/core';
import { posCopy } from '../../../core/models/pos/copy';
import { CatalogFilter } from '../../../core/models/pos/product';
import { PosService } from '../../../core/service/pos.service';

@Component({
  selector: 'app-pos',
  standalone: false,
  templateUrl: './pos.html',
  styleUrl: './pos.scss',
})
export class Pos {
  protected readonly pos = inject(PosService);
  protected readonly copy = posCopy;

  protected catalogPane(): string {
    return this.pane(this.pos.mobileTab() === 'catalog');
  }

  protected cartPane(): string {
    return this.pane(this.pos.mobileTab() === 'cart');
  }

  protected catalogOn(): boolean {
    return this.pos.mobileTab() === 'catalog';
  }

  protected cartOn(): boolean {
    return this.pos.mobileTab() === 'cart';
  }

  protected tabClass(on: boolean): string {
    const base = 'flex-1 cursor-pointer rounded-md py-2 text-xs font-semibold transition-colors';
    if (on) return `${base} bg-teal-700 text-white`;
    return `${base} text-slate-600 hover:text-slate-900`;
  }

  applyFilter(filter: CatalogFilter): void {
    this.pos.setFilter(filter);
    this.focusSearch();
  }

  resetCatalog(): void {
    this.pos.resetCatalog();
    this.focusSearch();
  }

  clearSearch(): void {
    this.pos.clearSearch();
    this.focusSearch();
  }

  confirmClear(): void {
    this.pos.confirmClear();
    this.focusSearch();
  }

  closeDialog(): void {
    const batchWasOpen = this.pos.batchDialog() !== null;
    this.pos.closeActive();
    if (batchWasOpen) this.focusSearch();
  }

  openCheckout(): void {
    this.pos.openCheckout();
    window.setTimeout(() => this.focusCash(), 30);
  }

  printReceipt(): void {
    window.print();
  }

  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (this.isFind(event)) {
      event.preventDefault();
      this.focusSearch();
      return;
    }
    if (event.key === 'Escape' && this.pos.modalOpen()) {
      event.preventDefault();
      this.pos.closeActive();
      return;
    }
    if (this.isPay(event) && !this.pos.modalOpen()) {
      event.preventDefault();
      this.openCheckout();
      return;
    }
    if (this.pos.modalOpen() || this.typingElsewhere(event)) return;
    this.moveOrSelect(event);
  }

  private pane(visible: boolean): string {
    const base = 'min-h-0 min-w-0 flex-col';
    if (visible) return `${base} flex`;
    return `${base} hidden lg:flex`;
  }

  private moveOrSelect(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.pos.moveHighlight(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.pos.moveHighlight(-1);
      return;
    }
    if (event.key !== 'Enter' || this.searchFocused() || this.buttonFocused()) return;
    event.preventDefault();
    this.pos.selectHighlighted();
  }

  private isFind(event: KeyboardEvent): boolean {
    return (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
  }

  private isPay(event: KeyboardEvent): boolean {
    return (event.ctrlKey || event.metaKey) && event.key === 'Enter';
  }

  private typingElsewhere(event: KeyboardEvent): boolean {
    const target = event.target;
    if (!(target instanceof HTMLElement) || target.id === 'pos-product-search-input') return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  private searchFocused(): boolean {
    return document.activeElement instanceof HTMLElement && document.activeElement.id === 'pos-product-search-input';
  }

  private buttonFocused(): boolean {
    return document.activeElement?.tagName === 'BUTTON';
  }

  private focusSearch(): void {
    const input = document.getElementById('pos-product-search-input');
    if (input instanceof HTMLInputElement) input.focus();
  }

  private focusCash(): void {
    const input = document.getElementById('cash-received-input');
    if (!(input instanceof HTMLInputElement)) return;
    input.focus();
    input.select();
  }
}
