import { HttpHeaders, HttpParams } from '@angular/common/http';

export type QueryParams =
  | HttpParams
  | Record<
      string,
      string | number | boolean | ReadonlyArray<string | number | boolean>
    >;

export interface RequestOptions {
  params?: QueryParams;
  headers?: HttpHeaders | Record<string, string | string[]>;
}
