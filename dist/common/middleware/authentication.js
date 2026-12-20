"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authentication = void 0;
const user_repository_1 = require("../../DB/repository/user.repository");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_service_1 = require("../../config/config.service");
const globalErrorHandling_1 = require("../utils/globalErrorHandling");
const _userRepo = new user_repository_1.userRepository();
const authentication = async (req, res, next) => {
    const { authorization } = req.headers;
    if (!authorization) {
        throw new globalErrorHandling_1.AppError("authorization not exist", 404);
    }
    const [prefix, token] = authorization.split(" ");
    if (!token) {
        throw new globalErrorHandling_1.AppError("token not exist", 404);
    }
    switch (prefix) {
        case "Bearer":
            const decoded = jsonwebtoken_1.default.verify(token, config_service_1.ACCESS_TOKEN_SIGNITURE);
            if (!decoded) {
                throw new globalErrorHandling_1.AppError("Invalid payload", 404);
            }
            const user = await _userRepo.findOne({
                filter: { _id: decoded.id }
            });
            if (!user) {
                throw new globalErrorHandling_1.AppError("user not exist");
            }
            ;
            req.user = user;
            req.decoded = decoded;
            break;
        case "basic":
            const data = Buffer.from(token, "base64").toString();
            const [email, password] = data.split(":");
            const userExist = await _userRepo.findOne({
                filter: { email }
            });
            if (!userExist) {
                throw new globalErrorHandling_1.AppError("user not exist");
            }
            ;
            req.user = userExist;
            break;
        default:
            break;
    }
    next();
};
exports.authentication = authentication;
