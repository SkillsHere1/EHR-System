import apiClient from './client';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ReportItem {
    id: number;
    report_id: string;       // e.g. "RPT-2026-0001"
    patient: number;
    patient_name: string;
    report_type: string;
    status: 'finalized' | 'pending' | 'in-review';
    physician: string;
    file_size: string;
    attached_file: string | null;
    notes: string;
    date: string;
    created_at: string;
    updated_at: string;
}

export interface CreateReportRequest {
    patient: number;
    report_type: string;
    status?: 'finalized' | 'pending' | 'in-review';
    physician?: string;
    file_size?: string;
    notes?: string;
    date: string;
}

// ─── API service ────────────────────────────────────────────────────────────

export const reportsAPI = {
    getAll: async (): Promise<ReportItem[]> => {
        const response = await apiClient.get('/reports/');
        return response.data.results || response.data;
    },

    getById: async (id: number): Promise<ReportItem> => {
        const response = await apiClient.get(`/reports/${id}/`);
        return response.data;
    },

    create: async (data: CreateReportRequest | FormData): Promise<ReportItem> => {
        const response = await apiClient.post('/reports/', data);
        return response.data;
    },

    update: async (id: number, data: Partial<CreateReportRequest>): Promise<ReportItem> => {
        const response = await apiClient.patch(`/reports/${id}/`, data);
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await apiClient.delete(`/reports/${id}/`);
    },
};
