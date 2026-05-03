import apiClient from './client';

export interface StaffMember {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    full_name: string;
    role: string;
    role_display: string;
    phone_number: string;
    profile_image: string | null;
    date_joined: string;
    last_login: string | null;
    is_active: boolean;
}

export const staffAPI = {
    getAll: async (): Promise<StaffMember[]> => {
        const response = await apiClient.get('/auth/staff/');
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await apiClient.delete(`/auth/staff/${id}/`);
    },
};
