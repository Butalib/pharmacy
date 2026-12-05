import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { AccessDenied } from './access-denied/access-denied';

const routes: Routes = [{ path: '', component: AccessDenied, data: { title: 'صلاحية مطلوبة' } }];

@NgModule({
  declarations: [AccessDenied],
  imports: [CommonModule, RouterModule.forChild(routes)],
})
export class AccessDeniedModule {}
