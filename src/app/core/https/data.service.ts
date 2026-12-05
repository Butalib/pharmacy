import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { take } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { RequestOptions } from '../models/https/request';

@Service()
export class DataService {
  private readonly http = inject(HttpClient);
  private readonly baseURL = environment.baseURL;
  private readonly refresh$ = new BehaviorSubject<string | null>(null);

  getData<T>(endpoint: string, options?: RequestOptions): Observable<T> {
    return this.request<T>('GET', endpoint, undefined, options);
  }

  postData<T>(
    endpoint: string,
    body: unknown,
    options?: RequestOptions
  ): Observable<T> {
    return this.request<T>('POST', endpoint, body, options);
  }

  updateData<T>(
    endpoint: string,
    body: unknown,
    options?: RequestOptions
  ): Observable<T> {
    return this.request<T>('PUT', endpoint, body, options);
  }

  patchData<T>(
    endpoint: string,
    body: unknown,
    options?: RequestOptions
  ): Observable<T> {
    return this.request<T>('PATCH', endpoint, body, options);
  }

  deleteData<T>(endpoint: string, options?: RequestOptions): Observable<T> {
    return this.request<T>('DELETE', endpoint, undefined, options);
  }

  upload<T>(
    file: File,
    endpoint = '/upload/image',
    fieldName = 'image',
    options?: RequestOptions
  ): Observable<T> {
    const formData = new FormData();
    formData.append(fieldName, file);
    return this.postData<T>(endpoint, formData, options);
  }

  watchRefresh(): Observable<string | null> {
    return this.refresh$.asObservable();
  }

  refreshPage(page: string): void {
    this.refresh$.next(page);
  }

  private request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    endpoint: string,
    body?: unknown,
    options?: RequestOptions
  ): Observable<T> {
    return this.http
      .request<T>(method, this.resolveUrl(endpoint), {
        body,
        params: options?.params,
        headers: options?.headers,
      })
      .pipe(take(1));
  }

  private resolveUrl(endpoint: string): string {
    if (/^https?:\/\//i.test(endpoint)) {
      return endpoint;
    }

    const base = this.baseURL.replace(/\/$/, '');
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${base}${path}`;
  }
}
