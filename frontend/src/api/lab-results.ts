import apiClient from './client';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface LabResultItem {
    id: number;
    patient: number;
    patient_name: string;
    test_type: string;
    result_value: string;
    unit: string;
    reference_range: string;
    status: 'normal' | 'abnormal' | 'pending';
    notes: string;
    date: string;
    created_at: string;
    updated_at: string;
}

export interface CreateLabResultRequest {
    patient: number;
    test_type: string;
    result_value: string;
    unit?: string;
    reference_range?: string;
    status?: 'normal' | 'abnormal' | 'pending';
    notes?: string;
    date: string;
}

// ─── API service ────────────────────────────────────────────────────────────

export const labResultsAPI = {
    getAll: async (): Promise<LabResultItem[]> => {
        const response = await apiClient.get('/lab-results/');
        return response.data.results || response.data;
    },

    getById: async (id: number): Promise<LabResultItem> => {
        const response = await apiClient.get(`/lab-results/${id}/`);
        return response.data;
    },

    create: async (data: CreateLabResultRequest): Promise<LabResultItem> => {
        const response = await apiClient.post('/lab-results/', data);
        return response.data;
    },

    update: async (id: number, data: Partial<CreateLabResultRequest>): Promise<LabResultItem> => {
        const response = await apiClient.patch(`/lab-results/${id}/`, data);
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await apiClient.delete(`/lab-results/${id}/`);
    },
};
