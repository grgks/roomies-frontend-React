import type {House, HouseFilters, HouseInsert, HouseUpdate} from '@/types';
import axiosInstance from "@/services/axiosInstance.ts";
import axios from 'axios';

//POST /api/house - create house
export const createHouse = async(data:HouseInsert): Promise<House> => {
    const res = await axiosInstance.post('/api/house', data);
    return res.data;
}

//GET /api/house/{id} - get house by id
export const getHouse = async (id: number): Promise<House> => {
    const res = await axiosInstance.get(`/api/house/${id}`);
    return res.data;
}

//GET /api/house/my - get my house, or null if the user has no house yet
export const getMyHouse = async (): Promise<House | null> => {
    try {
        const res = await axiosInstance.get('/api/house/my');
        if (res.status === 204) return null; // no house yet (same pattern as searchApi)
        return res.data;
    } catch (err) {
        // transition: the current backend answers 404 for "no house"; drop this once it returns 204
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err; // real errors (5xx, network, timeout) still reach the caller
    }
}

//PUT /api/house/{id} - update house
export const updateHouse = async(id: number, data: HouseUpdate):
    Promise<House> => {
    const res = await axiosInstance.put(`/api/house/${id}`, data)
    return res.data;
}

//GET /api/house/search -> search houses by filters
export const searchHouses = async(filters: HouseFilters): Promise<House[]> => {
    const res = await axiosInstance.get('/api/house/search', {params: filters});
    return res.data;
}

//DELETE /api/house/{houseId}/leave - roommate leave from house
export const leaveHouse = async ( houseId: number): Promise<void> => {
   await axiosInstance.delete(`/api/house/${houseId}/leave`);
}