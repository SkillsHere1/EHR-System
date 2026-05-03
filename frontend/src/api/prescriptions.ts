import apiClient from './client';

export interface PrescriptionItem {
    id: number;
    patient: number;
    patient_name: string;
    doctor: number | null;
    doctor_name: string;
    medication_name: string;
    dosage: string;
    frequency: string;
    instructions: string;
    status: 'active' | 'discontinued' | 'completed';
    discontinue_reason: string;
    date_prescribed: string;
    created_at: string;
    updated_at: string;
}

export interface CreatePrescriptionRequest {
    patient: number;
    medication_name: string;
    dosage: string;
    frequency?: string;
    instructions?: string;
}

export const prescriptionsAPI = {
    getAll: async (): Promise<PrescriptionItem[]> => {
        const response = await apiClient.get('/prescriptions/prescriptions/');
        return response.data.results || response.data;
    },

    getById: async (id: number): Promise<PrescriptionItem> => {
        const response = await apiClient.get(`/prescriptions/prescriptions/${id}/`);
        return response.data;
    },

    create: async (data: CreatePrescriptionRequest): Promise<PrescriptionItem> => {
        const response = await apiClient.post('/prescriptions/prescriptions/', data);
        return response.data;
    },

    update: async (id: number, data: Partial<CreatePrescriptionRequest> & { status?: string }): Promise<PrescriptionItem> => {
        const response = await apiClient.patch(`/prescriptions/prescriptions/${id}/`, data);
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await apiClient.delete(`/prescriptions/prescriptions/${id}/`);
    },

    discontinue: async (id: number, reason: string): Promise<PrescriptionItem> => {
        const response = await apiClient.post(`/prescriptions/prescriptions/${id}/discontinue/`, { reason });
        return response.data;
    },
};
