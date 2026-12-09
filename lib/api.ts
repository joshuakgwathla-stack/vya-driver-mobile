import axios from 'axios'
import * as SecureStore from 'expo-secure-store'
import { API_URL } from '../constants'

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const refreshToken = await SecureStore.getItemAsync('refreshToken')
        const { data } = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken })
        await SecureStore.setItemAsync('accessToken', data.data.accessToken)
        await SecureStore.setItemAsync('refreshToken', data.data.refreshToken)
        original.headers.Authorization = `Bearer ${data.data.accessToken}`
        return api(original)
      } catch {
        await SecureStore.deleteItemAsync('accessToken')
        await SecureStore.deleteItemAsync('refreshToken')
      }
    }
    return Promise.reject(error)
  }
)

export default api

export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  register: (data: any) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
}

export const driverApi = {
  getProfile: () => api.get('/driver/profile'),
  // Reads a licence or NATIS photo/PDF and returns suggested fields + the uploaded
  // document's URL — call this before createProfile/addVehicle, not instead of them.
  extractDocument: (documentType: 'license' | 'natis', fileUri: string, mimeType: string) => {
    const fd = new FormData()
    fd.append('document_type', documentType)
    fd.append('document', { uri: fileUri, name: `${documentType}.${mimeType.split('/')[1] || 'jpg'}`, type: mimeType } as any)
    return api.post('/driver/documents/extract', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  createProfile: (data: FormData) =>
    api.post('/driver/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateProfile: (data: FormData) =>
    api.patch('/driver/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getVehicles: () => api.get('/driver/vehicles'),
  addVehicle: (data: FormData) =>
    api.post('/driver/vehicles', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateVehicle: (id: string, data: FormData) =>
    api.patch(`/driver/vehicles/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getEarnings: (params?: any) => api.get('/driver/earnings', { params }),
}

export const queueApi = {
  // route_id, vehicle_id, slot_date (YYYY-MM-DD), slot_time (HH:MM)
  join: (data: { route_id: string; vehicle_id: string; slot_date: string; slot_time: string }) =>
    api.post('/trips/queue', data),
  // Cancel a queued trip to effectively leave the queue
  // preview:true costs nothing and makes no changes — shows affected passengers
  // and refund amount before the driver commits. reason is required unless
  // previewing (backend rejects a real cancel with no reason).
  cancelTrip: (tripId: string, body?: { reason?: string; preview?: boolean }) =>
    api.post(`/trips/${tripId}/cancel`, body || {}),
  // Returns upcoming scheduled trips for this driver
  getMyQueue: () => api.get('/trips/queue/mine'),
  // Slot occupancy for a route + date
  getSlotOccupancy: (params: { route_id: string; date: string }) =>
    api.get('/trips/slots', { params }),
  // Standing weekly reservations
  createRecurring: (data: { route_id: string; vehicle_id: string; day_of_week: number; slot_time: string; weeks_ahead?: number }) =>
    api.post('/trips/queue/recurring', data),
  getMyRecurring: () => api.get('/trips/queue/recurring'),
  deleteRecurring: (id: string) => api.delete(`/trips/queue/recurring/${id}`),
}

export const tripsApi = {
  getMyTrips: (params?: any) => api.get('/trips/my', { params }),
  getTrip: (id: string) => api.get(`/trips/${id}`),
  getPassengers: (tripId: string) => api.get(`/driver/trips/${tripId}/bookings`),
  updateStatus: (tripId: string, status: string) =>
    api.patch(`/trips/${tripId}/status`, { status }),
}

export const routesApi = {
  getAll: () => api.get('/routes'),
  getCities: () => api.get('/routes/cities'),
}

export const routeRequestsApi = {
  submit: (data: {
    origin_city: string
    destination_city: string
    distance_km_estimate?: number
    suggested_price?: number
    notes?: string
  }) => api.post('/driver/route-requests', data),
  getMine: () => api.get('/driver/route-requests'),
}

// Passenger-side APIs — used when the driver books a trip as a passenger
export const passengerTripsApi = {
  search: (params: any) => api.get('/trips/search', { params }),
  getTrip: (id: string) => api.get(`/trips/${id}`),
}

export const passengerBookingsApi = {
  create: (data: any) => api.post('/bookings', data),
  getMyBookings: (params?: any) => api.get('/bookings/my', { params }),
  getBooking: (id: string) => api.get(`/bookings/${id}`),
  cancel: (id: string) => api.patch(`/bookings/${id}/cancel`),
}

export const messagesApi = {
  getMessages: (bookingId: string) => api.get(`/messages/${bookingId}`),
  sendMessage: (bookingId: string, content: string) =>
    api.post(`/messages/${bookingId}`, { content }),
}

export const usersApi = {
  updateProfile: (data: FormData) =>
    api.patch('/users/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data: any) => api.patch('/users/password', data),
  getNotifications: (params?: any) => api.get('/users/notifications', { params }),
  markNotificationRead: (id: string) => api.patch(`/users/notifications/${id}/read`),
  markAllRead: () => api.patch('/users/notifications/read-all'),
  deleteMyAccount: (password: string) => api.delete('/users/me', { data: { password } }),
}
