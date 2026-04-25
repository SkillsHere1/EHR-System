import apiClient from './client';

// ─── Types ──────────────────────────────────────────────────────────────────

export type AppointmentStatus =
    | 'scheduled'
    | 'confirmed'
    | 'checked_in'
    | 'in_progress'
    | 'completed'
    | 'cancelled';

export type AppointmentType =
    | 'consultation'
    | 'blood_draw'
    | 'x_ray'
    | 'ultrasound'
    | 'vaccination'
    | 'follow_up'
    | 'physical_exam'
    | 'lab_test';

export interface Appointment {
    id: number;
    patient_id: number;
    patient_name: string;
    patient_national_id: string;
    provider_id: number;
    provider_name: string;
    provider_department: string;
    date: string;          // "YYYY-MM-DD"
    time: string;          // "HH:MM"
    end_time: string;      // "HH:MM"
    duration: number;      // minutes
    type: AppointmentType;
    status: AppointmentStatus;
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface CreateAppointmentRequest {
    patient_id: number;
    provider_id: number;
    date: string;
    time: string;
    duration: number;
    type: AppointmentType;
    notes?: string;
}

// ─── Status helpers ─────────────────────────────────────────────────────────

export const STATUS_CONFIG: Record<AppointmentStatus, { label: string; color: string; bg: string; darkBg: string; darkText: string }> = {
    scheduled:   { label: 'Scheduled',   color: 'text-blue-700',   bg: 'bg-blue-100',   darkBg: 'dark:bg-blue-900/30',   darkText: 'dark:text-blue-400' },
    confirmed:   { label: 'Confirmed',   color: 'text-purple-700', bg: 'bg-purple-100', darkBg: 'dark:bg-purple-900/30', darkText: 'dark:text-purple-400' },
    checked_in:  { label: 'Checked-in',  color: 'text-orange-700', bg: 'bg-orange-100', darkBg: 'dark:bg-orange-900/30', darkText: 'dark:text-orange-400' },
    in_progress: { label: 'In Progress', color: 'text-yellow-700', bg: 'bg-yellow-100', darkBg: 'dark:bg-yellow-900/30', darkText: 'dark:text-yellow-400' },
    completed:   { label: 'Completed',   color: 'text-green-700',  bg: 'bg-green-100',  darkBg: 'dark:bg-green-900/30',  darkText: 'dark:text-green-400' },
    cancelled:   { label: 'Cancelled',   color: 'text-red-700',    bg: 'bg-red-100',    darkBg: 'dark:bg-red-900/30',    darkText: 'dark:text-red-400' },
};

export const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
    consultation:  'Consultation',
    blood_draw:    'Blood Draw',
    x_ray:         'X-Ray',
    ultrasound:    'Ultrasound',
    vaccination:   'Vaccination',
    follow_up:     'Follow-up',
    physical_exam: 'Physical Exam',
    lab_test:      'Lab Test',
};

// ─── Provider type ──────────────────────────────────────────────────────────

export interface Provider {
    id: number;
    name: string;
    department: string;
}

// ─── API service — Real backend calls ───────────────────────────────────────

export const appointmentsAPI = {
    /**
     * GET /api/appointments/
     */
    getAll: async (): Promise<Appointment[]> => {
        const response = await apiClient.get('/appointments/');
        return response.data.results || response.data;
    },

    /**
     * GET /api/appointments/:id/
     */
    getById: async (id: number): Promise<Appointment> => {
        const response = await apiClient.get(`/appointments/${id}/`);
        return response.data;
    },

    /**
     * POST /api/appointments/
     */
    create: async (data: CreateAppointmentRequest): Promise<Appointment> => {
        const response = await apiClient.post('/appointments/', data);
        return response.data;
    },

    /**
     * PATCH /api/appointments/:id/
     */
    update: async (id: number, data: Partial<Appointment>): Promise<Appointment> => {
        const response = await apiClient.patch(`/appointments/${id}/`, data);
        return response.data;
    },

    /**
     * PATCH /api/appointments/:id/status/
     */
    updateStatus: async (id: number, status: AppointmentStatus): Promise<Appointment> => {
        const response = await apiClient.patch(`/appointments/${id}/status/`, { status });
        return response.data;
    },

    /**
     * DELETE /api/appointments/:id/
     */
    delete: async (id: number): Promise<void> => {
        await apiClient.delete(`/appointments/${id}/`);
    },

    /**
     * GET /api/auth/providers/
     * Fetches providers (doctors, lab techs) from the User model
     */
    getProviders: async (): Promise<Provider[]> => {
        const response = await apiClient.get('/auth/providers/');
        return response.data;
    },
};
