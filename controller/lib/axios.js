import axios from "axios";
import "dotenv/config";

const TOKEN = process.env.TOKEN;
if (!TOKEN) throw new Error("Token is required");
const BASE_URL = `https://api.telegram.org/bot${TOKEN}`;

function getAxiosInstance() {
  return {
    get(method, params) {
      return axios.get(`${BASE_URL}/${method}`, { params });
    },
    post(method, data, config = {}) {
      return axios.post(`${BASE_URL}/${method}`, data, config);
    },
  };
}

export const axiosInstance = getAxiosInstance();
