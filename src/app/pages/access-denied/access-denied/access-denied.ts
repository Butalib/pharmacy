import { Component } from '@angular/core';
import { accessDeniedCopy } from '../../../core/models/access/copy';

@Component({
  selector: 'app-access-denied',
  standalone: false,
  templateUrl: './access-denied.html',
  styleUrl: './access-denied.scss',
})
export class AccessDenied {
  protected readonly copy = accessDeniedCopy;
}
