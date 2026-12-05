export interface PharmacyAccount {
  id: string;
  username: string;
  email: string;
  nameEn: string;
  nameAr: string;
  secret: string;
  salt: string;
  owner: boolean;
  active: boolean;
}

export interface StoredSession {
  userId: string;
  nameEn: string;
  nameAr: string;
  rememberMe: boolean;
  expiresAt: number;
}
