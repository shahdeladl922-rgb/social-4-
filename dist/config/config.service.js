"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AWS_REGION = exports.AWS_SECERT_KEY = exports.AWS_ACCESS_KEY = exports.AWS_BUCKECT_NAME = exports.AUDIENCE_EMAIL = exports.REFRESH_TOKEN_SIGNITURE = exports.ACCESS_TOKEN_SIGNITURE = exports.PASS_EMAIL = exports.USER_EMAIL = exports.ENCRYPTION_KEY_UN = exports.REDIS_URL = exports.DB_URL = exports.PORT = void 0;
const dotenv_1 = require("dotenv");
const node_path_1 = require("node:path");
const NODE_ENV = process.env.NODE_ENV;
const envPath = {
    development: ".env.development",
    production: ".env.production",
};
(0, dotenv_1.config)({ path: (0, node_path_1.resolve)(envPath[NODE_ENV]) });
exports.PORT = +process.env.PORT;
exports.DB_URL = process.env.DB_URL;
exports.REDIS_URL = process.env.REDIS_URL;
exports.ENCRYPTION_KEY_UN = process.env.ENCRYPTION_KEY_UN;
exports.USER_EMAIL = process.env.USER_EMAIL;
exports.PASS_EMAIL = process.env.PASS_EMAIL;
exports.ACCESS_TOKEN_SIGNITURE = process.env.ACCESS_TOKEN_SIGNITURE;
exports.REFRESH_TOKEN_SIGNITURE = process.env.REFRESH_TOKEN_SIGNITURE;
exports.AUDIENCE_EMAIL = process.env.AUDIENCE_EMAIL;
exports.AWS_BUCKECT_NAME = process.env.AWS_BUCKECT_NAME;
exports.AWS_ACCESS_KEY = process.env.AWS_ACCESS_KEY;
exports.AWS_SECERT_KEY = process.env.AWS_SECERT_KEY;
exports.AWS_REGION = process.env.AWS_REGION;
