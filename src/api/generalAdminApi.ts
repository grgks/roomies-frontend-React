import axiosInstance from '@/services/axiosInstance';
import type {
    House, HouseFilters, HouseUpdate,
    Task, TaskFilters,
    Expense, ExpenseFilters,
    Rating, RatingFilters,
    Invitation, InvitationFilters,
    City, CityInsert, CityUpdate,
    Area, AreaInsert, AreaUpdate,
    PagedResponse, AdminRoommate,
    RoommateAdminUpdate
} from '@/types';

// House
// PUT /api/admin/houses/{id} - update house
export const adminUpdateHouse = async (id: number, data: HouseUpdate): Promise<House> => {
    const res = await axiosInstance.put(`/api/admin/houses/${id}`, data);
    return res.data;
};

// DELETE /api/admin/houses/{id} - delete house
export const adminDeleteHouse = async (id: number): Promise<void> => {
    await axiosInstance.delete(`/api/admin/houses/${id}`);
};

// PUT /api/admin/houses/{houseId}/owner/{newOwnerId} - change house owner
export const adminChangeHouseOwner = async (houseId: number, newOwnerId: number): Promise<House> => {
    const res = await axiosInstance.put(`/api/admin/houses/${houseId}/owner/${newOwnerId}`);
    return res.data;
};

// GET /api/admin/houses - get all houses
export const adminGetAllHouses = async (filters: HouseFilters): Promise<PagedResponse<House>> => {
    const res = await axiosInstance.get('/api/admin/houses', { params: filters });
    return res.data;
};

// GET /api/admin/houses/empty - find empty houses
export const adminFindEmptyHouses = async (): Promise<House[]> => {
    const res = await axiosInstance.get('/api/admin/houses/empty');
    return res.data;
};

//Roommates

// GET /api/admin/houses/{houseId}/roommates - get roommates by house
export const adminGetRoommatesByHouse = async (houseId: number): Promise<AdminRoommate[]> => {
    const res = await axiosInstance.get(`/api/admin/houses/${houseId}/roommates`);
    return res.data;
};

// DELETE /api/admin/houses/{houseId}/roommates/{roommateId} - remove roommate from house
export const adminRemoveRoommateFromHouse = async (
    houseId: number,
    roommateId: number,
    forceWriteOff: boolean = false,
    reason?: string   // required by the backend only when a debt is written off
): Promise<void> => {
    await axiosInstance.delete(`/api/admin/houses/${houseId}/roommates/${roommateId}`, {
        params: { forceWriteOff },
        data: reason ? { reason } : undefined,
    });
};

// PUT /api/admin/roommates/{roommateId} - update roommate details
export const adminUpdateRoommate = async (
    roommateId: number,
    data: RoommateAdminUpdate
): Promise<AdminRoommate> => {
    const res = await axiosInstance.put(`/api/admin/roommates/${roommateId}`, data);
    return res.data;
};

// GET /api/admin/roommates/without-house , get roommates without a house
export const adminGetRoommatesWithoutHouse = async (): Promise<AdminRoommate[]> => {
    const res = await axiosInstance.get('/api/admin/roommates/without-house');
    return res.data;
};

// Task
// GET /api/admin/tasks - get all tasks
export const adminGetAllTasks = async (filters: TaskFilters): Promise<PagedResponse<Task>> => {
    const res = await axiosInstance.get('/api/admin/tasks', { params: filters });
    return res.data;
};

// DELETE /api/admin/tasks/{id} - delete task
export const adminDeleteTask = async (id: number): Promise<void> => {
    await axiosInstance.delete(`/api/admin/tasks/${id}`);
};

// Expense
// GET /api/admin/expenses - get all expenses
export const adminGetAllExpenses = async (filters: ExpenseFilters): Promise<PagedResponse<Expense>> => {
    const res = await axiosInstance.get('/api/admin/expenses', { params: filters });
    return res.data;
};

// DELETE /api/admin/expenses/{id} - delete expense, the reason is recorded permanently
export const adminDeleteExpense = async (id: number, reason: string): Promise<void> => {
    // axios.delete has no body parameter: it goes in the config as "data"
    await axiosInstance.delete(`/api/admin/expenses/${id}`, { data: { reason } });
};

// Rating
// GET /api/admin/ratings - get all ratings
export const adminGetAllRatings = async (filters: RatingFilters): Promise<PagedResponse<Rating>> => {
    const res = await axiosInstance.get('/api/admin/ratings', { params: filters });
    return res.data;
};

// DELETE /api/admin/ratings/{id} - delete rating
export const adminDeleteRating = async (id: number): Promise<void> => {
    await axiosInstance.delete(`/api/admin/ratings/${id}`);
};

// Invitation
// GET /api/admin/invitations - get all invitations
export const adminGetAllInvitations = async (filters: InvitationFilters): Promise<PagedResponse<Invitation>> => {
    const res = await axiosInstance.get('/api/admin/invitations', { params: filters });
    return res.data;
};

// DELETE /api/admin/invitations/{id} - delete invitation
export const adminDeleteInvitation = async (id: number): Promise<void> => {
    await axiosInstance.delete(`/api/admin/invitations/${id}`);
};

// City
// POST /api/admin/cities - add city
export const adminAddCity = async (data: CityInsert): Promise<City> => {
    const res = await axiosInstance.post('/api/admin/cities', data);
    return res.data;
};

// PUT /api/admin/cities/{id} - update city
export const adminUpdateCity = async (id: number, data: CityUpdate): Promise<City> => {
    const res = await axiosInstance.put(`/api/admin/cities/${id}`, data);
    return res.data;
};

// DELETE /api/admin/cities/{id} - delete city
export const adminDeleteCity = async (id: number): Promise<void> => {
    await axiosInstance.delete(`/api/admin/cities/${id}`);
};

// Area
// POST /api/admin/areas - add area
export const adminAddArea = async (data: AreaInsert): Promise<Area> => {
    const res = await axiosInstance.post('/api/admin/areas', data);
    return res.data;
};

// PUT /api/admin/areas/{id} - update area
export const adminUpdateArea = async (id: number, data: AreaUpdate): Promise<Area> => {
    const res = await axiosInstance.put(`/api/admin/areas/${id}`, data);
    return res.data;
};

// DELETE /api/admin/areas/{id} - delete area
export const adminDeleteArea = async (id: number): Promise<void> => {
    await axiosInstance.delete(`/api/admin/areas/${id}`);
};

// Loads every page of a paginated admin endpoint, not only the first one
export const fetchAllPages = async <T>(getPage: (page: number) => Promise<PagedResponse<T>>): Promise<T[]> => {
    const first = await getPage(0);
    const rest = await Promise.all(
        Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, i) => getPage(i + 1))
    );
    return [first, ...rest].flatMap(res => res.data);
};