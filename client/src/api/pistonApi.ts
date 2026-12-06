import axios, { AxiosInstance } from "axios"

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"
const pistonBaseUrl =
    import.meta.env.VITE_PISTON_API_URL || `${backendUrl}/api/v2`

const instance: AxiosInstance = axios.create({
    baseURL: pistonBaseUrl,
    headers: {
        "Content-Type": "application/json",
    },
})

export default instance
