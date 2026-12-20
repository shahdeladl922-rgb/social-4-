"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const postRouter = (0, express_1.Router)();
const post_service_1 = __importDefault(require("./post.service"));
const multer_cloud_1 = require("../../common/middleware/multer.cloud");
const authentication_1 = require("../../common/middleware/authentication");
const validation_1 = require("../../common/middleware/validation");
const post_validate_1 = require("./post.validate");
postRouter.post("/", authentication_1.authentication, (0, multer_cloud_1.multer_cloud)({}).array("attachments", 5), (0, validation_1.Validation)(post_validate_1.createPostSchema), post_service_1.default.createPost);
postRouter.patch("/postId", authentication_1.authentication, (0, multer_cloud_1.multer_cloud)({}).array("attachments", 5), (0, validation_1.Validation)(post_validate_1.updatePostSchema), post_service_1.default.updatePost);
postRouter.get("/", authentication_1.authentication, post_service_1.default.getPosts);
postRouter.get("/:postId", authentication_1.authentication, post_service_1.default.getSinglePost);
postRouter.delete("/:postId", authentication_1.authentication, post_service_1.default.deletePost);
exports.default = postRouter;
