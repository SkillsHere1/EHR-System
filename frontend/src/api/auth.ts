import apiClient from './client';

export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    username: string;
    email: string;
    password: string;
    password2: string;
    first_name: string;
    last_name: string;
    role: string;
    phone_number?: string;
}

export interface AuthResponse {
    access: string;
    refresh: string;
    user: {
        id: number;
        username: string;
        email: string;
        first_name: string;
        last_name: string;
        role: string;
        phone_number?: string;
    };
}

export interface QRSessionResponse {
    token: string;
    expires_at: string;
}

export interface QRStatusResponse {
    status: 'PENDING' | 'APPROVED' | 'EXPIRED';
    access?: string;
    refresh?: string;
    user?: AuthResponse['user'];
    message?: string;
}

export const authAPI = {
    login: async (data: LoginRequest): Promise<AuthResponse> => {
        const response = await apiClient.post('/auth/login/', data);
        return response.data;
    },

    register: async (data: RegisterRequest) => {
        const response = await apiClient.post('/auth/register/', data);
        return response.data;
    },

    logout: async (refreshToken: string) => {
        const response = await apiClient.post('/auth/logout/', {
            refresh: refreshToken,
        });
        return response.data;
    },

    updateProfile: async (data: FormData | Partial<AuthResponse['user']>) => {
        const response = await apiClient.patch('/auth/profile/', data);
        return response.data;
    },

    getProfile: async () => {
        const response = await apiClient.get('/auth/profile/');
        return response.data;
    },

    googleLogin: async (access_token: string): Promise<AuthResponse> => {
        const response = await apiClient.post('/auth/login/google/', { access_token });
        return response.data;
    },

    // QR Code Authentication
    generateQRSession: async (): Promise<QRSessionResponse> => {
        const response = await apiClient.post('/auth/qr/generate/');
        return response.data;
    },

    checkQRStatus: async (token: string): Promise<QRStatusResponse> => {
        const response = await apiClient.get(`/auth/qr/status/${token}/`);
        return response.data;
    },

    approveQRLogin: async (token: string): Promise<any> => {
        const response = await apiClient.post(`/auth/qr/approve/${token}/`);
        return response.data;
    },

    // Password Reset
    requestPasswordReset: async (email: string) => {
        const response = await apiClient.post('/auth/password-reset/', { email });
        return response.data;
    },

    confirmPasswordReset: async (uidb64: string, token: string, password: string) => {
        const response = await apiClient.post(`/auth/password-reset/${uidb64}/${token}/`, { password });
        return response.data;
    },
};

