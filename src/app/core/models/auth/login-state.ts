import { SessionBanner } from './sign-in';

export type FailureKind = '' | 'invalid' | 'inactive' | 'offline' | 'unexpected';

export type SessionKind = '' | SessionBanner;
