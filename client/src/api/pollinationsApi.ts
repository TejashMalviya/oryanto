import axios, { AxiosInstance } from "axios"

const backendUrl =
    import.meta.env.VITE_BACKEND_URL || "https://orynto.onrender.com"
const pollinationsBaseUrl = `${backendUrl.replace(/\/$/, "")}/api/copilot`

const instance: AxiosInstance = axios.create({
    baseURL: pollinationsBaseUrl,
    headers: {
        "Content-Type": "application/json",
    },
})

export default instance
