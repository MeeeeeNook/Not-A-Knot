import React, { useState, useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { SellerUser } from '../types';
import { signInWithGoogle, getGoogleLoginError } from '../utils/auth';
import { getClientGeoLocation, getClientDeviceInfo, GeoLocationInfo } from '../utils/ipGeo';
import { logAdminLogin } from '../utils/logger';
import { updateSellerPresence } from '../firebase';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: SellerUser) => void;
  sellers: SellerUser[];
  brandName?: string;
  logoUrl?: string;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  sellers,
  brandName = 'NOT A KNOT',
  logoUrl
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [clientGeo, setClientGeo] = useState<GeoLocationInfo | null>(null);

  useEffect(() => {
    if (isOpen) {
      getClientGeoLocation().then(setClientGeo).catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    if (isLoading) return;
    setErrorMessage('');
    setIsLoading(true);

    try {
      const res = await signInWithGoogle();
      if (!res.success || !res.user) {
        setErrorMessage(res.error || 'Tài khoản không tồn tại trên hệ thống. Vui lòng liên hệ Quản trị viên để được cấp quyền truy cập.');
        setIsLoading(false);
        return;
      }

      const authenticatedUser: SellerUser = res.user;
      const devInfo = getClientDeviceInfo();
      const nowIso = new Date().toISOString();
      const geo = clientGeo;

      // Log in background
      logAdminLogin({
        username: authenticatedUser.username,
        name: authenticatedUser.name,
        isRoot: Boolean(authenticatedUser.isRootAdmin),
        status: 'success',
        customGeo: geo || undefined
      }).catch(() => {});

      updateSellerPresence(authenticatedUser.id, {
        lastLoginAt: nowIso,
        lastSeenAt: nowIso,
        lastLoginIp: geo?.ip || '127.0.0.1',
        lastLoginCity: geo?.city || geo?.region || 'Hà Nội',
        lastLoginCountry: geo?.country || 'Vietnam',
        lastDevice: `${devInfo.browser} trên ${devInfo.os}`
      }).catch(() => {});

      setIsLoading(false);
      onLoginSuccess(authenticatedUser);
    } catch (err: any) {
      setErrorMessage(getGoogleLoginError(err));
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 backdrop-blur-sm p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="admin-login-title"
        className="relative w-full max-w-sm max-h-[90dvh] overflow-auto rounded-3xl border border-slate-200 bg-[#FAF9F6] p-6 sm:p-8 shadow-xl text-slate-900"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
          if (event.key === 'Tab') {
            const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
            const first = buttons[0];
            const last = buttons[buttons.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }
        }}>
        <button type="button" autoFocus aria-label="Đóng" onClick={onClose}
          className="absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-full text-slate-500 hover:bg-slate-200">
          <X size={18} />
        </button>
        <div className="flex items-center gap-2 pr-8">
          <img src={logoUrl || '/assets/logo.jpg'} alt="" className="h-8 w-8 rounded-lg object-contain" />
          <span className="text-sm font-bold tracking-wide">{brandName}</span>
        </div>
        <h2 id="admin-login-title" className="mt-7 text-2xl font-bold tracking-tight">Đăng nhập quản trị</h2>
        <p className="mt-2 mb-6 text-sm leading-relaxed text-slate-600">Dùng tài khoản Google đã được cấp quyền truy cập.</p>
        {errorMessage && (
          <div role="alert" className="mb-4 flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {errorMessage}
          </div>
        )}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full py-3.5 px-4 bg-white hover:bg-neutral-100 text-neutral-800 font-medium text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50 active:scale-[0.99] border border-neutral-200"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.67v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.16z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.36 7.34 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.94 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.25 2.64 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>{isLoading ? 'Đang xác thực Google...' : 'Đăng nhập bằng Google'}</span>
          </button>

      </section>
    </div>
  );
};
