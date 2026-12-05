export type LoginLanguage = 'en' | 'ar';

export interface LoginCopy {
  language: LoginLanguage;
  pharmacyName: string;
  welcomeHeading: string;
  welcomeSub: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  showPassword: string;
  hidePassword: string;
  rememberMe: string;
  signIn: string;
  signingIn: string;
  versionLabel: string;
  ownerNotice: string;
  demoToggle: string;
  fillDemo: string;
  emptyIdentifier: string;
  emptyPassword: string;
  invalidCredentials: string;
  inactiveAccount: string;
  sessionExpired: string;
  accountDeactivated: string;
  network: string;
  retry: string;
  unexpected: string;
  signedInPrefix: string;
  ownerRole: string;
  employeeRole: string;
  activeStatus: string;
  inactiveStatus: string;
}

export const PHARMACY_VERSION = 'v1.0.0';

const ENGLISH_COPY: LoginCopy = {
  language: 'en',
  pharmacyName: 'Al-Shifa Care Pharmacy',
  welcomeHeading: 'Welcome Back',
  welcomeSub: 'Sign in to access your pharmacy management system.',
  identifierLabel: 'Username or Email',
  identifierPlaceholder: 'Enter your username or email',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Enter your password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  rememberMe: 'Remember me',
  signIn: 'Sign In',
  signingIn: 'Signing in...',
  versionLabel: 'Version',
  ownerNotice: 'Employee accounts are created and managed exclusively by the pharmacy owner.',
  demoToggle: 'Preview Sign-In Accounts',
  fillDemo: 'Fill',
  emptyIdentifier: 'Username or email is required.',
  emptyPassword: 'Password is required.',
  invalidCredentials: 'Invalid username/email or password.',
  inactiveAccount: 'This account has been deactivated. Contact the pharmacy owner for assistance.',
  sessionExpired: 'Your session has expired. Please sign in again.',
  accountDeactivated: 'Your session ended because this account was deactivated.',
  network: 'Unable to verify credentials due to a network connection issue.',
  retry: 'Retry',
  unexpected: 'Sign-in could not be completed.',
  signedInPrefix: 'Signed in as',
  ownerRole: 'Owner',
  employeeRole: 'Employee',
  activeStatus: 'Active',
  inactiveStatus: 'Inactive',
};

const ARABIC_COPY: LoginCopy = {
  language: 'ar',
  pharmacyName: 'صيدلية الشفاء كير',
  welcomeHeading: 'مرحباً بعودتك',
  welcomeSub: 'قم بتسجيل الدخول للوصول إلى نظام إدارة الصيدلية.',
  identifierLabel: 'اسم المستخدم أو البريد الإلكتروني',
  identifierPlaceholder: 'أدخل اسم المستخدم أو البريد الإلكتروني',
  passwordLabel: 'كلمة المرور',
  passwordPlaceholder: 'أدخل كلمة المرور',
  showPassword: 'إظهار كلمة المرور',
  hidePassword: 'إخفاء كلمة المرور',
  rememberMe: 'تذكرني',
  signIn: 'تسجيل الدخول',
  signingIn: 'جاري تسجيل الدخول...',
  versionLabel: 'الإصدار',
  ownerNotice: 'تُنشأ حسابات الموظفين وتُدار حصرياً من قبل مالك الصيدلية.',
  demoToggle: 'حسابات المعاينة السريعة',
  fillDemo: 'تعبئة',
  emptyIdentifier: 'اسم المستخدم أو البريد الإلكتروني مطلوب.',
  emptyPassword: 'كلمة المرور مطلوبة.',
  invalidCredentials: 'اسم المستخدم/البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  inactiveAccount: 'تم تعطيل هذا الحساب. يرجى التواصل مع مالك الصيدلية.',
  sessionExpired: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
  accountDeactivated: 'انتهت الجلسة لأنه تم تعطيل هذا الحساب.',
  network: 'تعذر التحقق من بيانات الدخول بسبب مشكلة في الاتصال.',
  retry: 'إعادة المحاولة',
  unexpected: 'تعذر إكمال تسجيل الدخول.',
  signedInPrefix: 'تم تسجيل الدخول باسم',
  ownerRole: 'المالك',
  employeeRole: 'موظف',
  activeStatus: 'نشط',
  inactiveStatus: 'غير نشط',
};

const COPIES: Record<LoginLanguage, LoginCopy> = {
  en: ENGLISH_COPY,
  ar: ARABIC_COPY,
};

export function loginCopy(language: LoginLanguage): LoginCopy {
  return COPIES[language];
}
