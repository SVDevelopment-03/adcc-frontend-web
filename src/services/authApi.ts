import api from './api';

export interface VerifyAuthResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    isNewUser: boolean;
    user?: {
      _id: string;
      email?: string;
      phone?: string;
      fullName?: string;
      role?: string;
    };
  };
}

export interface RegisterUserData {
  fullName: string;
  gender: 'Male' | 'Female';
  age: number;
  /** Date of birth, format YYYY-MM-DD (required by backend) */
  dob: string;
  /** Country name (required by backend) */
  country: string;
  /** Optional: 'google' when completing Google sign-up so backend can save auth provider to MongoDB */
  provider?: 'email' | 'google';
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    user: {
      _id: string;
      email?: string;
      phone?: string;
      fullName: string;
      gender: string;
      age: number;
      role: string;
    };
  };
}

export interface RefreshTokenResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken?: string; // Optional - backend may return new refresh token
  };
}

export interface CurrentUserResponse {
  success: boolean;
  message: string;
  data: {
    _id: string;
    email?: string;
    phone?: string;
    fullName?: string;
    gender?: string;
    age?: number;
    role: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface RegisterFcmTokenResponse {
  success: boolean;
  message: string;
}

// Verify Firebase Auth Token (optionally pass provider so backend can save login data to MongoDB the same way for email and Google)
export const verifyFirebaseAuth = async (
  idToken: string,
  options?: { provider?: 'email' | 'google' }
): Promise<VerifyAuthResponse> => {
  try {
    console.log('📋 verifyFirebaseAuth called', options?.provider ? `(provider: ${options.provider})` : '');
    const body: { idToken: string; provider?: string } = { idToken };
    if (options?.provider) body.provider = options.provider;
    const response = await api.post<VerifyAuthResponse>('/v1/auth/verify', body);
    console.log('📥 verifyFirebaseAuth response:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error verifying Firebase auth:', error);
    throw error;
  }
};

// Register new user
export const registerUser = async (userData: RegisterUserData): Promise<RegisterResponse> => {
  try {
    console.log('📋 registerUser called with data:', userData);
    const response = await api.post<RegisterResponse>('/v1/auth/register', userData);
    console.log('📥 registerUser response:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('❌ Error registering user:', error);
    console.error('❌ Register error details:', {
      status: error?.response?.status,
      data: error?.response?.data,
      message: error?.message,
    });
    
    // Log the full error for debugging
    if (error?.response?.data) {
      console.error('❌ Backend error response:', JSON.stringify(error.response.data, null, 2));
    }
    
    throw error;
  }
};

// Refresh access token
export const refreshAccessToken = async (refreshToken: string): Promise<RefreshTokenResponse> => {
  try {
    console.log('📋 refreshAccessToken called');
    const response = await api.post<RefreshTokenResponse>('/v1/auth/refresh', {
      refreshToken,
    });
    console.log('📥 refreshAccessToken response:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error refreshing token:', error);
    throw error;
  }
};

// Logout
export const logout = async (refreshToken: string): Promise<void> => {
  try {
    console.log('📋 logout called');
    await api.post('/v1/auth/logout', {
      refreshToken,
    });
    console.log('✅ Logout successful');
  } catch (error) {
    console.error('❌ Error logging out:', error);
    throw error;
  }
};

// Get current user
export const getCurrentUser = async (): Promise<CurrentUserResponse> => {
  try {
    if (import.meta.env.DEV) console.log('📋 getCurrentUser called');
    const response = await api.get<CurrentUserResponse>('/v1/auth/me');
    if (import.meta.env.DEV) console.log('📥 getCurrentUser response received');
    return response.data;
  } catch (error) {
    console.error('❌ Error getting current user:', error);
    throw error;
  }
};

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
  data?: {
    expiresInMinutes?: number;
  };
}

export const forgotPassword = async (email: string): Promise<ForgotPasswordResponse> => {
  try {
    console.log('📋 forgotPassword called for', email);
    const response = await api.post<ForgotPasswordResponse>('/v1/auth/email/forgot-password', { email });
    console.log('📥 forgotPassword response:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error sending forgot password request:', error);
    throw error;
  }
};

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export const resetPassword = async (email: string, code: string, password: string): Promise<ResetPasswordResponse> => {
  try {
    console.log('📋 resetPassword called for', email);
    const response = await api.post<ResetPasswordResponse>('/v1/auth/email/reset-password', { email, code, password });
    console.log('📥 resetPassword response:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error resetting password:', error);
    throw error;
  }
};

export interface SendStaffWebPushResponse {
  success: boolean;
  message: string;
  data?: {
    successCount?: number;
    failureCount?: number;
    invalidTokensRemoved?: number;
  };
}

export interface PushNotificationPayload {
  title?: string;
  body: string;
  audienceType: string;
  deliveryType?: 'app' | 'email' | 'both';
  selectedUserIds?: string[];
  scheduleDate?: string;
  scheduleTime?: string;
  externalEmails?: string;
  communityId?: string;
  image?: string;
  actions?: any;
  /** When sending a saved draft: the backend removes the draft after it is sent. */
  draftId?: string;
}

// Send web push notification to staff (admin/staff users)
export const sendStaffWebPush = async (
  payload: PushNotificationPayload
): Promise<SendStaffWebPushResponse> => {
  try {
    console.log('📋 sendStaffWebPush called');
    const formData = new FormData();
    formData.append('body', payload.body);
    formData.append('audienceType', payload.audienceType);
    if (payload.deliveryType) formData.append('deliveryType', payload.deliveryType);
    if (payload.title) formData.append('title', payload.title);
    if (payload.scheduleDate) formData.append('scheduleDate', payload.scheduleDate);
    if ((payload as any).image) formData.append('image', (payload as any).image);
    if ((payload as any).actions) formData.append('actions', typeof (payload as any).actions === 'string' ? (payload as any).actions : JSON.stringify((payload as any).actions));
    if (payload.scheduleTime) formData.append('scheduleTime', payload.scheduleTime);

    const response = await api.post<SendStaffWebPushResponse>(
      '/v1/push-notifications/web/send-to-staff',
      formData
    );
    console.log('sendStaffWebPush response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error sending staff web push:', error);
    throw error;
  }
};

// Send test/broadcast push notification (supports audienceType: staff|all)
export const sendTestBroadcastPush = async (
  payload: PushNotificationPayload
): Promise<SendStaffWebPushResponse> => {
  try {
    const formData = new FormData();
    formData.append('body', payload.body);
    formData.append('audienceType', payload.audienceType);
    if (payload.deliveryType) formData.append('deliveryType', payload.deliveryType);
    if (payload.selectedUserIds?.length) {
      formData.append('selectedUserIds', payload.selectedUserIds.join(','));
    }
    if (payload.externalEmails) formData.append('externalEmails', payload.externalEmails);
    if (payload.communityId) formData.append('communityId', payload.communityId);
    if (payload.title) formData.append('title', payload.title);
    if (payload.scheduleDate) formData.append('scheduleDate', payload.scheduleDate);
    if ((payload as any).image) formData.append('image', (payload as any).image);
    if ((payload as any).actions) formData.append('actions', typeof (payload as any).actions === 'string' ? (payload as any).actions : JSON.stringify((payload as any).actions));
    if (payload.scheduleTime) formData.append('scheduleTime', payload.scheduleTime);
    if (payload.draftId) formData.append('draftId', payload.draftId);

    const response = await api.post<SendStaffWebPushResponse>(
      '/v1/push-notifications/test-broadcast',
      formData
    );
    return response.data;
  } catch (error) {
    console.error('Error sending test broadcast push:', error);
    throw error;
  }
};

// Register/update FCM token for current user
export const registerFcmToken = async (
  token: string,
  meta?: { userAgent?: string; platform?: 'web' | 'android' | 'ios'; deviceId?: string }
): Promise<RegisterFcmTokenResponse> => {
  try {
    console.log('📋 registerFcmToken called');
    const response = await api.post<RegisterFcmTokenResponse>('/v1/user/fcm-token', {
      token,
      platform: meta?.platform ?? 'web',
      userAgent: meta?.userAgent,
      deviceId: meta?.deviceId,
    });
    console.log('📥 registerFcmToken response:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error registering FCM token:', error);
    throw error;
  }
};
