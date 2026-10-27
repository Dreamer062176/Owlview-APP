export type CustomRequestOptions = UniApp.RequestOptions & {
  query?: Record<string, any>;
  hideErrorToast?: boolean;
  header?: Record<string, any>;
} & IUniUploadFileOptions;

export type CustomRequestOptions_ = Omit<CustomRequestOptions, 'url'>;

export interface RuoYiResult<T = any> {
  code: number;
  msg?: string;
  message?: string;
  data: T;
  [key: string]: any;
}

export interface PageResult<T = any> {
  rows: T[];
  total: number;
}

export interface IResponse<T = any> extends RuoYiResult<T> {}
