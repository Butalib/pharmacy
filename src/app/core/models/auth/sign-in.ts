export interface PreviewAccount {
  id: string;
  username: string;
  nameEn: string;
  secret: string;
  owner: boolean;
  active: boolean;
}

export interface SignInRequest {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface SignedInPerson {
  nameEn: string;
  nameAr: string;
  username: string;
  owner: boolean;
}

export type SessionBanner = 'expired' | 'deactivated';
