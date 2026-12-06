import axios, { AxiosInstance } from "axios"

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"
const pollinationsBaseUrl = `${backendUrl}/api/copilot`

const instance: AxiosInstance = axios.create({
    baseURL: pollinationsBaseUrl,
    headers: {
        "Content-Type": "application/json",
    },
})

instance.interceptors.request.use((config) => {
    try {
        const match = window.location.pathname.match(/\/editor\/([^\/?#]+)/)
        if (match?.[1]) {
            config.headers["x-room-id"] = match[1]
        }
        const savedKey = localStorage.getItem("code_buddy_api_key")
        if (savedKey) {
            config.headers["x-gemini-api-key"] = savedKey
        }
    } catch {
        // Ignore in non-browser environments
    }
    return config
})

export default instance
