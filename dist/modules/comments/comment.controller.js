"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const commentRouter = (0, express_1.Router)();
const comment_service_1 = __importDefault(require("./comment.service"));
const multer_cloud_1 = require("../../common/middleware/multer.cloud");
const authentication_1 = require("../../common/middleware/authentication");
const validation_1 = require("../../common/middleware/validation");
const comment_validate_1 = require("./comment.validate");
commentRouter.post("/", authentication_1.authentication, (0, multer_cloud_1.multer_cloud)({}).array("attachments", 5), (0, validation_1.Validation)(comment_validate_1.createCommentSchema), comment_service_1.default.createComment);
commentRouter.get("/:postId", comment_service_1.default.getPostComments);
commentRouter.get("/details/:commentId", comment_service_1.default.getSingleComment);
commentRouter.post("/:commentId/reply", authentication_1.authentication, (0, multer_cloud_1.multer_cloud)({}).array("attachments", 5), (0, validation_1.Validation)(comment_validate_1.createReplyCommentSchema), comment_service_1.default.createReplyComment);
commentRouter.patch("/:commentId", authentication_1.authentication, (0, multer_cloud_1.multer_cloud)({}).array("attachments", 5), (0, validation_1.Validation)(comment_validate_1.updateCommentSchema), comment_service_1.default.updateComment);
commentRouter.delete("/:commentId", authentication_1.authentication, comment_service_1.default.deleteComment);
exports.default = commentRouter;
