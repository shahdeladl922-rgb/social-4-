"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notificationRouter = (0, express_1.Router)();
const notification_service_1 = __importDefault(require("./notification.service"));
const authentication_1 = require("../../common/middleware/authentication");
notificationRouter.get("/", authentication_1.authentication, notification_service_1.default.getNotifications);
notificationRouter.get("/unseen-count", authentication_1.authentication, notification_service_1.default.getUnseenNotificationsCount);
notificationRouter.patch("/:notificationId/seen", authentication_1.authentication, notification_service_1.default.markNotificationAsSeen);
notificationRouter.patch("/seen-all", authentication_1.authentication, notification_service_1.default.markAllNotificationsAsSeen);
notificationRouter.delete("/:notificationId", authentication_1.authentication, notification_service_1.default.deleteNotification);
exports.default = notificationRouter;
