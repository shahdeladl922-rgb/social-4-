"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userRouter = (0, express_1.Router)();
const user_service_1 = __importDefault(require("./user.service"));
const authentication_1 = require("../../common/middleware/authentication");
userRouter.get("/profile", authentication_1.authentication, user_service_1.default.getProfile);
userRouter.patch("/update-profile", authentication_1.authentication, user_service_1.default.updateProfile);
userRouter.post("/follow/:userId", authentication_1.authentication, user_service_1.default.follow);
userRouter.patch("/unfollow/:userId", authentication_1.authentication, user_service_1.default.unFollow);
userRouter.get("/search", authentication_1.authentication, user_service_1.default.search);
userRouter.patch("/privacy", authentication_1.authentication, user_service_1.default.changePrivacy);
exports.default = userRouter;
