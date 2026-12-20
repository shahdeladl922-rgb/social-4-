"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generalRules = void 0;
const zod_1 = __importDefault(require("zod"));
const mongoose_1 = require("mongoose");
exports.generalRules = {
    id: zod_1.default.string().refine((value) => {
        return mongoose_1.Types.ObjectId.isValid(value) ? true : false;
    }),
    file: zod_1.default.object({
        fieldname: zod_1.default.string().optional(),
        originalname: zod_1.default.string(),
        encoding: zod_1.default.string(),
        mimetype: zod_1.default.string(),
        path: zod_1.default.string().optional(),
        buffer: zod_1.default.string().optional(),
        destination: zod_1.default.string().optional(),
        filename: zod_1.default.string(),
        size: zod_1.default.number(),
    }),
    token: zod_1.default.object({
        authorization: zod_1.default.string(),
        "postman-token": zod_1.default.string(),
        "content-type": zod_1.default.string(),
        "content-length": zod_1.default.string(),
        host: zod_1.default.string(),
        "user-agent": zod_1.default.string(),
        accept: zod_1.default.string(),
        "accept-encoding": zod_1.default.string(),
        connection: zod_1.default.string(),
    })
};
