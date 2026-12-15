import type { Inquiry, InquiryInsert, Message } from '@/types';
import axiosInstance from "@/services/axiosInstance.ts";

// POST /api/inquiries - create inquiry (idempotent, returns existing if active)
export const createInquiry = async (data: InquiryInsert): Promise<Inquiry> => {
    const res = await axiosInstance.post('/api/inquiries', data);
    return res.data;
}

// PUT /api/inquiries/{id}/accept - accept and open conversation
export const acceptInquiry = async (id: number): Promise<Inquiry> => {
    const res = await axiosInstance.put(`/api/inquiries/${id}/accept`);
    return res.data;
}

// PUT /api/inquiries/{id}/decline - decline inquiry
export const declineInquiry = async (id: number): Promise<Inquiry> => {
    const res = await axiosInstance.put(`/api/inquiries/${id}/decline`);
    return res.data;
}

// GET /api/inquiries - get my inquiries (sent and received)
export const getMyInquiries = async (): Promise<Inquiry[]> => {
    const res = await axiosInstance.get('/api/inquiries');
    return res.data;
}


// GET /api/inquiries/{id} - get one inquiry I take part in (403 if not a participant)
export const getInquiry = async (id: number): Promise<Inquiry> => {
    const res = await axiosInstance.get(`/api/inquiries/${id}`);
    return res.data;
}

// GET /api/inquiries/{id}/messages - get inquiry thread
export const getInquiryMessages = async (id: number): Promise<Message[]> => {
    const res = await axiosInstance.get(`/api/inquiries/${id}/messages`);
    return res.data;
}

// POST /api/inquiries/{id}/messages - send message in inquiry
export const sendInquiryMessage = async (
    id: number,
    data: { content: string }
): Promise<Message> => {
    const res = await axiosInstance.post(`/api/inquiries/${id}/messages`, data);
    return res.data;
}