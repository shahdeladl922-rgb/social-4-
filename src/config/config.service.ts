import { config } from "dotenv";
import { resolve } from "node:path";


const NODE_ENV = process.env.NODE_ENV!;

const envPath = {
    development: ".env.development",
    production: ".env.production",
}



config({ path: resolve(envPath[NODE_ENV as keyof typeof envPath]) });

export const PORT = +process.env.PORT!;
export const DB_URL = process.env.DB_URL!;
export const REDIS_URL = process.env.REDIS_URL!;
export const ENCRYPTION_KEY_UN = process.env.ENCRYPTION_KEY_UN;
export const USER_EMAIL = process.env.USER_EMAIL;
export const PASS_EMAIL = process.env.PASS_EMAIL;
export const ACCESS_TOKEN_SIGNITURE = process.env.ACCESS_TOKEN_SIGNITURE!;
export const REFRESH_TOKEN_SIGNITURE = process.env.REFRESH_TOKEN_SIGNITURE!;
export const AUDIENCE_EMAIL = process.env.AUDIENCE_EMAIL;
export const AWS_BUCKECT_NAME = process.env.AWS_BUCKECT_NAME;
export const AWS_ACCESS_KEY = process.env.AWS_ACCESS_KEY!;
export const AWS_SECERT_KEY = process.env.AWS_SECERT_KEY!;
export const AWS_REGION = process.env.AWS_REGION!;
