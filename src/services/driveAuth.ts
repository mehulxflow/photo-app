import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

// In-memory token storage ONLY (never persisted to localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
const accountTokens = new Map<string, string>();

export interface AuthenticatedAccountResult {
  user: User;
  email: string;
  displayName: string;
  photoURL?: string;
  accessToken: string;
}

function createGoogleProvider(loginHint?: string, forceConsent = false): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  const params: Record<string, string> = {
    prompt: forceConsent ? 'consent select_account' : 'select_account',
  };
  if (loginHint) {
    params.login_hint = loginHint;
  }
  provider.setCustomParameters(params);
  return provider;
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        accountTokens.clear();
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      accountTokens.clear();
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (
  loginHint?: string,
  forceConsent = false
): Promise<AuthenticatedAccountResult | null> => {
  try {
    isSigningIn = true;
    const provider = createGoogleProvider(loginHint, forceConsent);
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get Google Drive access token.');
    }

    const accessToken = credential.accessToken;
    cachedAccessToken = accessToken;

    let email = result.user.email || '';
    let displayName = result.user.displayName || '';
    let photoURL = result.user.photoURL || undefined;

    // Confirm canonical Drive email if Firebase user email is missing
    if (!email) {
      const aboutRes = await fetch(
        'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName,photoLink)',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (aboutRes.ok) {
        const aboutData = await aboutRes.json();
        email = aboutData?.user?.emailAddress || '';
        displayName = displayName || aboutData?.user?.displayName || email;
        photoURL = photoURL || aboutData?.user?.photoLink;
      }
    }

    if (!email) {
      throw new Error('Unable to identify the signed-in Gmail address.');
    }

    accountTokens.set(email.toLowerCase(), accessToken);

    return {
      user: result.user,
      email,
      displayName: displayName || email.split('@')[0],
      photoURL,
      accessToken,
    };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getAccountAccessToken = (email: string): string | null => {
  return accountTokens.get(email.toLowerCase()) ?? null;
};

export const removeAccountAccessToken = (email: string): void => {
  accountTokens.delete(email.toLowerCase());
};

export const logoutAll = async (): Promise<void> => {
  cachedAccessToken = null;
  accountTokens.clear();
  await auth.signOut();
};
